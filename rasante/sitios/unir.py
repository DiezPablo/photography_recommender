"""`sitios unir`: junta en spots.geojson los spots del descubrimiento y los sitios añadidos (spec 028).

Es idempotente: parte siempre de los spots seleccionados (los que tienen previsión) y vuelve a decidir qué sitios
entran, así que si un spot sale de la selección su sitio vuelve a entrar como sitio propio.
"""

from __future__ import annotations

import math
from collections import defaultdict
from collections.abc import Callable

import requests

from rasante.acceso.calculo import km
from rasante.cielo.contaminacion import contaminacion
from rasante.comun.ids import id_spot
from rasante.comun.territorio import Provincias, ccaa_de
from rasante.terreno import horizonte

# a menos de esto de un spot, el sitio no se añade: el spot gana la marca de noche
RADIO_SPOT_KM = 1.0
RADIO_MAPAS_KM = 0.3  # a menos de esto de un sitio de los mapas, gana el del mapa (028b)
CELDA = 0.02  # grados, para no comparar cada sitio con 1 500 spots
ORIGEN = "mapas"


def con_prevision(f: dict) -> bool:
    return f["properties"].get("prevision") is not False


class _Cercanos:
    def __init__(self, features: list[dict]):
        self.celdas: dict[tuple[int, int], list[dict]] = defaultdict(list)
        for f in features:
            lon, lat = f["geometry"]["coordinates"][:2]
            self.celdas[(int(lat // CELDA), int(lon // CELDA))].append(f)

    def cerca(self, lat: float, lon: float, radio_km: float) -> dict | None:
        alcance = math.ceil(radio_km / (111 * CELDA * math.cos(math.radians(lat)))) + 1
        ci, cj = int(lat // CELDA), int(lon // CELDA)
        mejor: tuple[float, dict] | None = None
        for i in range(ci - alcance, ci + alcance + 1):
            for j in range(cj - alcance, cj + alcance + 1):
                for f in self.celdas.get((i, j), ()):
                    flon, flat = f["geometry"]["coordinates"][:2]
                    d = km((lat, lon), (flat, flon))
                    if d <= radio_km and (mejor is None or d < mejor[0]):
                        mejor = (d, f)
        return mejor[1] if mejor else None


def _perfil(lat: float, lon: float) -> dict | None:
    try:
        return horizonte.perfil(lat, lon)
    except requests.RequestException:
        return None


def _cielo(lat: float, lon: float) -> dict | None:
    try:
        return contaminacion(lat, lon)
    except requests.RequestException:
        return None


def feature_de_sitio(
    s: dict,
    provincias: Provincias,
    previo: dict | None = None,
    perfil: Callable[[float, float], dict | None] = _perfil,
    cielo: Callable[[float, float], dict | None] = _cielo,
) -> dict | None:
    """El sitio como feature de spots.geojson, sin previsión. None si no cae en ninguna provincia."""
    info = provincias.de(s["lat"], s["lon"])
    if not info:
        return None
    pp = (previo or {}).get("properties", {})
    props = {
        "id": id_spot(s["nombre"], s["lat"], s["lon"]),
        "nombre": s["nombre"],
        "tipo_osm": s["tipo"],
        "origen": s.get("origen") or ORIGEN,
        "provincia": info["provincia"],
        "ccaa": ccaa_de(info["provincia"], info.get("ccaa")),
        "wikidata": None,
        "fotos": 0,
        "fotografos": 0,
        "fotos_calidad": 0,
        "puntuacion": 0,
        "sitelinks": 0,
        "mejor_momento": "desconocido",
        "pct_amanecer": 0,
        "pct_atardecer": 0,
        "pct_noche": 0,
        "meses": [0] * 12,
        "meses_top": [],
        "galeria": [],
        "direccion_vista": None,
        # el perfil y el cielo se reutilizan si el sitio ya estaba: no se vuelve a pedir el terreno
        "horizonte": pp.get("horizonte") or perfil(s["lat"], s["lon"]),
        "contaminacion": pp.get("contaminacion") or cielo(s["lat"], s["lon"]),
        "prevision": False,
        "noche": bool(s["noche"]),
    }
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(s["lon"], 5), round(s["lat"], 5)]},
        "properties": props,
    }


def unir(
    spots: dict,
    sitios: list[dict],
    provincias: Provincias,
    incluir_paisaje: bool = True,
    generados: list[dict] | None = None,
    perfil: Callable[[float, float], dict | None] = _perfil,
    cielo: Callable[[float, float], dict | None] = _cielo,
) -> tuple[dict, dict[str, int]]:
    """spots.geojson con los sitios unidos, y un resumen {marcados, añadidos, descartados}.

    Desde 028e entran también los de paisaje, sin marca de noche (`incluir_paisaje=False` solo añade los nocturnos, como en 028a). Los `generados` (028b,
    `sitios_noche.json`) se suman a los de los mapas sin repetir: a menos de 300 m de uno de los mapas, gana este.
    """
    propios = [s for s in sitios if s["noche"] or incluir_paisaje]
    for g in generados or []:
        if not any(km((g["lat"], g["lon"]), (s["lat"], s["lon"])) <= RADIO_MAPAS_KM for s in propios):
            sitios = [*sitios, {**g, "noche": True}]
    previos = {f["properties"]["id"]: f for f in spots["features"] if not con_prevision(f)}
    base = [f for f in spots["features"] if con_prevision(f)]
    for f in base:
        f["properties"]["prevision"] = True
        f["properties"]["noche"] = False
    cercanos = _Cercanos(base)
    nuevos: list[dict] = []
    marcados = descartados = 0
    for s in sitios:
        if not s["noche"] and not incluir_paisaje:
            continue
        spot = cercanos.cerca(s["lat"], s["lon"], RADIO_SPOT_KM)
        if spot:
            if s["noche"] and not spot["properties"]["noche"]:
                spot["properties"]["noche"] = True
                marcados += 1
            continue
        f = feature_de_sitio(s, provincias, previos.get(id_spot(s["nombre"], s["lat"], s["lon"])), perfil, cielo)
        if f is None:
            descartados += 1
            continue
        nuevos.append(f)
    ids = {f["properties"]["id"] for f in base}
    nuevos = [f for f in nuevos if f["properties"]["id"] not in ids]
    resultado = {**spots, "features": [*base, *nuevos]}
    return resultado, {"marcados": marcados, "añadidos": len(nuevos), "descartados": descartados}
