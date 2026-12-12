"""Sitios de los mapas de fotógrafos (spec 028a): KML → CSV, fusión, limpieza de nombres y `sitios unir`."""

import csv
import json

import pytest

from rasante.comun.territorio import Provincias
from rasante.prevision.spots import cargar_spots
from rasante.sitios import mapas
from rasante.sitios.cli import main as cli
from rasante.sitios.osm import IndiceOsm, clasificar, leer_elementos
from rasante.sitios.unir import unir

PROV = Provincias()
NOMBRES_PROV = [p["provincia"] for p in PROV.props]


def kml(*carpetas: tuple[str, list[str]]) -> str:
    cuerpo = "".join(f"<Folder><name>{n}</name>{''.join(ps)}</Folder>" for n, ps in carpetas)
    return f'<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>{cuerpo}</Document></kml>'


def punto(nombre: str, lat: float, lon: float, extra: str = "") -> str:
    return (
        f"<Placemark><name>{nombre}</name><description>Foto http://x.es/a.jpg @autor</description>{extra}"
        f"<Point><coordinates>{lon},{lat},0</coordinates></Point></Placemark>"
    )


def linea(nombre: str) -> str:
    return (
        f"<Placemark><name>{nombre}</name><LineString><coordinates>-3.7,40.4,0 -3.71,40.41,0</coordinates>"
        "</LineString></Placemark>"
    )


def poligono(nombre: str) -> str:
    return (
        f"<Placemark><name>{nombre}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>"
        "-3.7,40.4,0 -3.71,40.41,0 -3.7,40.42,0 -3.7,40.4,0</coordinates></LinearRing></outerBoundaryIs></Polygon>"
        "</Placemark>"
    )


OSM = IndiceOsm(
    [
        {"nombre": "Ermita de San Roque", "lat": 40.4001, "lon": -3.7001, "clase": "ermita"},
        {"nombre": None, "lat": 41.0001, "lon": -3.5001, "clase": "arbol"},
        {"nombre": "Pantano de Beleña", "lat": 40.9, "lon": -3.2, "clase": "mirador"},
    ],
    [{"nombre": "Valverde de los Arroyos", "lat": 41.01, "lon": -3.5, "clase": None}],
)


def puntos(mapa, texto):
    ps, faltan = mapas.puntos_de_mapa(mapa, texto, PROV, OSM)
    return ps, faltan


def test_solo_puntos_y_sin_rutas_ni_servicios():
    texto = kml(
        ("Miradores", [punto("Mirador del Alto", 40.5, -3.6), linea("Ruta larga"), poligono("Zona")]),
        ("Parkings", [punto("Parking del Alto", 40.5, -3.61)]),
        ("Servicios", [punto("Gasolinera", 40.6, -3.6)]),
        ("Rutas", [punto("Inicio de ruta", 40.6, -3.7)]),
    )
    ps, faltan = puntos("colaborativo", texto)
    assert [p["nombre"] for p in ps] == ["Mirador del Alto"]
    assert ps[0]["tipo"] == "mirador" and not ps[0]["noche"] and not faltan


def test_fuera_de_espana_y_nombres_excluidos():
    texto = kml(("Miradores", [punto("Mirador de Lisboa", 38.72, -9.14), punto("Terraza del Valle", 40.5, -3.6)]))
    assert puntos("colaborativo", texto)[0] == []


def test_carpeta_sin_mapear_se_lista_con_su_nombre():
    texto = kml(("Rarezas raras", [punto("Cosa Rara", 40.5, -3.6)]))
    with pytest.raises(mapas.CarpetasSinMapear, match="Rarezas raras"):
        mapas.importar({"colaborativo": texto}, PROV, OSM)


def test_rio_con_nombre_de_agua_es_agua():
    texto = kml(("Ríos", [punto("Embalse de Pálmaces", 40.8, -2.4), punto("Cascada del Purgatorio", 40.7, -2.3)]))
    ps, _ = puntos("rbg", texto)
    assert {p["nombre"]: p["tipo"] for p in ps} == {"Embalse de Pálmaces": "agua", "Cascada del Purgatorio": "cascada"}


@pytest.mark.parametrize(
    ("bruto", "limpio"),
    [
        ("MP Mirador de la Peña", "Mirador de la Peña"),
        ("Guadalajara - Cascada de Aragosa", "Cascada de Aragosa"),
        ("Cumbre del Ocejón (por Juan Pérez)", "Cumbre del Ocejón"),
        ("MP Guadalajara - Hayedo de Tejera Negra (por @fulano)", "Hayedo de Tejera Negra"),
    ],
)
def test_limpieza_de_nombres(bruto, limpio):
    assert mapas.limpiar_nombre(bruto, NOMBRES_PROV) == limpio


def test_nombre_descriptivo():
    assert mapas.es_descriptivo("Árbol circumpolares pantano")
    assert mapas.es_descriptivo("Mirador")
    assert not mapas.es_descriptivo("Ermita de San Roque")
    assert not mapas.es_descriptivo("Montánchez")


def test_nombre_descriptivo_toma_el_de_osm_o_tipo_y_localidad():
    # junto a un elemento con nombre: el de OSM
    texto = kml(("Miradores", [punto("Mirador desde arriba del pantano", 40.9001, -3.2001)]))
    (sitio,) = mapas.importar({"colaborativo": texto}, PROV, OSM)
    assert sitio["nombre"] == "Pantano de Beleña"
    # sin elemento con nombre cerca: «Tipo · Localidad»
    texto = kml(("Nocturnas", [punto("Árbol circumpolares pantano", 41.0001, -3.5001)]))
    (sitio,) = mapas.importar({"colaborativo": texto}, PROV, OSM)
    assert sitio["nombre"] == "Árbol · Valverde de los Arroyos"
    assert sitio["tipo"] == "arbol" and sitio["noche"]


def test_fusion_a_menos_de_300_m_hereda_la_noche_y_el_primer_tipo():
    colab = kml(("Miradores", [punto("Mirador", 40.4001, -3.7001)]))
    noct = kml(("Fotos", [punto("MP Ermita de San Roque", 40.4015, -3.7001)]))  # ~165 m
    sitios = mapas.importar({"colaborativo": colab, "nocturna": noct}, PROV, OSM)
    assert len(sitios) == 1
    s = sitios[0]
    assert s["nombre"] == "Ermita de San Roque"  # el no descriptivo
    assert s["tipo"] == "mirador"  # el del primer mapa
    assert s["noche"] is True
    assert s["mapas"] == ["colaborativo", "nocturna"]


def test_a_mas_de_300_m_son_dos():
    colab = kml(("Miradores", [punto("Mirador A", 40.40, -3.70), punto("Mirador B", 40.404, -3.70)]))
    assert len(mapas.importar({"colaborativo": colab}, PROV, OSM)) == 2


def test_csv_sin_mas_columnas_ni_urls_ni_autores(tmp_path):
    texto = kml(
        ("Miradores", [punto("Mirador de la Peña (por Ana)", 40.5, -3.6)]),
        ("Nocturnas", [punto("Ermita de San Roque", 40.4, -3.7)]),
    )
    ruta = tmp_path / "s.csv"
    mapas.escribir_csv(mapas.importar({"colaborativo": texto}, PROV, OSM), ruta)
    filas = list(csv.reader(ruta.open(encoding="utf-8")))
    assert filas[0] == ["nombre", "lat", "lon", "tipo", "noche", "mapas"]
    assert all(len(f) == 6 for f in filas)
    for celda in (c for f in filas for c in f):
        assert "http" not in celda and "@" not in celda and "(por" not in celda
    assert {s["noche"] for s in mapas.leer_csv(ruta)} == {True, False}


def test_el_csv_publicado_cumple_las_reglas():
    filas = mapas.leer_csv()
    for s in filas:
        assert all(x not in s["nombre"] for x in ("http", "@", "(por"))
    assert not filas or 1050 <= len(filas) <= 1200


def test_clasificar_osm():
    assert clasificar({"building": "chapel"}) == "ermita"
    assert clasificar({"natural": "arch"}) == "arco"
    assert clasificar({"natural": "tree"}) is None
    assert clasificar({"natural": "tree", "name": "El Abuelo"}) == "arbol"
    assert clasificar({"historic": "castle", "access": "private"}) is None
    assert clasificar({"natural": "cave_entrance"}) is None


def test_leer_elementos_de_osm_xml(tmp_path):
    f = tmp_path / "x.osm"
    f.write_text(
        '<?xml version="1.0"?><osm version="0.6">'
        '<node id="1" lat="40.4" lon="-3.7"><tag k="historic" v="ruins"/><tag k="name" v="Ruinas del Alto"/></node>'
        '<node id="2" lat="40.5" lon="-3.6"><tag k="place" v="village"/><tag k="name" v="Pueblo"/></node>'
        '<node id="3" lat="40.6" lon="-3.6"><tag k="amenity" v="bench"/></node>'
        "</osm>"
    )
    d = leer_elementos(f)
    assert [e["clase"] for e in d["elementos"]] == ["ruina"]
    assert [x["nombre"] for x in d["localidades"]] == ["Pueblo"]


# --- sitios unir ---


def feat(nombre, lat, lon, **p):
    props = {"id": nombre.lower().replace(" ", "-"), "nombre": nombre, "tipo_osm": "mirador", "origen": "osm", **p}
    return {"type": "Feature", "geometry": {"type": "Point", "coordinates": [lon, lat]}, "properties": props}


def sitio(nombre, lat, lon, noche=True):
    return {"nombre": nombre, "lat": lat, "lon": lon, "tipo": "ermita", "noche": noche, "mapas": ["nocturna"]}


def correr(spots, sitios, **kw):
    return unir(spots, sitios, PROV, perfil=lambda *_: None, cielo=lambda *_: None, **kw)


def ids(r):
    return {f["properties"]["nombre"]: f["properties"] for f in r["features"]}


def test_unir_a_800_m_solo_marca_noche():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, res = correr(spots, [sitio("Ermita", 40.4072, -3.7)])  # ~800 m
    assert list(ids(r)) == ["Mirador"] and ids(r)["Mirador"]["noche"] is True and res["marcados"] == 1


def test_unir_a_1_2_km_se_anade_sin_prevision():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, res = correr(spots, [sitio("Ermita", 40.4108, -3.7)])  # ~1,2 km
    p = ids(r)["Ermita"]
    assert p["prevision"] is False and p["noche"] is True and p["origen"] == "mapas" and res["añadidos"] == 1
    assert ids(r)["Mirador"]["prevision"] is True and ids(r)["Mirador"]["noche"] is False


def test_unir_si_el_spot_sale_el_sitio_vuelve_a_entrar():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    sit = [sitio("Ermita", 40.4072, -3.7)]
    r, _ = correr(spots, sit)
    assert "Ermita" not in ids(r)
    r2, _ = correr({"type": "FeatureCollection", "features": []}, sit)
    assert ids(r2)["Ermita"]["prevision"] is False
    # y es idempotente: repetir sobre el resultado no duplica nada
    r3, _ = correr(r2, sit)
    assert len(r3["features"]) == 1


def test_unir_quita_la_marca_si_el_sitio_ya_no_esta():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7, noche=True, prevision=True)]}
    r, _ = correr(spots, [])
    assert ids(r)["Mirador"]["noche"] is False


def test_unir_sin_marca_de_noche_no_se_anade_si_no_se_pide_paisaje():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, _ = correr(spots, [sitio("Cascada", 40.5, -3.7, noche=False)], incluir_paisaje=False)
    assert "Cascada" not in ids(r)


def test_unir_paisaje_a_1_2_km_se_anade_sin_prevision_ni_noche():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, res = unir(
        spots,
        [sitio("Cascada", 40.4108, -3.7, noche=False)],
        PROV,
        perfil=lambda *_: {"elevacion": 900, "angulos": [0] * 180},
        cielo=lambda *_: {"zona": "2a", "sqm": 21.9, "bortle": 3, "descripcion": "rural"},
    )
    p = ids(r)["Cascada"]
    assert p["prevision"] is False and p["noche"] is False and res["añadidos"] == 1
    assert ids(r)["Mirador"]["noche"] is False
    from rasante.lugares.cli import construir

    r["features"][0]["properties"] |= {"provincia": "Madrid", "ccaa": "Comunidad de Madrid"}
    for f in r["features"]:
        f["properties"] |= {"provincia": "Madrid", "ccaa": "Comunidad de Madrid"}
    doc, _ = construir(r, None, None, [], PROV)
    luz = next(x for x in doc["lugares"] if x["nombre"] == "Cascada")["luz"]
    assert luz["prevision"] is False and luz["noche"] is False and "idoneidad" in luz and "nota_noche" not in luz


def test_unir_paisaje_a_800_m_de_un_spot_no_se_anade():
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, res = correr(spots, [sitio("Cascada", 40.4072, -3.7, noche=False)])
    assert list(ids(r)) == ["Mirador"] and res["añadidos"] == 0 and ids(r)["Mirador"]["noche"] is False


def test_planificar_no_recibe_sitios_de_paisaje(tmp_path):
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, _ = correr(spots, [sitio("Cascada", 40.5, -3.7, noche=False)])
    assert len(r["features"]) == 2
    f = tmp_path / "spots.geojson"
    f.write_text(json.dumps(r))
    assert [s["nombre"] for s in cargar_spots(f, None)] == ["Mirador"]


def test_planificar_no_recibe_sitios_sin_prevision(tmp_path):
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, _ = correr(spots, [sitio("Ermita", 40.5, -3.7)])
    assert len(r["features"]) == 2
    f = tmp_path / "spots.geojson"
    f.write_text(json.dumps(r))
    assert [s["nombre"] for s in cargar_spots(f, None)] == ["Mirador"]


def test_cli_unir(tmp_path):
    spots = tmp_path / "spots.geojson"
    spots.write_text(json.dumps({"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}))
    ruta = tmp_path / "s.csv"
    ruta.write_text("nombre,lat,lon,tipo,noche,mapas\nErmita,40.5,-3.7,ermita,1,nocturna\n", encoding="utf-8")
    import rasante.sitios.unir as u

    original = (u._perfil, u._cielo)
    u._perfil = u._cielo = lambda *_: None
    try:
        cli(["unir", "--spots", str(spots), "--csv", str(ruta)])
    finally:
        u._perfil, u._cielo = original
    r = json.loads(spots.read_text())
    assert len(r["features"]) == 2


def test_lugares_valida_con_el_esquema_nuevo():
    from rasante.lugares.cli import construir, errores

    horizonte = {"elevacion": 900, "angulos": [0] * 180}
    cielo = {"zona": "2a", "sqm": 21.9, "bortle": 3, "descripcion": "rural"}
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, _ = unir(
        spots,
        [sitio("Ermita", 40.5, -3.7)],
        PROV,
        perfil=lambda *_: horizonte,
        cielo=lambda *_: cielo,
    )
    for f in r["features"]:
        f["properties"] |= {"provincia": "Madrid", "ccaa": "Comunidad de Madrid"}
    doc, _ = construir(r, None, None, [], PROV)
    assert errores(doc) == []
    ermita = next(x for x in doc["lugares"] if x["nombre"] == "Ermita")
    assert ermita["tipo"] == "monumento"
    assert ermita["luz"]["prevision"] is False and ermita["luz"]["noche"] is True
    assert ermita["fuentes"] == [
        {"fuente": "Mapas de fotógrafos", "ref": None, "licencia": "solo coordenadas y nombre"}
    ]


def test_carpetas_de_los_mapas_reales_y_rutas_de_google():
    texto = kml(
        ("Montaña", [punto("Pico del Águila", 40.5, -3.6)]),
        ("Norte", [punto("Mirador de Abajo", 40.6, -3.7)]),
        ("Indicaciones de A a B", [punto("Punto de ruta", 40.7, -3.7)]),
    )
    ps, faltan = puntos("rbg", texto)
    assert {p["nombre"]: p["tipo"] for p in ps} == {"Pico del Águila": "cumbre", "Mirador de Abajo": "otro"}
    assert not faltan


def test_los_mid_de_los_cuatro_mapas_estan_puestos():
    assert list(mapas.MAPAS) == ["colaborativo", "rbg", "processingraw", "nocturna"]
    assert all(mapas.MAPAS.values()) and mapas.MAPA_NOCTURNO == "nocturna"


def test_unir_con_paisaje_no_hace_ninguna_peticion_a_open_meteo(monkeypatch):
    import requests

    def sin_red(*a, **k):
        raise AssertionError("petición de red inesperada")

    monkeypatch.setattr(requests.Session, "request", sin_red)
    spots = {"type": "FeatureCollection", "features": [feat("Mirador", 40.4, -3.7)]}
    r, res = correr(spots, [sitio(f"Sitio {i}", 40.5 + i * 0.02, -3.7, noche=False) for i in range(5)])
    assert res["añadidos"] == 5
    assert [s["nombre"] for s in cargar_spots_de(r)] == ["Mirador"]


def cargar_spots_de(r):
    import tempfile
    from pathlib import Path

    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / "spots.geojson"
        f.write_text(json.dumps(r))
        return cargar_spots(f, None)
