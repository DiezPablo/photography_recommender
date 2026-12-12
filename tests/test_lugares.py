"""lugares.json (spec 003): spots y lugares de fauna en el núcleo común, enlazados por cercanía, contra el esquema."""

import copy

import pytest
from conftest import sin_nan

from rasante.comun.territorio import Provincias
from rasante.lugares import modelo
from rasante.lugares.cli import construir, errores

PROVINCIAS = Provincias()


def _spot(id_, nombre, lat, lon, tipo="mirador", origen="osm", **extra):
    props = {
        "id": id_,
        "nombre": nombre,
        "tipo_osm": tipo,
        "origen": origen,
        "provincia": "Madrid",
        "ccaa": "Comunidad de Madrid",
        "wikidata": None,
        "puntuacion": 7.2,
        "galeria": [],
        "horizonte": {"elevacion": 1800, "angulos": [0] * 45 + [100] * 45 + [20] * 90},
        "contaminacion": {"zona": "3b", "sqm": 21.38, "bortle": 4, "descripcion": "rural"},
        **extra,
    }
    return {"type": "Feature", "geometry": {"type": "Point", "coordinates": [lon, lat]}, "properties": props}


SPOTS = {
    "features": [
        _spot("mirador-de-los-robledos-aaaa", "Mirador de los Robledos", 40.857, -3.889),
        _spot(
            "penalara-bbbb",
            "Peñalara",
            40.850,
            -3.956,
            tipo="cumbre",
            origen="wikidata",
            wikidata="Q1234",
            galeria=[
                {
                    "url": "https://upload.wikimedia.org/x.jpg",
                    "autor": "Ana",
                    "licencia": "CC BY-SA 4.0",
                    "enlace": "https://commons.wikimedia.org/wiki/File:x.jpg",
                }
            ],
        ),
        _spot("faro-de-fisterra-cccc", "Faro de Fisterra", 42.882, -9.272, tipo="faro", provincia="A Coruña", ccaa="?"),
    ]
}
FAUNA = {
    "lugares": [
        {"id": "eb-L1", "n": "Rascafría · El Paular", "t": "Punto de observación", "lat": 40.888, "lon": -3.887, "r": 2, "e": 120},
        {"id": "osm-node-99", "n": "Observatorio de Santillana", "t": "Observatorio de aves", "lat": 40.72, "lon": -3.84, "r": 2},
        {"id": "wd-Q55", "n": "Lagunas de Villafáfila", "t": "Humedal Ramsar", "lat": 41.82, "lon": -5.6, "r": 9, "z": "ES0000004"},
        {"id": "eb-L2", "n": "Mar adentro", "t": "Punto de observación", "lat": 44.2, "lon": -9.9, "r": 2, "e": 5},
        {"id": "eb-L3", "n": "Marvão", "t": "Punto de observación", "lat": 39.394, "lon": -7.377, "r": 2, "e": 9},
    ]
}  # fmt: skip
NATURA = {
    "sitios": {
        "ES0000004": {"n": "Lagunas de Villafáfila", "t": "C", "a": 327.0, "lat": 41.82, "lon": -5.6, "celdas": ["10kmE299N220", "10kmE300N220"]},
        "ES3110002": {"n": "Cuenca del río Lozoya y Sierra Norte", "t": "B", "a": 500.0, "lat": 40.95, "lon": -3.8, "celdas": ["10kmE315N208"]},
    }
}  # fmt: skip
EVENTOS = [
    {"id": "nieve-guadarrama", "categoria": "nieve", "lat": 40.82, "lon": -3.95, "radio_km": 20.0},
    {"id": "grullas-villafafila", "categoria": "fauna", "lat": 41.82, "lon": -5.6, "radio_km": 15.0},
]


def _doc():
    return construir(SPOTS, FAUNA, NATURA, EVENTOS, PROVINCIAS)


def test_cumple_el_esquema_sin_nan_y_con_ids_unicos():
    doc, fuera = _doc()
    assert errores(doc) == []
    sin_nan(doc)
    ids = [x["id"] for x in doc["lugares"]]
    assert len(ids) == len(set(ids))
    # los ids de entrada no cambian; el espacio Natura sin lugar propio entra y el que ya lo tiene no se repite
    assert {"penalara-bbbb", "eb-L1", "osm-node-99", "wd-Q55", "n2k-ES3110002"} <= set(ids)
    assert "n2k-ES0000004" not in ids
    # fuera de España (Portugal) y mar adentro: no entran, pero se cuentan
    assert fuera == 2 and "eb-L2" not in ids and "eb-L3" not in ids
    assert doc["cuenta"]["catalogo"] == {"luz": 3, "fauna": 4}


def test_cada_catalogo_lleva_solo_su_bloque():
    doc, _ = _doc()
    por_id = {x["id"]: x for x in doc["lugares"]}
    pico = por_id["penalara-bbbb"]
    assert pico["catalogo"] == "luz" and "fauna" not in pico and pico["tipo"] == "cumbre"
    assert pico["luz"]["bortle"] == 4 and pico["luz"]["cielo_mag"] == 21.38
    assert pico["foto"]["autor"] == "Ana"
    assert [f["fuente"] for f in pico["fuentes"]] == ["Wikidata", "Wikimedia Commons"]
    # horizonte por rumbos, en grados (el perfil viene en décimas): abierto al norte, tapado al sureste
    assert pico["luz"]["horizonte"]["N"] == 0 and pico["luz"]["horizonte"]["SE"] == 10
    assert pico["luz"]["horizonte"]["O"] == 2
    faro = por_id["faro-de-fisterra-cccc"]
    assert faro["ccaa"] == "Galicia"  # la comunidad sale de la provincia (decisión 0007), no del dato de entrada
    humedal = por_id["wd-Q55"]
    assert humedal["catalogo"] == "fauna" and "luz" not in humedal and humedal["tipo"] == "humedal"
    assert humedal["provincia"] == "Zamora" and humedal["ccaa"] == "Castilla y León"
    assert humedal["fauna"]["celdas"] == ["10kmE299N220", "10kmE300N220"]  # las de su contorno Natura 2000
    assert humedal["fauna"]["espacio"] == {"nombre": "Lagunas de Villafáfila", "figura": "Humedal Ramsar"}
    punto = por_id["eb-L1"]
    assert punto["tipo"] == "punto_de_observacion" and punto["fauna"]["especies_ebird"] == 120
    assert punto["fauna"]["celdas"] and punto["fauna"]["espacio"] is None
    assert por_id["osm-node-99"]["fuentes"] == [{"fuente": "OpenStreetMap", "ref": "node/99", "licencia": "ODbL"}]


def test_cerca_solo_del_otro_catalogo_y_a_15_km():
    doc, _ = _doc()
    por_id = {x["id"]: x for x in doc["lugares"]}
    for x in doc["lugares"]:
        for c in x["cerca"]:
            y = por_id[c]
            assert y["catalogo"] != x["catalogo"]
            assert modelo.km(x["lat"], x["lon"], y["lat"], y["lon"]) <= modelo.KM_CERCA
    # desde un spot, el espacio Natura 2000 que tiene a menos de 15 km va antes que el punto de eBird (spec 010)
    assert por_id["mirador-de-los-robledos-aaaa"]["cerca"][:2] == ["n2k-ES3110002", "eb-L1"]
    assert por_id["eb-L1"]["cerca"] == ["mirador-de-los-robledos-aaaa", "penalara-bbbb"]
    assert por_id["faro-de-fisterra-cccc"]["cerca"] == [] and por_id["wd-Q55"]["cerca"] == []


def test_eventos_de_su_ambito():
    doc, _ = _doc()
    por_id = {x["id"]: x for x in doc["lugares"]}
    assert por_id["penalara-bbbb"]["eventos"] == ["nieve-guadarrama"]
    assert por_id["wd-Q55"]["eventos"] == ["grullas-villafafila"]
    assert por_id["eb-L1"]["eventos"] == []  # la nieve no es un evento de fauna


def test_falla_sin_fuente_sin_provincia_o_con_dos_bloques():
    doc, _ = _doc()
    malo = copy.deepcopy(doc)
    malo["lugares"][0]["fuentes"] = []
    malo["lugares"][1]["provincia"] = None
    malo["lugares"][2]["fauna"] = copy.deepcopy(malo["lugares"][-1]["fauna"])
    malo["lugares"].append(copy.deepcopy(malo["lugares"][0]))
    fallos = "\n".join(errores(malo))
    assert "fuentes" in fallos and "provincia" in fallos and "repetido" in fallos
    assert malo["lugares"][2]["id"] in fallos


def test_un_catalogo_puede_faltar():
    doc, _ = construir(SPOTS, None, None, [], PROVINCIAS)
    assert errores(doc) == [] and doc["cuenta"]["catalogo"] == {"luz": 3}


def test_idoneidad_del_spot_por_momento():
    """Spec 013: con el relieve a 10° del este al sur y a 2° al oeste, el amanecer de invierno (sol por el
    sureste) pierde la luz rasante y el de verano (por el noreste) no; el atardecer casi no se entera."""
    doc, _ = construir(SPOTS, None, None, [])
    ido = next(x for x in doc["lugares"] if x["id"].startswith("penalara"))["luz"]["idoneidad"]
    assert len(ido["amanecer"]) == len(ido["atardecer"]) == 12
    assert ido["amanecer"][5] == 10 and ido["relieve"]["amanecer"][5] == 0
    assert ido["relieve"]["amanecer"][11] == 10 and ido["amanecer"][11] == pytest.approx(4.7, abs=0.05)
    assert all(v == pytest.approx(9.5, abs=0.05) for v in ido["atardecer"])
    # noche: cielo de 21,38 mag/arcsec² y el sur a 2° (no tapa la Vía Láctea)
    assert ido["relieve"]["sur"] == 2 and ido["noche"] == pytest.approx(9.4, abs=0.05)


def test_idoneidad_usa_los_factores_de_la_prevision():
    from rasante.notas import idoneidad
    from rasante.notas.luz import factor_relieve
    from rasante.notas.noche import factor_sqm

    assert factor_relieve(None) == factor_relieve(0.5) == (1.0, 1.0)
    assert idoneidad.idoneidad_luz(None) == 10 and idoneidad.idoneidad_luz(30) == 3.5
    # un cielo urbano no llega al aprobado aunque el sur esté libre; uno oscuro con el sur tapado se queda en 6
    assert idoneidad.idoneidad_noche(18.0, 0) == round(10 * factor_sqm(18.0), 1) < 3
    assert idoneidad.idoneidad_noche(21.8, 25) == 6
    # sin perfil de relieve no se inventa nada: horizonte libre
    sin = idoneidad.de_lugar(40.0, -3.0, None, None)
    assert sin["amanecer"] == [10] * 12 and sin["relieve"]["sur"] is None and sin["relieve"]["amanecer"] == [None] * 12


def test_desde_un_spot_primero_los_lugares_de_fauna_que_interesan():
    """Spec 010: el espacio protegido a 8 km va antes que el punto de eBird pequeño a 1 km."""

    def fauna(id_, lat, lon, e=None):
        return {"id": id_, "catalogo": "fauna", "lat": lat, "lon": lon, "fauna": {"especies_ebird": e}}

    spot = {"id": "mirador-x", "catalogo": "luz", "lat": 40.0, "lon": -3.0}
    lugares = [
        spot,
        fauna("eb-pequeno", 40.009, -3.0, e=12),
        fauna("eb-grande", 40.05, -3.0, e=180),
        fauna("wd-Q1", 40.07, -3.0),
        fauna("eb-lejos", 40.3, -3.0, e=300),  # a más de 15 km
    ]
    modelo.enlazar_cerca(lugares)
    assert spot["cerca"] == ["wd-Q1", "eb-grande", "eb-pequeno"]
    # desde la fauna, los spots siguen yendo por distancia
    assert lugares[1]["cerca"] == ["mirador-x"]


def test_nota_fija_de_noche_solo_en_sitios_con_marca_y_resta_el_acceso():
    """Spec 028c: `luz.nota_noche` = idoneidad de noche − acceso (0 / −0,5 / −1), con tres factores con estado."""
    sitio = _spot("faro-oscuro", "Faro oscuro", 28.4, -17.8, noche=True)
    otro = _spot("penalara-2", "Sin marca", 40.8, -3.95)
    acceso = {"luz": {"faro-oscuro": {"m": 350, "min": 6, "lat": 28.4, "lon": -17.8}}}
    doc, _ = construir(
        {"type": "FeatureCollection", "features": [sitio, otro]}, None, None, [], PROVINCIAS, None, acceso
    )
    por_id = {x["id"]: x["luz"] for x in doc["lugares"]}
    assert "nota_noche" not in por_id["penalara-2"]
    n = por_id["faro-oscuro"]["nota_noche"]
    assert n["nota"] == por_id["faro-oscuro"]["idoneidad"]["noche"]
    assert [f["nombre"] for f in n["factores"]] == ["Cielo", "Horizonte sur", "Acceso"]
    assert n["factores"][0]["valor"] == "zona 3b · ≈ Bortle 4"
    assert n["factores"][2] == {"nombre": "Acceso", "valor": "aparcamiento a 350 m", "estado": "bien"}
    assert errores(doc) == []


def test_nota_de_noche_acceso_lejos_sin_aparcamiento_y_minimo_cero():
    from rasante.notas.idoneidad import nota_noche

    base = nota_noche(21.38, 2, "3b", 4, 100)["nota"]
    assert nota_noche(21.38, 2, "3b", 4, 1200)["nota"] == pytest.approx(base - 0.5, abs=0.05)
    sin = nota_noche(21.38, 2, "3b", 4, None)
    assert sin["nota"] == pytest.approx(base - 1, abs=0.05) and sin["factores"][2]["estado"] == "mal"
    assert nota_noche(16.0, 30, "7a", 8, None)["nota"] >= 0
