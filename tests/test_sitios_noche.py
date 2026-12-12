"""Generador de sitios para nocturna (spec 028b): filtros, orden, cupo, repetidos e INCOMPLETO. Sin red."""

import pandas as pd

from rasante.acceso.calculo import Indice
from rasante.comun.territorio import Provincias
from rasante.sitios import noche, osm, unir

PROV = Provincias()
LP = {"zona": "3b", "sqm": 21.4, "bortle": 4}


def perfil(grados: float):
    return {"angulos": [grados * 10] * 72}


def cand(nombre, lat, lon, clase="ermita"):
    return {"nombre": nombre, "lat": lat, "lon": lon, "clase": clase, "origen": "osm"}


def correr(cands, **kw):
    args = dict(
        provincias=PROV,
        zonas_starlight=[],
        cielo=lambda la, lo: LP,
        perfil=lambda la, lo: perfil(3),
        parkings=Indice([{"lat": la, "lon": lo} for la, lo in [(c["lat"] + 0.005, c["lon"]) for c in cands]]),
        fotos_noche=lambda la, lo: 0,
        mapas=[],
        spots=[],
        log=lambda m: None,
    )
    args.update(kw)
    return noche.generar(cands, **args)


def test_cada_filtro_descarta_lo_suyo():
    cs = [
        cand("Buena", 40.40, -3.70),
        cand("Bortle5", 40.50, -3.70),
        cand("Sur12", 40.60, -3.70),
        cand("Lejos", 40.70, -3.70),
    ]
    r = correr(
        cs,
        cielo=lambda la, lo: {**LP, "bortle": 5} if abs(la - 40.50) < 1e-6 else LP,
        perfil=lambda la, lo: perfil(12 if abs(la - 40.60) < 1e-6 else 3),
        parkings=Indice(
            [
                {"lat": 40.4, "lon": -3.7},
                {"lat": 40.5, "lon": -3.7},
                {"lat": 40.6, "lon": -3.7},
                {"lat": 40.725, "lon": -3.7},
            ]
        ),
    )
    assert [c.nombre for c in r.sitios] == ["Buena"]
    assert r.resumen["bortle"] == 1 and r.resumen["sur"] == 1 and r.resumen["sin_aparcamiento"] == 1


def test_clasificar_descarta_privado_y_cuevas():
    assert osm.clasificar({"building": "chapel", "access": "private"}) is None
    assert osm.clasificar({"natural": "cave_entrance", "name": "Cueva"}) is None
    assert osm.clasificar({"historic": "mine", "name": "Mina"}) is None
    assert osm.clasificar({"building": "chapel"}) == "ermita"


def test_orden_por_fotos_y_starlight():
    cs = [cand("A", 40.40, -3.70), cand("B", 40.50, -3.70), cand("C", 40.60, -3.70)]
    fotos = {40.40: 5, 40.50: 1, 40.60: 0}
    zona = [{"lat": 40.60, "lon": -3.70, "radio_km": 5, "provincia": None}]
    r = correr(cs, fotos_noche=lambda la, lo: fotos[round(la, 2)], zonas_starlight=zona)
    # C: 0 fotos + 1 de Starlight = 1,0; A: log1p(5) = 1,79; B: log1p(1) = 0,69
    assert [c.nombre for c in r.sitios] == ["A", "C", "B"]


def test_topes_por_provincia_y_total():
    # 8 en Madrid, 3 en Soria
    cs = [cand(f"M{i}", 40.40 + i * 0.01, -3.70) for i in range(8)] + [
        cand(f"S{i}", 41.76 + i * 0.01, -2.46) for i in range(3)
    ]
    r = correr(cs, por_provincia=6)
    por = pd.Series([c.provincia for c in r.sitios]).value_counts()
    assert por["Madrid"] == 6 and por["Soria"] == 3
    assert len(correr(cs, total=4).sitios) == 4


def test_sin_repetidos_frente_a_mapas_y_spots():
    cs = [cand("Mapa", 40.40, -3.70), cand("Spot", 40.50, -3.70), cand("Libre", 40.60, -3.70)]
    r = correr(
        cs,
        mapas=[{"lat": 40.4015, "lon": -3.70}],  # a ~170 m
        spots=[(40.508, -3.70)],  # a ~900 m
    )
    assert [c.nombre for c in r.sitios] == ["Libre"]


def test_foto_nocturna():
    assert noche.es_foto_nocturna([], pd.Timestamp("2024-08-01 23:40"))
    assert noche.es_foto_nocturna(["Milky Way over Spain"], pd.NaT)
    assert not noche.es_foto_nocturna(["Ermitas"], pd.Timestamp("2024-08-01 12:00"))
    assert not noche.es_foto_nocturna([], pd.NaT)


def test_conteo_incompleto_no_publica():
    def falla(la, lo):
        raise RuntimeError("Commons no responde")

    cs = [cand(f"M{i}", 40.40 + i * 0.01, -3.70) for i in range(4)]
    r = correr(cs, fotos_noche=falla)
    assert r.contados == 0 < noche.MIN_CONTADOS


def test_miradores_de_estrellas_y_starlight():
    els = [
        {"nombre": "Mirador astronómico de X", "lat": 40.4, "lon": -3.7, "clase": "mirador"},
        {"nombre": "Mirador de la Vega", "lat": 40.4, "lon": -3.7, "clase": "mirador"},
        {"nombre": "Ermita", "lat": 40.4, "lon": -3.7, "clase": "ermita"},
        {"nombre": "Pico", "lat": 40.4, "lon": -3.7, "clase": "cumbre"},
    ]
    assert [e["nombre"] for e in noche.de_osm(els)] == ["Mirador astronómico de X", "Ermita"]
    zona = [{"lat": 40.4, "lon": -3.7, "radio_km": 5, "provincia": None}]
    assert [e["nombre"] for e in noche.puntos_starlight(els, zona, PROV)] == [
        "Mirador astronómico de X",
        "Mirador de la Vega",
        "Pico",
    ]


def test_unir_suma_generados_sin_repetir_mapas():
    spots = {"features": []}
    mapas_ = [{"nombre": "Del mapa", "lat": 40.4, "lon": -3.7, "tipo": "ermita", "noche": True, "mapas": ["nocturna"]}]
    gen = [
        {"nombre": "Cerca", "lat": 40.4015, "lon": -3.7, "tipo": "ermita", "origen": "osm"},
        {"nombre": "Lejos", "lat": 40.6, "lon": -3.7, "tipo": "castillo", "origen": "osm"},
    ]
    res, _ = unir.unir(spots, mapas_, PROV, generados=gen, perfil=lambda a, b: None, cielo=lambda a, b: None)
    nombres = sorted(f["properties"]["nombre"] for f in res["features"])
    assert nombres == ["Del mapa", "Lejos"]
    lejos = next(f for f in res["features"] if f["properties"]["nombre"] == "Lejos")["properties"]
    assert lejos["prevision"] is False and lejos["noche"] is True and lejos["origen"] == "osm"
