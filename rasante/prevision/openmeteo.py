"""Cliente de Open-Meteo (previsión y calidad del aire): gratuito y sin clave para uso no comercial.

Respeta sus límites (600 llamadas/min, 5000/h, 10 000/día; cuentan más con muchas variables) con un ritmo
de llamadas y una caché de 2 h, y reintenta los fallos puntuales.
"""

from __future__ import annotations

import json
import os
import time

import numpy as np
import pandas as pd
import requests

from rasante.comun.cache import CacheJson
from rasante.comun.red import USER_AGENT

CACHE = CacheJson(prefijo="om_", max_edad_s=2 * 3600)


OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


AIRE_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"


# Open-Meteo cuenta 1 llamada por punto hasta 10 variables (gratis: 10 000 al día, 600 al minuto):
# en el spot se piden exactamente 10 y se derivan la nubosidad total y el punto de rocío.
VARS_SPOT = [
    "cloud_cover_low",
    "cloud_cover_mid",
    "cloud_cover_high",
    "visibility",
    "precipitation_probability",
    "precipitation",
    "wind_speed_10m",
    "wind_gusts_10m",
    "relative_humidity_2m",
    "temperature_2m",
]


VARS_CAMINO = ["cloud_cover_low", "cloud_cover_mid", "cloud_cover_high"]


NIVELES_HPA = (1000, 975, 950, 925, 900, 850, 800, 700)


VARS_PERFIL = [
    f"{v}_{p}hPa"
    for p in NIVELES_HPA
    for v in ("temperature", "relative_humidity", "cloud_cover", "geopotential_height")
] + ["total_column_integrated_water_vapour"]


VARS_ALT = ["cloud_cover", "cloud_cover_low", "cloud_cover_mid", "cloud_cover_high"]


MODELO_ALT = "ecmwf_ifs025"


LLAMADAS_POR_MINUTO = 450


LOTE_COORDS = 100


# Open-Meteo permite 5000 llamadas/hora y una ejecución de la previsión hace ~5200: se reparten en dos horas a
# propósito (se duerme hasta la hora siguiente) en vez de chocar con el 429 horario.
LLAMADAS_POR_HORA = 4500


def motivo(r: requests.Response) -> str:
    """El «reason» que Open-Meteo da en sus errores, o el principio del cuerpo."""
    try:
        return str(r.json().get("reason") or r.text[:200])
    except ValueError:
        return r.text[:200]


def espera_limite(r: requests.Response, ahora: float | None = None) -> float | None:
    """Cuánto esperar ante un 429 de Open-Meteo, según el límite que se ha pasado (600 llamadas/minuto, 5000/hora,
    10000/día; una llamada con muchos puntos cuenta como varias): un minuto, hasta la hora siguiente o, si es el
    diario, None (no se arregla esperando). Lo dice en el log, que antes solo decía «no responde»."""
    m = motivo(r)
    print(f"  {r.url.split('/')[2] if r.url else 'Open-Meteo'}: 429 · {m}", flush=True)
    texto = m.lower()
    if "daily" in texto or "diari" in texto:
        return None
    if "hour" in texto or "hora" in texto:
        ahora = time.time() if ahora is None else ahora
        return 3600 - ahora % 3600 + 30
    return float(r.headers.get("Retry-After") or 65)


def obtener(url: str, params: dict, obligatorio: bool = True):
    clave = url + json.dumps(params, sort_keys=True)
    datos = CACHE.leer(clave)
    if datos is not None:
        return datos
    for intento in range(5):
        try:
            r = requests.get(url, params=params, timeout=90, headers={"User-Agent": USER_AGENT})
        except requests.RequestException as e:  # cortes de conexión puntuales
            print(f"  {url.split('/')[2]}: {e.__class__.__name__}, reintento")
            time.sleep(5 * (intento + 1))
            continue
        if r.status_code == 429:
            espera = espera_limite(r)
            if espera is None:  # límite diario: no se arregla esperando minutos
                break
            time.sleep(espera)
            continue
        if r.status_code in (502, 503, 504):
            time.sleep(10 * (intento + 1))
            continue
        if r.status_code >= 400 and not obligatorio:
            print(f"  {url.split('/')[2]} respondió {r.status_code}: sigo sin esos datos")
            return None
        r.raise_for_status()
        try:
            datos = r.json()
        except ValueError:  # a veces responde 200 con el cuerpo vacío o cortado: se reintenta
            print(f"  {url.split('/')[2]}: respuesta no JSON, reintento")
            time.sleep(10 * (intento + 1))
            continue
        CACHE.guardar(clave, datos)
        return datos
    if obligatorio:
        raise SystemExit(f"{url} no responde (el motivo, si lo dio, está arriba)")
    return None


def pedir(
    coords: list[tuple[float, float]],
    variables: list[str],
    dias: int,
    tz_nombre: str,
    url: str = OPEN_METEO_URL,
    extra: dict | None = None,
    obligatorio: bool = True,
) -> list[dict | None]:
    """Serie horaria para una lista de (lat, lon). Por coordenada: {"elevacion", "horas": DataFrame
    indexado por hora local (naive)}, o None si una API opcional no respondió."""
    out: list[dict | None] = []
    peso = max(1.0, len(variables) / 10)
    for i in range(0, len(coords), LOTE_COORDS):
        lote = coords[i : i + LOTE_COORDS]
        _ritmo(len(lote) * peso)
        params = {
            "latitude": ",".join(str(c[0]) for c in lote),
            "longitude": ",".join(str(c[1]) for c in lote),
            "hourly": ",".join(variables),
            "timezone": tz_nombre,
            "forecast_days": min(dias + 1, 16),
            **(extra or {}),
        }
        datos = obtener(url, params, obligatorio)
        if datos is None:
            out += [None] * len(lote)
            continue
        if isinstance(datos, dict):  # una sola coordenada → objeto, varias → lista
            datos = [datos]
        for d in datos:
            out.append(a_tabla(d))
    return out


_ventana_llamadas: list[tuple[float, float]] = []


_hora_actual = {"hora": -1, "usadas": 0.0}


LLAMADAS = {"total": 0.0}


# Llamadas por bloque de la ejecución (spot, camino, perfil, alt, aire, mar): para medir qué gasta el cupo diario
BLOQUES: dict[str, float] = {}


def contar(bloque: str, peticion):
    """Ejecuta peticion() y apunta en BLOQUES cuántas llamadas (en el cómputo de Open-Meteo) ha gastado."""
    antes = LLAMADAS["total"]
    try:
        return peticion()
    finally:
        BLOQUES[bloque] = BLOQUES.get(bloque, 0.0) + LLAMADAS["total"] - antes


def resumen_bloques() -> str:
    partes = ", ".join(f"{k} {v:.0f}" for k, v in BLOQUES.items())
    return f"≈ {LLAMADAS['total']:.0f} llamadas a Open-Meteo en esta ejecución ({partes})"


def _ritmo(llamadas: float) -> None:
    """Respeta el límite por minuto de Open-Meteo (las llamadas se miden por punto y variables)."""
    LLAMADAS["total"] += llamadas
    if os.environ.get("SIN_RITMO"):
        return
    _presupuesto_hora(llamadas)
    ahora = time.time()
    _ventana_llamadas[:] = [(t, n) for t, n in _ventana_llamadas if ahora - t < 60]
    usadas = sum(n for _, n in _ventana_llamadas)
    if usadas + llamadas > LLAMADAS_POR_MINUTO and _ventana_llamadas:
        espera = 60 - (ahora - _ventana_llamadas[0][0]) + 1
        time.sleep(max(0.0, espera))
        _ventana_llamadas.clear()
    _ventana_llamadas.append((time.time(), llamadas))


def _presupuesto_hora(llamadas: float, ahora: float | None = None) -> None:
    """Si esta petición pasaría de LLAMADAS_POR_HORA en la hora natural en curso, duerme hasta el inicio de la
    siguiente (+30 s) y la cuenta empieza de cero. El 429 horario real sigue cubierto por espera_limite."""
    ahora = time.time() if ahora is None else ahora
    hora = int(ahora // 3600)
    if hora != _hora_actual["hora"]:
        _hora_actual.update(hora=hora, usadas=0.0)
    if _hora_actual["usadas"] > 0 and _hora_actual["usadas"] + llamadas > LLAMADAS_POR_HORA:
        espera = 3600 - ahora % 3600 + 30
        print(
            f"  Open-Meteo: {_hora_actual['usadas']:.0f} llamadas esta hora (presupuesto {LLAMADAS_POR_HORA}): "
            f"espero {espera / 60:.0f} min a la hora siguiente",
            flush=True,
        )
        time.sleep(espera)
        hora = int(time.time() // 3600)
        _hora_actual.update(hora=hora, usadas=0.0)
    _hora_actual["usadas"] += llamadas


def a_tabla(d: dict) -> dict:
    df = pd.DataFrame(d["hourly"])
    df["time"] = pd.to_datetime(df["time"])
    df = df.set_index("time").apply(pd.to_numeric, errors="coerce")
    # con models=… las columnas llevan el nombre del modelo como sufijo: se quita
    df.columns = [c.removesuffix(f"_{MODELO_ALT}") for c in df.columns]
    return {"elevacion": d.get("elevation"), "horas": derivar(df)}


def derivar(df: pd.DataFrame) -> pd.DataFrame:
    """Variables que no se piden para no pasar de 10 por punto."""
    if "cloud_cover" not in df and {"cloud_cover_low", "cloud_cover_mid", "cloud_cover_high"} <= set(df):
        capas = df[["cloud_cover_low", "cloud_cover_mid", "cloud_cover_high"]].fillna(0) / 100
        maximo = capas.max(axis=1)
        aleatorio = 1 - (1 - capas).prod(axis=1)
        # entre solapamiento máximo y aleatorio, como hacen los modelos
        df["cloud_cover"] = 100 * (maximo + aleatorio) / 2
    if "dew_point_2m" not in df and {"temperature_2m", "relative_humidity_2m"} <= set(df):
        t, hr = df["temperature_2m"], df["relative_humidity_2m"].clip(lower=1)
        g = np.log(hr / 100) + 17.625 * t / (243.04 + t)  # Magnus
        df["dew_point_2m"] = 243.04 * g / (17.625 - g)
    return df
