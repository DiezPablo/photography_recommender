"""Elementos de OpenStreetMap que sirven para dar tipo y nombre a un sitio (extracto PBF, sin Overpass).

La clasificación (`clasificar`) es la misma que usará el generador de sitios nocturnos (spec 028b).
"""

from __future__ import annotations

import re
import time
from pathlib import Path

from rasante.acceso.calculo import Indice

# clases de OSM; las nocturnas son un primer plano para la noche
CLASES_NOCTURNAS = ("ermita", "castillo", "ruina", "dolmen", "menhir", "faro", "molino", "arbol", "arco", "abandonado")
CLASES = (*CLASES_NOCTURNAS, "mirador", "cumbre")
LUGARES = ("city", "town", "village", "hamlet")
CLAVES = (
    "historic",
    "building",
    "man_made",
    "natural",
    "tourism",
    "place",
    "amenity",
    "megalith_type",
    "abandoned:place",
)
_CULTO = re.compile(r"\b(?:ermita|capilla|santuario|humilladero)\b", re.I)


def clasificar(tg: dict) -> str | None:
    """Clase de un elemento de OSM por sus etiquetas, o None si no interesa.

    Fuera lo privado y las cuevas y minas (refugio de murciélagos). Los árboles, miradores y cumbres solo con
    nombre (o árbol monumental): sin él habría millones.
    """
    if tg.get("access") in ("private", "no"):
        return None
    if tg.get("natural") in ("cave_entrance", "cave") or tg.get("historic") in ("mine", "mine_shaft", "adit"):
        return None
    nombre = bool(tg.get("name"))
    megalito = tg.get("megalith_type")
    if megalito in ("dolmen", "passage_grave", "cist"):
        return "dolmen"
    if megalito == "menhir" or tg.get("historic") == "menhir":
        return "menhir"
    if tg.get("historic") == "archaeological_site" and tg.get("site_type") == "megalith":
        return "dolmen"
    if tg.get("man_made") == "lighthouse":
        return "faro"
    if tg.get("man_made") in ("windmill", "watermill") or tg.get("building") == "mill":
        return "molino"
    if tg.get("natural") == "arch":
        return "arco"
    if tg.get("natural") == "tree":
        return "arbol" if nombre or tg.get("denotation") == "natural_monument" else None
    if tg.get("abandoned:place") or tg.get("abandoned") == "village":
        return "abandonado"
    if tg.get("historic") in ("castle", "fort", "tower", "city_gate") or tg.get("castle_type"):
        return "castillo"
    if tg.get("historic") in ("ruins", "archaeological_site"):
        return "ruina"
    if (
        tg.get("building") in ("chapel", "hermitage")
        or tg.get("historic") in ("wayside_chapel", "wayside_shrine")
        or (tg.get("amenity") == "place_of_worship" and _CULTO.search(tg.get("name", "")))
    ):
        return "ermita"
    if tg.get("tourism") == "viewpoint":
        return "mirador" if nombre else None
    if tg.get("natural") == "peak":
        return "cumbre" if nombre else None
    return None


def leer_elementos(fichero: Path) -> dict[str, list[dict]]:
    """{"elementos": [...], "localidades": [...]} con nombre (puede faltar en los elementos), lat, lon y clase."""
    import osmium

    t0 = time.time()
    elementos: list[dict] = []
    localidades: list[dict] = []
    proc = (
        osmium.FileProcessor(str(fichero), osmium.osm.NODE | osmium.osm.WAY)
        .with_locations()
        .with_filter(osmium.filter.KeyFilter(*CLAVES))
    )
    for o in proc:
        tg = dict(o.tags)
        clase = clasificar(tg)
        lugar = o.is_node() and tg.get("place") in LUGARES and tg.get("name")
        if not clase and not lugar:
            continue
        if o.is_node():
            lat, lon = o.location.lat, o.location.lon
        else:
            locs = [n.location for n in o.nodes if n.location.valid()]
            if not locs:
                continue
            lat = sum(x.lat for x in locs) / len(locs)
            lon = sum(x.lon for x in locs) / len(locs)
        punto = {"nombre": tg.get("name"), "lat": round(lat, 5), "lon": round(lon, 5), "clase": clase}
        (elementos if clase else localidades).append(punto)
    print(f"      {len(elementos)} elementos y {len(localidades)} localidades ({time.time() - t0:.0f} s)", flush=True)
    return {"elementos": elementos, "localidades": localidades}


class IndiceOsm:
    """Consultas de cercanía sobre los elementos leídos de OSM."""

    def __init__(self, elementos: list[dict], localidades: list[dict]):
        self.todos_los_elementos = elementos
        self.todos = Indice(elementos)
        self.con_nombre = Indice([e for e in elementos if e.get("nombre")])
        self.localidades = Indice(localidades)

    @classmethod
    def de_fichero(cls, fichero: Path) -> IndiceOsm:
        d = leer_elementos(fichero)
        return cls(d["elementos"], d["localidades"])

    def elemento(self, lat: float, lon: float, radio_m: float = 300) -> dict | None:
        """El elemento clasificado más cercano a ≤ radio_m (con o sin nombre)."""
        r = self.todos.mas_cercano(lat, lon, radio_m / 1000)
        return r[1] if r else None

    def con_nombre_cerca(self, lat: float, lon: float, radio_m: float = 300) -> dict | None:
        r = self.con_nombre.mas_cercano(lat, lon, radio_m / 1000)
        return r[1] if r else None

    def localidad(self, lat: float, lon: float) -> str | None:
        """La localidad (ciudad, pueblo, aldea) más cercana, sin límite razonable más allá de 25 km."""
        r = self.localidades.mas_cercano(lat, lon, 25)
        return r[1]["nombre"] if r else None
