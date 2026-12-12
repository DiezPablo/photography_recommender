"""Generador de sitios para nocturna (spec 028b, decisión 0032).

Candidatos con primer plano para la noche (OSM del extracto PBF + Wikidata), filtrados de lo barato a lo caro
(cielo, sur despejado, aparcamiento; Commons solo para los que pasan), ordenados por fotos nocturnas y zona Starlight
y repartidos con un tope por provincia y otro total. Sin meteo.
"""

from __future__ import annotations

import math
import re
import time
from collections.abc import Callable
from dataclasses import dataclass, field

import requests

from rasante.acceso.calculo import RADIO_KM, Indice, km
from rasante.comun.territorio import Provincias
from rasante.notas.idoneidad import relieve_sur

BORTLE_MAX = 4
SUR_MAX = 10.0  # grados: el núcleo de la Vía Láctea culmina a unos 20°
POR_PROVINCIA = 6
TOTAL = 300
RADIO_FOTOS_M = 500
MIN_CONTADOS = 0.98  # como en el descubrimiento (spec 018)
RADIO_MAPAS_M = 300
RADIO_SPOT_KM = 1.0
HORA_NOCHE = (22, 5)  # de las 22:00 a las 05:00

_RE_ESTRELLAS = re.compile(r"astron[oó]mic|de (?:las )?estrellas|celeste", re.I)
_RE_NOCHE = re.compile(r"night|milky way|star trail|noche|nocturn|astrophotograph", re.I)

# Wikidata (QID → clase de OSM): solo lo que tiene sentido de primer plano nocturno
TIPOS_WD = {
    "Q23413": "castillo",
    "Q39715": "faro",
    "Q101659": "dolmen",
    "Q193475": "menhir",
    "Q38720": "molino",
}


@dataclass
class Candidato:
    nombre: str
    lat: float
    lon: float
    tipo: str
    origen: str  # osm | wikidata
    provincia: str | None = None
    ccaa: str | None = None
    starlight: bool = False
    bortle: int | None = None
    sur: float | None = None
    fotos_noche: int | None = None
    extra: dict = field(default_factory=dict)

    @property
    def puntos(self) -> float:
        return math.log1p(self.fotos_noche or 0) + (1.0 if self.starlight else 0.0)


def es_foto_nocturna(categorias: list[str], datetaken) -> bool:
    """Categoría de noche, o la hora EXIF entre las 22:00 y las 05:00."""
    if _RE_NOCHE.search(" | ".join(categorias or [])):
        return True
    try:
        if datetaken is None or datetaken != datetaken:  # None o NaT
            return False
        h = datetaken.hour
    except AttributeError:
        return False
    return h >= HORA_NOCHE[0] or h < HORA_NOCHE[1]


def de_osm(elementos: list[dict]) -> list[dict]:
    """Elementos de `osm.leer_elementos` que valen de primer plano nocturno, con nombre o sin él (se le pone uno)."""
    from .osm import CLASES_NOCTURNAS

    salida = []
    for e in elementos:
        clase = e.get("clase")
        if clase in CLASES_NOCTURNAS or (clase == "mirador" and _RE_ESTRELLAS.search(e.get("nombre") or "")):
            salida.append(e)
    return salida


def en_starlight(zonas: list[dict], lat: float, lon: float, provincia: str | None) -> bool:
    for z in zonas:
        if z.get("lat") is not None:
            if km((lat, lon), (z["lat"], z["lon"])) <= z["radio_km"]:
                return True
        elif z.get("provincia") and z["provincia"] == provincia:
            return True
    return False


def puntos_starlight(elementos: list[dict], zonas: list[dict], provincias: Provincias) -> list[dict]:
    """Miradores y cumbres con nombre dentro de una zona Starlight (se suman a los candidatos)."""
    salida = []
    for e in elementos:
        if e.get("clase") in ("mirador", "cumbre") and e.get("nombre"):
            info = provincias.de(e["lat"], e["lon"])
            if info and en_starlight(zonas, e["lat"], e["lon"], info["provincia"]):
                salida.append(e)
    return salida


def cerca_de(lat: float, lon: float, puntos: list[tuple[float, float]], radio_km: float) -> bool:
    return any(km((lat, lon), p) <= radio_km for p in puntos)


@dataclass
class Resultado:
    sitios: list[Candidato]
    resumen: dict[str, int]
    contados: float  # fracción de los que pasan los filtros con las fotos nocturnas contadas


def generar(
    candidatos: list[dict],
    *,
    provincias: Provincias,
    zonas_starlight: list[dict],
    cielo: Callable[[float, float], dict | None],
    perfil: Callable[[float, float], dict | None],
    parkings: Indice,
    fotos_noche: Callable[[float, float], int],
    mapas: list[dict],
    spots: list[tuple[float, float]],
    total: int = TOTAL,
    por_provincia: int = POR_PROVINCIA,
    limite_s: float | None = None,
    log: Callable[[str], None] = print,
) -> Resultado:
    """Aplica los filtros y el cupo. `candidatos`: {nombre, lat, lon, clase|tipo, origen}.

    `fotos_noche` lanza RuntimeError o RequestException si Commons no responde: ese candidato queda sin contar.
    """
    t0 = time.time()
    resumen = {"candidatos": len(candidatos)}
    p_mapas = [(s["lat"], s["lon"]) for s in mapas]
    vistos: set[tuple[float, float]] = set()
    pasan: list[Candidato] = []
    for c in candidatos:
        lat, lon = c["lat"], c["lon"]
        if (round(lat, 4), round(lon, 4)) in vistos:
            continue
        vistos.add((round(lat, 4), round(lon, 4)))
        info = provincias.de(lat, lon)
        if not info:
            resumen["fuera_de_espana"] = resumen.get("fuera_de_espana", 0) + 1
            continue
        if cerca_de(lat, lon, p_mapas, RADIO_MAPAS_M / 1000) or cerca_de(lat, lon, spots, RADIO_SPOT_KM):
            resumen["repetidos"] = resumen.get("repetidos", 0) + 1
            continue
        lp = cielo(lat, lon)
        if not lp or lp["bortle"] > BORTLE_MAX:
            resumen["bortle"] = resumen.get("bortle", 0) + 1
            continue
        sur = relieve_sur(perfil(lat, lon))
        if sur is None or sur > SUR_MAX:
            resumen["sur"] = resumen.get("sur", 0) + 1
            continue
        if not parkings.mas_cercano(lat, lon, RADIO_KM):
            resumen["sin_aparcamiento"] = resumen.get("sin_aparcamiento", 0) + 1
            continue
        pasan.append(
            Candidato(
                nombre=c["nombre"],
                lat=lat,
                lon=lon,
                tipo=c.get("clase") or c["tipo"],
                origen=c["origen"],
                provincia=info["provincia"],
                ccaa=info.get("ccaa"),
                starlight=en_starlight(zonas_starlight, lat, lon, info["provincia"]),
                bortle=lp["bortle"],
                sur=sur,
            )
        )
    resumen["pasan_filtros"] = len(pasan)
    log(f"      {len(pasan)} candidatos pasan los filtros de {len(candidatos)}")

    contados = 0
    for k, c in enumerate(pasan, 1):
        if limite_s is not None and time.time() - t0 > limite_s:
            log(f"      Tiempo agotado con {contados} de {len(pasan)} contados")
            break
        try:
            c.fotos_noche = fotos_noche(c.lat, c.lon)
            contados += 1
        except (RuntimeError, requests.RequestException):
            c.fotos_noche = None
        if k % 200 == 0:
            log(f"      fotos nocturnas {k}/{len(pasan)}")
    fraccion = contados / len(pasan) if pasan else 1.0

    elegidos: list[Candidato] = []
    por_prov: dict[str, int] = {}
    for c in sorted(pasan, key=lambda c: (-c.puntos, c.nombre.lower(), c.lat, c.lon)):
        if len(elegidos) >= total:
            break
        if por_prov.get(c.provincia, 0) >= por_provincia:
            continue
        por_prov[c.provincia] = por_prov.get(c.provincia, 0) + 1
        elegidos.append(c)
    todas = {p["provincia"] for p in provincias.props}
    sin = sorted(todas - set(por_prov))
    menos = sorted(p for p, n in por_prov.items() if n < por_provincia)
    log(f"      {len(elegidos)} sitios en {len(por_prov)} provincias; sin ninguno: {', '.join(sin) or 'ninguna'}")
    log(f"      con menos de {por_provincia}: {', '.join(f'{p} ({por_prov[p]})' for p in menos) or 'ninguna'}")
    resumen["elegidos"] = len(elegidos)
    return Resultado(elegidos, resumen, fraccion)


def a_json(r: Resultado) -> dict:
    """Contenido de sitios_noche.json: lo que `sitios unir` espera de un sitio."""
    return {
        "sitios": [
            {
                "nombre": c.nombre,
                "lat": round(c.lat, 5),
                "lon": round(c.lon, 5),
                "tipo": c.tipo,
                "noche": True,
                "origen": c.origen,
                "provincia": c.provincia,
                "bortle": c.bortle,
                "sur": c.sur,
                "fotos_noche": c.fotos_noche,
                "starlight": c.starlight,
            }
            for c in r.sitios
        ]
    }


# --- red (Actions): candidatos de Wikidata y recuento de Commons ---------------------------------------------


def candidatos_wikidata() -> list[dict]:
    from rasante.spots.candidatos import _sparql

    salida = []
    for qid, tipo in TIPOS_WD.items():
        consulta = f"""SELECT ?item ?lab ?coord WHERE {{
  ?item wdt:P31 wd:{qid}; wdt:P17 wd:Q29; wdt:P625 ?coord .
  OPTIONAL {{ ?item rdfs:label ?lab FILTER(LANG(?lab) = "es") }}
}}"""
        for b in _sparql(consulta):
            m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", b["coord"]["value"])
            nombre = b.get("lab", {}).get("value")
            if m and nombre:
                salida.append(
                    {
                        "nombre": nombre,
                        "lat": float(m.group(2)),
                        "lon": float(m.group(1)),
                        "clase": tipo,
                        "origen": "wikidata",
                    }
                )
    return salida


def contar_fotos_noche(lat: float, lon: float) -> int:
    """Fotos nocturnas de Commons a ≤ 500 m (las 50 más cercanas, como la galería)."""
    from rasante.spots.commons import detalles_commons, fotos_cerca

    cerca = fotos_cerca(lat, lon, RADIO_FOTOS_M)
    ids = [g["pageid"] for g in sorted(cerca, key=lambda g: g.get("dist", 0))[:50]]
    if not ids:
        return 0
    return sum(es_foto_nocturna(f["categorias"], f["datetaken"]) for f in detalles_commons(ids))
