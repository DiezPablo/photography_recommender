"""Importación de los mapas de fotógrafos (Google My Maps) → rasante/recursos/sitios_mapas.csv (spec 028a).

De cada mapa solo se guarda lo imprescindible: coordenadas, nombre limpio, tipo y si es nocturno. Ni descripciones,
fotos, enlaces, autores ni el nombre de la carpeta (decisión 0032). El CSV se congela en el repositorio: el KML de
Google puede cambiar o desaparecer, así que no se baja cada mes.
"""

from __future__ import annotations

import csv
import re
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np

from rasante.comun.red import sesion
from rasante.comun.territorio import Provincias
from rasante.spots.nombres import NOMBRE_EXCLUIR, NOMBRE_GENERICO

from .osm import IndiceOsm

COLUMNAS = ("nombre", "lat", "lon", "tipo", "noche", "mapas")
CSV = Path(__file__).resolve().parent.parent / "recursos" / "sitios_mapas.csv"
URL_KML = "https://www.google.com/maps/d/kml?mid={mid}&forcekml=1"

# Orden de preferencia para el tipo de un sitio repetido (el primero que lo trae). El `mid` de cada mapa va aquí, o
# se sobrescribe con `--mid nombre=<mid>`.
MAPAS: dict[str, str | None] = {
    "colaborativo": "1EYTkPunO3L2TzDYo4y_IM8a0JhLLK8BE",  # con la carpeta «Nocturnas»
    "rbg": "16WNj310Oijb2yYFLoegT2S52LwTO00Ts",  # RBG Escuela
    "processingraw": "168xN3ekMJqguJjuYN77_a28XX5wK5Hqt",
    "nocturna": "1m73J-l7tWv_DImh6zo0nB3zYc6E",  # mapa nocturno: todos sus puntos llevan la marca
}
MAPA_NOCTURNO = "nocturna"

# mismo sitio: a menos de esto
RADIO_MISMO_M = 300

# carpeta (sin tildes ni mayúsculas) → tipo del sitio; None = se descarta la carpeta entera
FUERA = None
NOCTURNAS = "nocturna"  # marca de noche: el tipo sale de OSM
CARPETA_TIPO: dict[str, str | None] = {
    "costa": "costa",
    "costas": "costa",
    "playa": "costa",
    "playas": "costa",
    "calas": "costa",
    "acantilados": "costa",
    "rio": "cascada",
    "rios": "cascada",
    "cascada": "cascada",
    "cascadas": "cascada",
    "rios y cascadas": "cascada",
    "cascadas y rios": "cascada",
    "embalses": "agua",
    "lagos": "agua",
    "lagunas": "agua",
    "mirador": "mirador",
    "miradores": "mirador",
    "cumbre": "cumbre",
    "cumbres": "cumbre",
    "montanas": "cumbre",
    "picos": "cumbre",
    "monumento": "monumento",
    "monumentos": "monumento",
    "ermitas": "monumento",
    "castillos": "monumento",
    "ruinas": "monumento",
    "bosque": "bosque",
    "bosques": "bosque",
    "arboles": "bosque",
    "construcciones": "monumento",
    "enclaves naturales": "otro",
    "montana": "cumbre",
    # RBG Escuela y ProcessingRAW agrupan por zona, no por tipo: sin tipo conocido
    **dict.fromkeys(["norte", "centro", "sur", "este", "oeste", "baleares", "canarias", "localizaciones"], "otro"),
    "nocturna": NOCTURNAS,
    "nocturnas": NOCTURNAS,
    "rutas": FUERA,
    "ruta": FUERA,
    "parking": FUERA,
    "parkings": FUERA,
    "aparcamientos": FUERA,
    "servicios": FUERA,
    "alojamientos": FUERA,
}

# palabra que representa el tipo en un nombre inventado («Árbol · Valverde de los Arroyos»)
PALABRA = {
    "costa": "Costa",
    "cascada": "Cascada",
    "agua": "Agua",
    "mirador": "Mirador",
    "cumbre": "Cumbre",
    "monumento": "Monumento",
    "bosque": "Bosque",
    "ermita": "Ermita",
    "castillo": "Castillo",
    "ruina": "Ruinas",
    "dolmen": "Dolmen",
    "menhir": "Menhir",
    "faro": "Faro",
    "molino": "Molino",
    "arbol": "Árbol",
    "arco": "Arco de roca",
    "abandonado": "Pueblo abandonado",
    "otro": "Lugar",
}
_CONECTORES = {"de", "del", "la", "las", "el", "los", "y", "e", "en", "a", "al", "con", "sobre", "por"}
_AGUA = re.compile(r"\b(?:r[ií]o|embalse|lago|laguna|pantano)\b", re.I)


class CarpetasSinMapear(Exception):
    """Carpetas de un KML que no están en CARPETA_TIPO: no se adivina el tipo."""

    def __init__(self, carpetas: dict[str, set[str]]):
        self.carpetas = carpetas
        detalle = "; ".join(f"{m}: {', '.join(sorted(c))}" for m, c in sorted(carpetas.items()))
        super().__init__(f"Carpetas sin mapear (añádelas a CARPETA_TIPO): {detalle}")


# carpetas de itinerarios que Google My Maps crea al trazar una ruta («Indicaciones de A a B», «Ruta a …»)
_CARPETA_RUTA = re.compile(r"^(?:indicaciones de|ruta )")


def norm(t: str) -> str:
    s = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", s).strip()


def leer_kml(texto: str) -> list[dict]:
    """Los `Placemark` con un solo `Point`: {nombre, lat, lon, carpeta}. Rutas y polígonos no entran."""
    raiz = ET.fromstring(texto.encode("utf-8") if isinstance(texto, str) else texto)

    def local(e: ET.Element) -> str:
        return e.tag.rsplit("}", 1)[-1]

    def hijo(e: ET.Element, nombre: str) -> ET.Element | None:
        return next((c for c in e if local(c) == nombre), None)

    salida: list[dict] = []

    def recorrer(e: ET.Element, carpeta: str) -> None:
        for c in e:
            tipo = local(c)
            if tipo in ("Folder", "Document"):
                n = hijo(c, "name")
                recorrer(c, (n.text or "").strip() if n is not None and tipo == "Folder" else carpeta)
            elif tipo == "Placemark":
                geoms = [g for g in c.iter() if local(g) in ("Point", "LineString", "Polygon", "LinearRing")]
                if len(geoms) != 1 or local(geoms[0]) != "Point":
                    continue
                coords = hijo(geoms[0], "coordinates")
                n = hijo(c, "name")
                if coords is None or not (coords.text or "").strip() or n is None or not (n.text or "").strip():
                    continue
                try:
                    lon, lat = (float(v) for v in coords.text.strip().split(",")[:2])
                except ValueError:
                    continue
                salida.append({"nombre": n.text.strip(), "lat": lat, "lon": lon, "carpeta": carpeta})

    recorrer(raiz, "")
    return salida


def limpiar_nombre(nombre: str, provincias: list[str]) -> str:
    """Sin «MP », sin el prefijo de provincia («Guadalajara - ») y sin la autoría («(por …)»)."""
    t = re.sub(r"\s*\((?:por|by)\s[^)]*\)?", " ", nombre, flags=re.I)
    nombres = sorted({x for p in provincias for x in (p, *p.split("/"))}, key=len, reverse=True)
    prefijo = re.compile(rf"^(?:{'|'.join(map(re.escape, nombres))})\s*[-–:]\s*", re.I) if nombres else None
    for _ in range(2):
        t = re.sub(r"^MP\s+", "", t.strip())
        if prefijo:
            t = prefijo.sub("", t)
    return re.sub(r"\s{2,}", " ", t).strip(" -–,.")


def es_descriptivo(nombre: str) -> bool:
    """Solo describe: nombre genérico o sin ningún nombre propio después de la primera palabra."""
    if NOMBRE_GENERICO.match(nombre):
        return True
    palabras = nombre.split()
    resto = [p for p in palabras[1:] if p.lower() not in _CONECTORES]
    return len(palabras) > 1 and not any(p[:1].isupper() or p[:1].isdigit() for p in resto)


def nombre_inventado(tipo: str, lat: float, lon: float, osm: IndiceOsm) -> str:
    """El elemento con nombre de OSM más cercano (≤ 300 m) o «Tipo · Localidad»."""
    el = osm.con_nombre_cerca(lat, lon, RADIO_MISMO_M)
    if el:
        return el["nombre"]
    palabra = PALABRA.get(tipo, "Lugar")
    loc = osm.localidad(lat, lon)
    return f"{palabra} · {loc}" if loc else palabra


def _tipo_de_carpeta(carpeta: str, nombre: str) -> str | None:
    t = CARPETA_TIPO[norm(carpeta)]
    if t == "cascada" and _AGUA.search(nombre):
        return "agua"
    return t


def puntos_de_mapa(mapa: str, kml: str, provincias: Provincias, osm: IndiceOsm) -> tuple[list[dict], set[str]]:
    """Puntos útiles de un mapa y las carpetas que faltan en CARPETA_TIPO."""
    nombres_prov = [p["provincia"] for p in provincias.props if p.get("provincia")]
    faltan: set[str] = set()
    puntos: list[dict] = []
    for pm in leer_kml(kml):
        clave = norm(pm["carpeta"])
        if _CARPETA_RUTA.match(clave) or (clave in CARPETA_TIPO and CARPETA_TIPO[clave] is FUERA):
            continue
        nocturno = mapa == MAPA_NOCTURNO or CARPETA_TIPO.get(clave) == NOCTURNAS
        if clave not in CARPETA_TIPO and mapa != MAPA_NOCTURNO:
            faltan.add(pm["carpeta"] or "(sin carpeta)")
            continue
        nombre = limpiar_nombre(pm["nombre"], nombres_prov)
        if len(nombre) < 2 or NOMBRE_EXCLUIR.search(nombre):
            continue
        lat, lon = pm["lat"], pm["lon"]
        if not provincias.de(lat, lon):
            continue
        if nocturno:
            el = osm.elemento(lat, lon, RADIO_MISMO_M)
            tipo = el["clase"] if el else "otro"
        else:
            tipo = _tipo_de_carpeta(pm["carpeta"], nombre)
        puntos.append(
            {
                "nombre": nombre,
                "descriptivo": es_descriptivo(nombre),
                "lat": lat,
                "lon": lon,
                "tipo": tipo,
                "noche": nocturno,
                "mapa": mapa,
            }
        )
    return puntos, faltan


def _distancias_m(lat: float, lon: float, lats: np.ndarray, lons: np.ndarray) -> np.ndarray:
    p1, p2 = np.radians(lat), np.radians(lats)
    a = np.sin((p2 - p1) / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(np.radians(lons - lon) / 2) ** 2
    return 12742000.0 * np.arcsin(np.sqrt(a))


def fusionar(puntos: list[dict], osm: IndiceOsm) -> list[dict]:
    """Los puntos a menos de 300 m son el mismo sitio. Queda el nombre no descriptivo más corto, el tipo del primer
    mapa (por el orden de MAPAS) y la marca de noche si cualquiera la tenía."""
    orden = {m: i for i, m in enumerate(MAPAS)}
    puntos = sorted(puntos, key=lambda p: orden.get(p["mapa"], len(orden)))
    lats = np.array([p["lat"] for p in puntos])
    lons = np.array([p["lon"] for p in puntos])
    grupo = list(range(len(puntos)))

    def raiz(i: int) -> int:
        while grupo[i] != i:
            grupo[i] = grupo[grupo[i]]
            i = grupo[i]
        return i

    for i, p in enumerate(puntos):
        for j in np.nonzero(_distancias_m(p["lat"], p["lon"], lats[i + 1 :], lons[i + 1 :]) <= RADIO_MISMO_M)[0]:
            a, b = raiz(i), raiz(i + 1 + int(j))
            if a != b:
                grupo[max(a, b)] = min(a, b)
    miembros: dict[int, list[dict]] = {}
    for i, p in enumerate(puntos):
        miembros.setdefault(raiz(i), []).append(p)

    sitios = []
    for ms in miembros.values():
        primero = ms[0]
        propios = [m for m in ms if not m["descriptivo"]]
        nombre = (
            min(propios, key=lambda m: len(m["nombre"]))["nombre"]
            if propios
            else nombre_inventado(primero["tipo"], primero["lat"], primero["lon"], osm)
        )
        sitios.append(
            {
                "nombre": nombre,
                "lat": round(primero["lat"], 5),
                "lon": round(primero["lon"], 5),
                "tipo": primero["tipo"],
                "noche": any(m["noche"] for m in ms),
                "mapas": [m for m in MAPAS if any(x["mapa"] == m for x in ms)],
            }
        )
    return sorted(sitios, key=lambda s: (s["nombre"].lower(), s["lat"], s["lon"]))


def importar(kmls: dict[str, str], provincias: Provincias, osm: IndiceOsm) -> list[dict]:
    puntos: list[dict] = []
    sin_mapear: dict[str, set[str]] = {}
    for mapa, kml in kmls.items():
        ps, faltan = puntos_de_mapa(mapa, kml, provincias, osm)
        puntos += ps
        if faltan:
            sin_mapear[mapa] = faltan
    if sin_mapear:
        raise CarpetasSinMapear(sin_mapear)
    return fusionar(puntos, osm)


def escribir_csv(sitios: list[dict], ruta: Path = CSV) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with ruta.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(COLUMNAS)
        for s in sitios:
            w.writerow(
                [s["nombre"], f"{s['lat']:.5f}", f"{s['lon']:.5f}", s["tipo"], int(s["noche"]), "|".join(s["mapas"])]
            )


def leer_csv(ruta: Path = CSV) -> list[dict]:
    if not ruta.exists():
        return []
    with ruta.open(encoding="utf-8", newline="") as f:
        return [
            {
                "nombre": r["nombre"],
                "lat": float(r["lat"]),
                "lon": float(r["lon"]),
                "tipo": r["tipo"],
                "noche": r["noche"] == "1",
                "mapas": r["mapas"].split("|") if r["mapas"] else [],
            }
            for r in csv.DictReader(f)
        ]


def descargar_kml(mapa: str, mid: str) -> str:
    r = sesion().get(URL_KML.format(mid=mid), timeout=60)
    r.raise_for_status()
    return r.text
