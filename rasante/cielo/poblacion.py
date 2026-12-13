"""Cielo estimado por población (spec 029c, decisión 0038) → cielo_poblaciones.json.

Lee los núcleos de población de España (GeoNames ES.zip, CC BY 4.0), se queda con los de 1 000 habitantes o más y
escribe el fichero con los parámetros de la fórmula de Walker. Con `--calibrar spots.geojson` ajusta la escala K y
el fondo F contra el `contaminacion.bortle` de los spots (atlas de Lorenz) y no escribe nada si no se alcanza la
aceptación.

  python -m rasante cielo-poblaciones --fuente ES.zip --salida salida/cielo_poblaciones.json --calibrar spots.geojson

La fórmula está repetida en TypeScript (spec 029d); `tests/fixtures/cielo_estimacion_casos.json` vigila que den lo mismo.
"""

from __future__ import annotations

import argparse
import io
import json
import math
import sys
import zipfile
from bisect import bisect_right
from datetime import UTC, datetime
from pathlib import Path

import numpy as np

from rasante.comun.ficheros import escribir_json

POBLACION_MINIMA = 1000
EXPONENTE = 2.5
KM_MAX = 150.0
HAB_KM2 = 15000.0  # densidad de un casco urbano: radio = √(P / HAB_KM2) km, mínimo 1 km
# R (brillo artificial / natural) → Bortle: los cortes de las zonas del atlas con la tabla PALETA de contaminacion.py
CORTES = [0.06, 0.19, 0.33, 1.0, 3.0, 5.2, 15.6, 46.8]
# valores de partida, sin calibrar (la calibración del job los sustituye)
K_DEFECTO = 0.002
FONDO_DEFECTO = 0.1
# dominio: península, Baleares, Canarias, Ceuta y Melilla
LAT_MIN, LAT_MAX, LON_MIN, LON_MAX = 27.0, 44.5, -19.0, 5.0

FUENTE = "GeoNames (ES.zip), núcleos de población"
LICENCIA = "CC BY 4.0"
ATRIBUCION = "Poblaciones: GeoNames, geonames.org (CC BY 4.0)"

MIN_PM1 = 80.0  # % de spots a ±1 clase que se exige
MAX_3MAS = 3.0  # % máximo de spots a 3 o más clases
RADIO_TIERRA = 6371.0


def modelo_defecto(exponente: float = EXPONENTE) -> dict:
    return {
        "exponente": exponente,
        "km_max": KM_MAX,
        "hab_km2": HAB_KM2,
        "k": K_DEFECTO,
        "fondo": FONDO_DEFECTO,
        "cortes": list(CORTES),
    }


# ───────────────────────────── lectura de la fuente ─────────────────────────────


def leer_geonames(texto: str) -> list[tuple[float, float, int]]:
    """Núcleos (lat, lon, población) de un ES.txt de GeoNames: clase P, población ≥ mínima, en el dominio y sin
    duplicados a menos de 1 km (se queda la de más población)."""
    candidatos: list[tuple[float, float, int]] = []
    for linea in texto.splitlines():
        c = linea.split("\t")
        if len(c) < 15 or c[6] != "P":
            continue
        try:
            pob, lat, lon = int(c[14] or 0), float(c[4]), float(c[5])
        except ValueError:
            continue
        if pob < POBLACION_MINIMA or not (LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX):
            continue
        candidatos.append((lat, lon, pob))
    candidatos.sort(key=lambda t: -t[2])
    elegidos: list[tuple[float, float, int]] = []
    celdas: dict[tuple[int, int], list[int]] = {}  # celdas de ~0,02° para buscar vecinos
    for lat, lon, pob in candidatos:
        ci, cj = int(lat / 0.02), int(lon / 0.02)
        repetido = any(
            distancia_km(lat, lon, elegidos[i][0], elegidos[i][1]) < 1.0
            for di in (-1, 0, 1)
            for dj in (-1, 0, 1)
            for i in celdas.get((ci + di, cj + dj), [])
        )
        if repetido:
            continue
        celdas.setdefault((ci, cj), []).append(len(elegidos))
        elegidos.append((lat, lon, pob))
    return elegidos


def leer_fuente(ruta: Path) -> list[tuple[float, float, int]]:
    if ruta.suffix == ".zip":
        with zipfile.ZipFile(ruta) as z:
            texto = io.TextIOWrapper(z.open("ES.txt"), encoding="utf-8").read()
    else:
        texto = ruta.read_text(encoding="utf-8")
    return leer_geonames(texto)


# ───────────────────────────────── la fórmula ─────────────────────────────────


def distancia_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * RADIO_TIERRA * math.asin(math.sqrt(a))


def brillo(lat: float, lon: float, puntos: list, modelo: dict) -> float:
    """S = Σ Pᵢ · max(dᵢ, rᵢ)^−exponente, sobre los núcleos a dᵢ ≤ km_max; rᵢ = max(1, √(Pᵢ / hab_km2)) km."""
    s = 0.0
    for plat, plon, pob in puntos:
        d = distancia_km(lat, lon, plat, plon)
        if d > modelo["km_max"]:
            continue
        r = max(1.0, math.sqrt(pob / modelo["hab_km2"]))
        s += pob * max(d, r) ** -modelo["exponente"]
    return s


def razon(s: float, modelo: dict) -> float:
    """R = K · S + F: cuántas veces el brillo artificial supera al natural."""
    return modelo["k"] * s + modelo["fondo"]


def bortle_de_razon(r: float, cortes: list[float] = CORTES) -> int:
    return 1 + bisect_right(cortes, r)


def bortle_estimado(lat: float, lon: float, puntos: list, modelo: dict) -> int:
    return bortle_de_razon(razon(brillo(lat, lon, puntos, modelo), modelo), modelo["cortes"])


def nivel(bortle: int) -> str:
    """Mismos umbrales que `nivelBortle` de la web."""
    return "muy bien" if bortle <= 2 else "bien" if bortle <= 4 else "regular" if bortle <= 6 else "mal"


# ───────────────────────────────── calibración ─────────────────────────────────


def _matriz_s(lats: np.ndarray, lons: np.ndarray, puntos: list, exponente: float) -> np.ndarray:
    """S de cada punto (vectorizado; misma cuenta que `brillo`)."""
    if not puntos:
        return np.zeros(len(lats))
    pl = np.radians(np.array([p[0] for p in puntos]))
    po = np.radians(np.array([p[1] for p in puntos]))
    pob = np.array([p[2] for p in puntos], dtype=float)
    radio = np.maximum(1.0, np.sqrt(pob / HAB_KM2))
    s = np.zeros(len(lats))
    for i in range(0, len(lats), 200):
        la = np.radians(lats[i : i + 200])[:, None]
        lo = np.radians(lons[i : i + 200])[:, None]
        a = np.sin((pl[None, :] - la) / 2) ** 2 + np.cos(la) * np.cos(pl)[None, :] * np.sin((po[None, :] - lo) / 2) ** 2
        d = 2 * RADIO_TIERRA * np.arcsin(np.sqrt(a))
        t = pob[None, :] * np.maximum(d, radio[None, :]) ** -exponente
        s[i : i + 200] = np.where(d <= KM_MAX, t, 0.0).sum(axis=1)
    return s


def spots_con_bortle(spots: dict) -> list[tuple[float, float, int]]:
    salida = []
    for f in spots.get("features", []):
        b = ((f.get("properties") or {}).get("contaminacion") or {}).get("bortle")
        if not b:
            continue
        lon, lat = f["geometry"]["coordinates"][:2]
        salida.append((lat, lon, int(b)))
    return salida


def _clases(r: np.ndarray, cortes: list[float] = CORTES) -> np.ndarray:
    return 1 + np.searchsorted(np.array(cortes), r, side="right")


def metricas(real: np.ndarray, est: np.ndarray) -> dict:
    n = len(real)
    d = np.abs(real - est)
    matriz = np.zeros((9, 9), dtype=int)  # filas: atlas; columnas: estimación
    for a, e in zip(real, est, strict=True):
        matriz[a - 1][e - 1] += 1
    niv = np.array([nivel(int(x)) for x in real]) == np.array([nivel(int(x)) for x in est])
    return {
        "spots": n,
        "pct_exacto": round(100 * float((d == 0).mean()), 1) if n else 0.0,
        "pct_pm1": round(100 * float((d <= 1).mean()), 1) if n else 0.0,
        "pct_3mas": round(100 * float((d >= 3).mean()), 1) if n else 0.0,
        "pct_nivel": round(100 * float(niv.mean()), 1) if n else 0.0,
        "matriz": matriz.tolist(),
    }


def calibrar_exponente(spots: list[tuple[float, float, int]], puntos: list, exponente: float) -> dict:
    """Busca log10 K (pasos de 0,05) y F (0 a 0,3, pasos de 0,02) que maximizan el % a ±1 (desempate: % exacto)."""
    lats = np.array([s[0] for s in spots])
    lons = np.array([s[1] for s in spots])
    real = np.array([s[2] for s in spots])
    s = _matriz_s(lats, lons, puntos, exponente)
    mejor = None
    for logk in np.round(np.arange(-5.0, 1.0001, 0.05), 2):
        k = 10.0**logk
        for fondo in np.round(np.arange(0.0, 0.3001, 0.02), 2):
            est = _clases(k * s + fondo)
            d = np.abs(real - est)
            clave = (int((d <= 1).sum()), int((d == 0).sum()))
            if mejor is None or clave > mejor[0]:
                mejor = (clave, float(logk), float(fondo))
    _, logk, fondo = mejor
    est = _clases(10.0**logk * s + fondo)
    return {
        "exponente": exponente,
        "log10_k": logk,
        "k": 10.0**logk,
        "fondo": fondo,
        **metricas(real, est),
        "_est": est,
    }


def aceptable(m: dict) -> bool:
    return m["spots"] > 0 and m["pct_pm1"] >= MIN_PM1 and m["pct_3mas"] <= MAX_3MAS


def calibrar(spots: list[tuple[float, float, int]], puntos: list) -> dict:
    """Con exponente 2,5; solo si no se acepta, prueba 2,0–3,0 en pasos de 0,25 y se queda con el mejor."""
    m = calibrar_exponente(spots, puntos, EXPONENTE)
    if aceptable(m):
        return m
    otros = [calibrar_exponente(spots, puntos, e) for e in (2.0, 2.25, 2.75, 3.0)]
    return max([m, *otros], key=lambda x: (x["pct_pm1"], x["pct_exacto"]))


def comparar_spot_cercano(spots: list[tuple[float, float, int]], est: np.ndarray, km: float = 15.0) -> dict | None:
    """Acierto de usar el Bortle del spot más cercano a ≤ km (sin el propio spot) frente a la estimación, sobre los
    spots que tienen alguno."""
    real, vecino, estim = [], [], []
    for i, (lat, lon, b) in enumerate(spots):
        mejor = None
        for j, (la, lo, bj) in enumerate(spots):
            if i == j:
                continue
            d = distancia_km(lat, lon, la, lo)
            if d <= km and (mejor is None or d < mejor[0]):
                mejor = (d, bj)
        if mejor:
            real.append(b)
            vecino.append(mejor[1])
            estim.append(int(est[i]))
    if not real:
        return None
    real_a = np.array(real)
    v, e = metricas(real_a, np.array(vecino)), metricas(real_a, np.array(estim))
    return {"spots": len(real), "vecino": v, "estimacion": e}


def resumen_md(m: dict, comparacion: dict | None, aceptada: bool, n_nucleos: int) -> str:
    t = [
        "### Cielo estimado por población (029c)\n",
        f"Núcleos de ≥ {POBLACION_MINIMA} habitantes: {n_nucleos}. Spots con Bortle del atlas: {m['spots']}.\n",
        f"Parámetros: exponente {m['exponente']}, log10 K = {m['log10_k']:.2f} (K = {m['k']:.5f}), F = {m['fondo']:.2f}.\n",
        f"- Exacto: {m['pct_exacto']} %\n- A ±1 clase: {m['pct_pm1']} % (mínimo {MIN_PM1:.0f} %)\n"
        f"- A 3 o más clases: {m['pct_3mas']} % (máximo {MAX_3MAS:.0f} %)\n- Nivel coincidente: {m['pct_nivel']} %\n",
        f"Aceptación: **{'cumplida' if aceptada else 'NO cumplida: no se publica'}**.\n",
        "Matriz de confusión (filas: atlas 1-9; columnas: estimación 1-9):\n",
        "| atlas \\ est | " + " | ".join(str(i) for i in range(1, 10)) + " |",
        "|---|" + "---|" * 9,
    ]
    for i, fila in enumerate(m["matriz"], 1):
        t.append(f"| {i} | " + " | ".join(str(x) for x in fila) + " |")
    if comparacion:
        v, e = comparacion["vecino"], comparacion["estimacion"]
        t += [
            "",
            f"Comparación sobre los {comparacion['spots']} spots con otro spot a ≤ 15 km (pregunta 3):\n",
            f"- Bortle del spot cercano: exacto {v['pct_exacto']} %, ±1 {v['pct_pm1']} %, nivel {v['pct_nivel']} %",
            f"- Estimación: exacto {e['pct_exacto']} %, ±1 {e['pct_pm1']} %, nivel {e['pct_nivel']} %",
        ]
    return "\n".join(t) + "\n"


# ──────────────────────────────────── fichero ────────────────────────────────────


def construir(nucleos: list[tuple[float, float, int]], modelo: dict, extra: dict | None = None) -> dict:
    doc = {
        "generado": datetime.now(UTC).isoformat(timespec="seconds"),
        "fuente": FUENTE,
        "licencia": LICENCIA,
        "atribucion": ATRIBUCION,
        "año_padron": None,  # GeoNames no declara año; se rellena si la fuente es el padrón del INE
        "modelo": {**modelo, **(extra or {})},
        "puntos": [[round(lat, 3), round(lon, 3), pob] for lat, lon, pob in nucleos],
    }
    return doc


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="python -m rasante cielo-poblaciones", description=__doc__.split("\n")[0])
    ap.add_argument("--fuente", type=Path, required=True, help="ES.zip o ES.txt de GeoNames")
    ap.add_argument("--salida", type=Path, default=Path("salida/cielo_poblaciones.json"))
    ap.add_argument("--calibrar", type=Path, help="spots.geojson con contaminacion.bortle")
    ap.add_argument("--resumen", type=Path, help="fichero donde añadir el resumen (GITHUB_STEP_SUMMARY)")
    a = ap.parse_args(argv)

    nucleos = leer_fuente(a.fuente)
    print(f"Núcleos de ≥ {POBLACION_MINIMA} habitantes: {len(nucleos)}")
    modelo, extra = modelo_defecto(), None
    if a.calibrar:
        spots = spots_con_bortle(json.loads(a.calibrar.read_text()))
        if not spots:
            sys.exit("Sin spots con contaminacion.bortle: no se puede calibrar")
        m = calibrar(spots, nucleos)
        comparacion = comparar_spot_cercano(spots, m["_est"])
        ok = aceptable(m)
        texto = resumen_md(m, comparacion, ok, len(nucleos))
        print(texto)
        if a.resumen:
            with a.resumen.open("a") as f:
                f.write(texto)
        if not ok:
            sys.exit("La calibración no alcanza la aceptación (±1 clase ≥ 80 % y ≥ 3 clases ≤ 3 %): no se escribe")
        modelo = {**modelo_defecto(m["exponente"]), "k": round(m["k"], 6), "fondo": m["fondo"]}
        extra = {"calibracion": {"spots": m["spots"], "pct_exacto": m["pct_exacto"], "pct_pm1": m["pct_pm1"]}}
    doc = construir(nucleos, modelo, extra)
    escribir_json(a.salida, doc)
    print(f"Escrito {a.salida} ({a.salida.stat().st_size / 1024:.0f} KB)")
