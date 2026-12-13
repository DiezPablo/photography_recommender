"""Cielo estimado por población (spec 029c): fórmula, calibración y esquema, sin red y con datos sintéticos."""

import json
import math
from pathlib import Path

import numpy as np
import pytest

from rasante.cielo import poblacion as p

CASOS = Path(__file__).parent / "fixtures" / "cielo_estimacion_casos.json"


def _modelo(k=0.05, fondo=0.0):
    return {**p.modelo_defecto(), "k": k, "fondo": fondo}


def test_sin_nucleos_bortle_1_con_fondo_cero():
    assert p.bortle_estimado(40.0, -3.0, [], _modelo(fondo=0.0)) == 1


def test_dentro_de_una_ciudad_de_3_millones_es_9():
    assert p.bortle_estimado(40.417, -3.704, [[40.417, -3.704, 3_000_000]], _modelo()) == 9


def test_monotono_con_la_distancia_y_la_poblacion():
    m = _modelo()
    previo = 0
    for km in (200, 100, 60, 30, 15, 5, 1, 0):
        b = p.bortle_estimado(40.0 + km / 111.0, -3.0, [[40.0, -3.0, 100_000]], m)
        assert b >= previo
        previo = b
    previo = 0
    for pob in (1000, 5000, 20_000, 100_000, 1_000_000):
        b = p.bortle_estimado(40.1, -3.0, [[40.0, -3.0, pob]], m)
        assert b >= previo
        previo = b


def test_un_nucleo_a_151_km_no_cuenta():
    lejos = [[40.0 + 151 / 111.19, -3.0, 3_000_000]]
    assert p.brillo(40.0, -3.0, lejos, _modelo()) == 0.0
    cerca = [[40.0 + 149 / 111.19, -3.0, 3_000_000]]
    assert p.brillo(40.0, -3.0, cerca, _modelo()) > 0.0


def test_radio_minimo_evita_divisiones_por_cero():
    s = p.brillo(40.0, -3.0, [[40.0, -3.0, 1000]], _modelo())
    assert math.isfinite(s) and s == pytest.approx(1000.0)  # max(0, 1 km)^-2,5 = 1


def test_cortes_de_bortle():
    assert [p.bortle_de_razon(r) for r in (0, 0.059, 0.06, 0.2, 0.5, 2, 4, 10, 20, 50)] == [
        1,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
    ]


def test_matriz_s_igual_que_la_formula_escalar():
    puntos = [[40.4, -3.7, 3_000_000], [41.0, -4.0, 50_000], [39.0, -3.0, 2000]]
    lats, lons = np.array([40.5, 40.0, 41.2]), np.array([-3.6, -3.2, -4.1])
    v = p._matriz_s(lats, lons, puntos, 2.5)
    for i in range(3):
        assert v[i] == pytest.approx(p.brillo(lats[i], lons[i], puntos, p.modelo_defecto()), rel=1e-9)


def test_casos_compartidos_con_typescript():
    doc = json.loads(CASOS.read_text())
    for c in doc["casos"]:
        assert p.brillo(c["lat"], c["lon"], doc["puntos"], doc["modelo"]) == pytest.approx(c["s"], abs=1e-5)
        assert p.bortle_estimado(c["lat"], c["lon"], doc["puntos"], doc["modelo"]) == c["bortle"]


def _fila(clase, pob, lat, lon):
    campos = [""] * 19
    campos[4], campos[5], campos[6], campos[14] = str(lat), str(lon), clase, str(pob)
    return "\t".join(campos)


def test_lectura_geonames_filtra_y_quita_duplicados():
    texto = "\n".join(
        [
            _fila("P", 5000, 40.0, -3.0),
            _fila("P", 4000, 40.002, -3.0),  # a 220 m de la anterior: duplicada
            _fila("P", 999, 41.0, -3.0),  # pocos habitantes
            _fila("H", 9000, 42.0, -3.0),  # no es población
            _fila("P", 7000, 50.0, 2.0),  # fuera de España
            _fila("P", 2000, 38.0, -4.0),
        ]
    )
    assert p.leer_geonames(texto) == [(40.0, -3.0, 5000), (38.0, -4.0, 2000)]


def test_calibracion_recupera_k_y_fondo():
    rng = np.random.default_rng(1)
    nucleos = [
        (float(rng.uniform(37, 43)), float(rng.uniform(-6, 0)), int(rng.choice([1500, 8000, 40_000, 400_000])))
        for _ in range(60)
    ]
    k, fondo = 10**-2.5, 0.12
    lats, lons = rng.uniform(37, 43, 300), rng.uniform(-6, 0, 300)
    s = p._matriz_s(lats, lons, nucleos, 2.5)
    clases = p._clases(k * s + fondo)
    spots = [(float(a), float(b), int(c)) for a, b, c in zip(lats, lons, clases, strict=True)]
    m = p.calibrar_exponente(spots, nucleos, 2.5)
    assert abs(m["log10_k"] - (-2.5)) <= 0.1
    assert abs(m["fondo"] - fondo) <= 0.04
    assert m["pct_pm1"] == 100.0
    assert p.aceptable(m)


def test_metricas_y_comparacion_con_spot_cercano():
    m = p.metricas(np.array([1, 2, 5, 9]), np.array([1, 3, 5, 5]))
    assert (m["pct_exacto"], m["pct_pm1"], m["pct_3mas"]) == (50.0, 75.0, 25.0)
    assert m["matriz"][8][4] == 1
    spots = [(40.0, -3.0, 3), (40.05, -3.0, 4), (30.0, -3.0, 2)]
    r = p.comparar_spot_cercano(spots, np.array([3, 4, 2]))
    assert r["spots"] == 2 and r["vecino"]["pct_pm1"] == 100.0


def test_esquema_del_fichero(tmp_path):
    from rasante.comun.ficheros import escribir_json

    doc = p.construir([(40.41712, -3.70356, 3_000_000)], p.modelo_defecto(), {"calibracion": {"spots": 1}})
    ruta = tmp_path / "c.json"
    escribir_json(ruta, doc)
    leido = json.loads(ruta.read_text(), parse_constant=lambda c: pytest.fail(f"NaN/Inf: {c}"))
    assert leido["fuente"] and leido["licencia"] == "CC BY 4.0" and leido["atribucion"]
    assert set(leido["modelo"]) >= {"exponente", "km_max", "hab_km2", "k", "fondo", "cortes"}
    assert leido["puntos"] == [[40.417, -3.704, 3_000_000]]


def test_la_orden_no_calibra_si_no_se_acepta(tmp_path):
    texto = _fila("P", 50_000, 40.0, -3.0)
    fuente = tmp_path / "ES.txt"
    fuente.write_text(texto)
    # spots con Bortle 1 y 9 imposibles de ajustar con un solo núcleo: la calibración falla y no escribe
    spots = {
        "features": [
            {"properties": {"contaminacion": {"bortle": b}}, "geometry": {"coordinates": [-3.0 + i * 0.01, 40.0]}}
            for i, b in enumerate([1, 9, 1, 9, 1, 9])
        ]
    }
    g = tmp_path / "spots.geojson"
    g.write_text(json.dumps(spots))
    salida = tmp_path / "out.json"
    with pytest.raises(SystemExit):
        p.main(["--fuente", str(fuente), "--calibrar", str(g), "--salida", str(salida)])
    assert not salida.exists()
