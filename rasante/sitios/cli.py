"""python -m rasante sitios <mapas|unir>: los sitios añadidos al catálogo de Luz (spec 028).

python -m rasante sitios mapas --pbf spain.osm.pbf        # baja los cuatro mapas → rasante/recursos/sitios_mapas.csv
python -m rasante sitios unir                             # junta los sitios en public/datos/spots.geojson
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from rasante.comun.ficheros import escribir_json
from rasante.comun.territorio import Provincias

from . import mapas, osm, unir


def _mapas(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(prog="python -m rasante sitios mapas", description="Importa los mapas de fotógrafos")
    ap.add_argument("--pbf", type=Path, required=True, help="extracto PBF de OSM (el mismo de `acceso`)")
    ap.add_argument("--salida", type=Path, default=mapas.CSV)
    ap.add_argument("--mid", action="append", default=[], metavar="MAPA=MID", help="el mid de un mapa (sobrescribe)")
    ap.add_argument("--kml", action="append", default=[], metavar="MAPA=FICHERO", help="un KML local en vez de bajarlo")
    a = ap.parse_args(argv)
    mids = dict(mapas.MAPAS) | dict(x.split("=", 1) for x in a.mid)
    locales = dict(x.split("=", 1) for x in a.kml)
    sin_mid = [m for m, mid in mids.items() if not mid and m not in locales]
    if sin_mid:
        sys.exit(f"Faltan los mid de: {', '.join(sin_mid)} (constante MAPAS en rasante/sitios/mapas.py o --mid)")
    kmls = {
        m: Path(locales[m]).read_text(encoding="utf-8") if m in locales else mapas.descargar_kml(m, mids[m])
        for m in mapas.MAPAS
    }
    print(f"OSM de {a.pbf}…", flush=True)
    indice = osm.IndiceOsm.de_fichero(a.pbf)
    try:
        sitios = mapas.importar(kmls, Provincias(), indice)
    except mapas.CarpetasSinMapear as e:
        sys.exit(str(e))
    mapas.escribir_csv(sitios, a.salida)
    noche = sum(s["noche"] for s in sitios)
    print(f"{len(sitios)} sitios ({noche} con marca de noche) → {a.salida}")


def _unir(argv: list[str]) -> None:
    datos = Path("public/datos")
    ap = argparse.ArgumentParser(prog="python -m rasante sitios unir", description="Junta spots y sitios")
    ap.add_argument("--spots", type=Path, default=datos / "spots.geojson")
    ap.add_argument("--csv", type=Path, default=mapas.CSV)
    ap.add_argument("--salida", type=Path, default=None, help="por defecto, el mismo spots.geojson")
    a = ap.parse_args(argv)
    if not a.spots.exists():
        sys.exit(f"No existe {a.spots}: ejecuta antes `python -m rasante spots`")
    spots = json.loads(a.spots.read_text(encoding="utf-8"))
    resultado, resumen = unir.unir(spots, mapas.leer_csv(a.csv), Provincias())
    escribir_json(a.salida or a.spots, resultado)
    print(
        f"{len(resultado['features'])} features: {resumen['añadidos']} sitios añadidos, "
        f"{resumen['marcados']} spots con marca de noche, {resumen['descartados']} fuera de España"
    )


ORDENES = {"mapas": _mapas, "unir": _unir}


def main(argv: list[str] | None = None) -> None:
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] not in ORDENES:
        sys.exit(f"Uso: python -m rasante sitios <{'|'.join(ORDENES)}> [opciones]")
    ORDENES[argv[0]](argv[1:])
