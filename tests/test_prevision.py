"""Previsión completa con respuestas reales de Open-Meteo grabadas (sin red) y JSON publicado válido."""

import json
from datetime import datetime
from zoneinfo import ZoneInfo

import pandas as pd
import pytest
from conftest import LP, sin_nan

from rasante.comun.ficheros import escribir_json
from rasante.prevision.openmeteo import NIVELES_HPA
from rasante.prevision.series import en, perfil_en
from rasante.prevision.spots import cargar_spots


def test_informe_con_respuestas_grabadas(informe, tmp_path):
    assert informe["modelo"] == "v2"
    assert [s["nombre"] for s in informe["spots"]] == ["Puerto de Navacerrada", "Faro de Fisterra"]
    for s in informe["spots"]:
        assert len(s["dias"]) == 3 and s["contaminacion"] == LP
        assert s["elevacion"] is not None
        for d in s["dias"]:
            assert set(d["notas"]) == {"amanecer", "atardecer", "astro", "niebla", "luna"}
            for n in d["notas"].values():
                assert 0 <= n["nota"] <= 10
                assert n["desglose"] and all("texto" in f and "puntos" in f for f in n["desglose"])
                assert abs(max(0, min(10, sum(f["puntos"] for f in n["desglose"]))) - n["nota"]) < 0.4
            for m in ("amanecer", "atardecer"):
                assert d["notas"][m]["confianza"] in ("alta", "media", "baja")
                assert [p["km"] for p in d["meteo"][m]["camino"]] == [15, 40, 80, 150]
            assert d["sol"]["amanecer"] < d["sol"]["atardecer"]
            assert 60 < d["sol"]["az_amanecer"] < 130 and 230 < d["sol"]["az_atardecer"] < 300
            assert d["meteo"]["noche"]["horas"], "falta la nubosidad hora a hora de la noche"
    assert informe["spots"][0]["dias"][2]["fiabilidad"] == "media"

    ruta = tmp_path / "informe.json"
    escribir_json(ruta, informe)
    texto = ruta.read_text()
    assert "NaN" not in texto and "Infinity" not in texto
    sin_nan(json.loads(texto))


def test_interpolacion_al_pico_de_color():
    idx = pd.date_range("2026-10-20 19:00", periods=2, freq="h")
    df = pd.DataFrame({"cloud_cover_low": [0.0, 100.0]}, index=idx)
    assert en(df, datetime(2026, 10, 20, 19, 15))["cloud_cover_low"] == pytest.approx(25)


def test_perfil_descarta_niveles_bajo_el_suelo():
    idx = pd.date_range("2026-10-20 08:00", periods=1, freq="h")
    fila = {}
    for p, z in zip(NIVELES_HPA, (100, 320, 540, 770, 1000, 1470, 1950, 3000), strict=True):
        fila.update(
            {
                f"geopotential_height_{p}hPa": z,
                f"temperature_{p}hPa": 5,
                f"relative_humidity_{p}hPa": 99,
                f"cloud_cover_{p}hPa": 90,
            }
        )
    df = pd.DataFrame([fila], index=idx)
    niveles = perfil_en(df, datetime(2026, 10, 20, 8), suelo=650)["niveles"]
    assert min(x["z"] for x in niveles) >= 680


def test_cargar_mis_spots_ignora_comentarios(tmp_path, monkeypatch):
    from rasante.prevision import spots as S

    monkeypatch.setattr(S, "_relieve", lambda lat, lon: None)
    csv = tmp_path / "mis.csv"
    csv.write_text("nombre,lat,lon,tipo\n# comentario\nMi sitio,40.5,-3.9,embalse\n")
    spots = cargar_spots(None, csv)
    assert len(spots) == 1 and spots[0]["tipo"] == "embalse" and spots[0]["origen"] == "propio"
    assert spots[0]["provincia"] == "Madrid" and spots[0]["ccaa"] == "Comunidad de Madrid"


def test_canarias_en_su_hora_y_series_sin_desfase():
    from datetime import datetime
    from zoneinfo import ZoneInfo

    import pandas as pd

    from rasante.prevision import series
    from rasante.prevision.evaluacion import zona_de

    madrid, canarias = ZoneInfo("Europe/Madrid"), ZoneInfo("Atlantic/Canary")
    assert zona_de(-16.3, madrid) == canarias
    assert zona_de(-3.7, madrid) == madrid
    # serie horaria en hora peninsular (como se pide a Open-Meteo): 19:00 en Tenerife son las 20:00 peninsulares
    df = pd.DataFrame({"x": [0.0, 10.0, 20.0]}, index=pd.date_range("2026-01-10 19:00", periods=3, freq="h"))
    series.ZONA_SERIES = madrid
    assert series.en(df, datetime(2026, 1, 10, 19, 0, tzinfo=canarias))["x"] == 10.0
    assert series.en(df, datetime(2026, 1, 10, 20, 0, tzinfo=madrid))["x"] == 10.0
    assert (
        len(
            series.filas_entre(
                df, datetime(2026, 1, 10, 19, tzinfo=canarias), datetime(2026, 1, 10, 20, tzinfo=canarias)
            )
        )
        == 2
    )


def test_espera_ante_los_limites_de_open_meteo():
    import requests

    from rasante.prevision.openmeteo import espera_limite

    def r429(reason: str | None, cuerpo: str | None = None, retry: str | None = None) -> requests.Response:
        r = requests.Response()
        r.status_code = 429
        r.url = "https://api.open-meteo.com/v1/forecast"
        r._content = (cuerpo if cuerpo is not None else json.dumps({"error": True, "reason": reason})).encode()
        if retry:
            r.headers["Retry-After"] = retry
        return r

    # por minuto: un minuto (o lo que diga Retry-After)
    assert espera_limite(r429("Minutely API request limit exceeded. Please try again in one minute.")) == 65
    assert espera_limite(r429("Too many", retry="20")) == 20
    # por hora: hasta la hora siguiente (a las 12:40:00, 20 min y medio)
    ahora = 12 * 3600 + 40 * 60
    assert espera_limite(r429("Hourly API request limit exceeded. Please try again in the next hour."), ahora) == 1230
    # diario: no se espera
    assert espera_limite(r429("Daily API request limit exceeded. Please try again tomorrow.")) is None
    # cuerpo que no es JSON: un minuto
    assert espera_limite(r429(None, cuerpo="<html>Too Many Requests</html>")) == 65


def test_presupuesto_hora_duerme_a_la_hora_siguiente(monkeypatch):
    from rasante.prevision import openmeteo as om

    reloj = {"t": 10 * 3600 + 600.0}
    dormido: list[float] = []

    def dormir(s):
        dormido.append(s)
        reloj["t"] += s

    monkeypatch.setattr(om.time, "time", lambda: reloj["t"])
    monkeypatch.setattr(om.time, "sleep", dormir)
    om._hora_actual.update(hora=-1, usadas=0.0)
    for _ in range(45):  # 4500 llamadas: justo el presupuesto, sin esperar
        om._presupuesto_hora(100)
    assert dormido == []
    om._presupuesto_hora(100)  # la siguiente pasaría de 4500: duerme hasta las 11:00:30
    assert dormido == [3600 - 600 + 30]
    assert om._hora_actual["usadas"] == 100
    om._presupuesto_hora(100)
    assert len(dormido) == 1


SPOTS_CUPO = [
    {"id": "nav", "nombre": "Navacerrada", "lat": 40.793, "lon": -4.011, "tipo": "mirador", "contaminacion": None},
    {"id": "fis", "nombre": "Faro de Fisterra", "lat": 42.8823, "lon": -9.2718, "tipo": "faro", "contaminacion": None},
]


def test_camino_de_40_km_comparte_punto_con_el_perfil():
    from zoneinfo import ZoneInfo

    from rasante.prevision import evaluacion

    tz = ZoneInfo("Europe/Madrid")
    puntos, planes = evaluacion.planificar(SPOTS_CUPO, datetime(2026, 10, 20).date(), tz)
    assert evaluacion.REDONDEO_CAMINO == {15: 0.1, 40: 0.5, 80: 0.5, 150: 1.0}
    assert evaluacion.REDONDEO_CAMINO[40] == evaluacion.REDONDEO_PERFIL
    for plan in planes:
        for pts in plan["camino"].values():
            fuentes = {km: fuente for km, fuente, _ in pts}
            assert fuentes == {15: "camino", 40: "perfil", 80: "camino", 150: "camino"}
            i40 = next(i for km, _, i in pts if km == 40)
            assert i40 in plan["perfil"]
    assert all(round(lat / 0.5) * 0.5 == pytest.approx(lat) for lat, _ in puntos["perfil"])


def test_el_perfil_pide_tambien_las_nubes_del_camino(prevision_grabada, monkeypatch):
    from rasante.prevision import evaluacion, openmeteo

    pedidas = []
    real = openmeteo.obtener

    def espia(url, params, obligatorio=True):
        pedidas.append((url, params["hourly"].split(",")))
        return real(url, params, obligatorio)

    monkeypatch.setattr(openmeteo, "obtener", espia)
    puntos, _ = evaluacion.planificar(SPOTS_CUPO, datetime(2026, 10, 20).date(), ZoneInfo("Europe/Madrid"))
    evaluacion.pedir_todo(puntos, 3, "Europe/Madrid")
    con_perfil = [v for _, v in pedidas if "temperature_1000hPa" in v]
    assert len(con_perfil) == 1 and {"cloud_cover_low", "cloud_cover_mid", "cloud_cover_high"} <= set(con_perfil[0])
    assert len(con_perfil[0]) == 36
    assert set(openmeteo.BLOQUES) >= {"spot", "camino", "perfil", "alt", "aire"}


def test_marine_con_rejilla_de_0_2_grados():
    from rasante.prevision import mar

    assert mar.REDONDEO == 0.2


def test_mediodia_hereda_niebla_mar_y_vapor_sin_pedir_perfil_ni_marine(prevision_grabada, informe, monkeypatch):
    from rasante.prevision import openmeteo

    pedidas = []
    real = openmeteo.obtener

    def espia(url, params, obligatorio=True):
        pedidas.append((url, params["hourly"]))
        return real(url, params, obligatorio)

    monkeypatch.setattr(openmeteo, "obtener", espia)
    hoy = datetime.fromisoformat(informe["fechas"][0]).date()
    ahora = datetime.combine(hoy, datetime.min.time()).replace(hour=12, tzinfo=ZoneInfo("Europe/Madrid"))
    informe["generado"] = ahora.replace(hour=6).isoformat(timespec="minutes")
    nuevo = prevision_grabada.evaluar(SPOTS_CUPO, 3, "Europe/Madrid", hoy=hoy, previo=informe, ahora=ahora)

    assert not any("marine" in u for u, _ in pedidas)
    assert not any("hPa" in v for _, v in pedidas)
    assert nuevo["perfil_de"] == informe["generado"]
    for viejo, s in zip(informe["spots"], nuevo["spots"], strict=True):
        for dv, dn in zip(viejo["dias"], s["dias"], strict=True):
            assert dn["notas"]["niebla"] == dv["notas"]["niebla"]
            assert dn["meteo"].get("capa_nubosa") == dv["meteo"].get("capa_nubosa")
            assert dn.get("mar") == dv.get("mar")
            assert dn["meteo"]["noche"]["vapor_mm"] == dv["meteo"]["noche"]["vapor_mm"]
            assert dn["notas"]["atardecer"]["nota"] >= 0
    assert any("mar" in d for s in nuevo["spots"] for d in s["dias"])


def test_cuando_se_hereda():
    from zoneinfo import ZoneInfo

    from rasante.prevision.evaluacion import es_de_mediodia

    tz = ZoneInfo("Europe/Madrid")
    previo = {"generado": "2026-12-11T06:10+01:00"}
    assert es_de_mediodia(previo, datetime(2026, 12, 11, 12, 30, tzinfo=tz))
    assert not es_de_mediodia(previo, datetime(2026, 12, 11, 6, 30, tzinfo=tz))  # madrugada: completa
    assert not es_de_mediodia(previo, datetime(2026, 12, 12, 12, 30, tzinfo=tz))  # previo de ayer: completa
    assert not es_de_mediodia(None, datetime(2026, 12, 11, 12, 30, tzinfo=tz))
    assert not es_de_mediodia({"x": 1}, datetime(2026, 12, 11, 12, 30, tzinfo=tz))
