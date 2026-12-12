"""python -m rasante sitios <mapas|unir>: los sitios añadidos al catálogo de Luz (spec 028).

python -m rasante sitios mapas --pbf spain.osm.pbf        # baja los cuatro mapas → rasante/recursos/sitios_mapas.csv
python -m rasante sitios noche --pbf spain.osm.pbf        # generador para nocturna → sitios_noche.json (Actions)
python -m rasante sitios unir                             # junta los sitios en public/datos/spots.geojson
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from rasante.comun.ficheros import escribir_json
from rasante.comun.territorio import Provincias

from . import mapas, noche, osm, unir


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
    ap.add_argument("--noche", type=Path, default=None, help="sitios_noche.json del generador (si existe)")
    ap.add_argument("--salida", type=Path, default=None, help="por defecto, el mismo spots.geojson")
    a = ap.parse_args(argv)
    if not a.spots.exists():
        sys.exit(f"No existe {a.spots}: ejecuta antes `python -m rasante spots`")
    spots = json.loads(a.spots.read_text(encoding="utf-8"))
    generados = []
    if a.noche and a.noche.exists():
        generados = json.loads(a.noche.read_text(encoding="utf-8")).get("sitios", [])
    resultado, resumen = unir.unir(spots, mapas.leer_csv(a.csv), Provincias(), generados=generados)
    escribir_json(a.salida or a.spots, resultado)
    print(
        f"{len(resultado['features'])} features: {resumen['añadidos']} sitios añadidos, "
        f"{resumen['marcados']} spots con marca de noche, {resumen['descartados']} fuera de España"
    )


def _noche(argv: list[str]) -> None:
    from rasante.acceso.calculo import Indice
    from rasante.acceso.osm import leer_aparcamientos
    from rasante.cielo.contaminacion import contaminacion
    from rasante.eventos import starlight
    from rasante.terreno import horizonte

    datos = Path("public/datos")
    ap = argparse.ArgumentParser(prog="python -m rasante sitios noche", description="Generador de sitios nocturnos")
    ap.add_argument("--pbf", type=Path, required=True, help="extracto PBF de OSM (el mismo de `acceso`)")
    ap.add_argument("--spots", type=Path, default=datos / "spots.geojson", help="para no repetir los spots")
    ap.add_argument("--csv", type=Path, default=mapas.CSV)
    ap.add_argument("--salida", type=Path, default=Path("salida"), help="carpeta de sitios_noche.json e INCOMPLETO")
    ap.add_argument("--total", type=int, default=noche.TOTAL)
    ap.add_argument("--por-provincia", type=int, default=noche.POR_PROVINCIA)
    ap.add_argument("--minutos", type=float, default=150, help="corta las peticiones a Commons pasado este tiempo")
    a = ap.parse_args(argv)

    provincias = Provincias()
    print("[1/4] Candidatos de OSM y Wikidata…", flush=True)
    indice = osm.IndiceOsm.de_fichero(a.pbf)
    zonas = starlight.cargar()
    elementos = indice.todos_los_elementos
    cands = noche.de_osm(elementos) + noche.puntos_starlight(elementos, zonas, provincias)
    cands = [
        {
            **e,
            "nombre": e.get("nombre") or mapas.nombre_inventado(e["clase"], e["lat"], e["lon"], indice),
            "origen": "osm",
        }
        for e in cands
    ]
    propios = [(c["lat"], c["lon"]) for c in cands]
    for w in noche.candidatos_wikidata():
        # el elemento de OSM gana al de Wikidata a menos de 300 m
        if not noche.cerca_de(w["lat"], w["lon"], propios, mapas.RADIO_MISMO_M / 1000):
            cands.append(w)
    print(f"      {len(cands)} candidatos", flush=True)

    print("[2/4] Filtros y fotos nocturnas de Commons…", flush=True)
    spots = json.loads(a.spots.read_text(encoding="utf-8")) if a.spots.exists() else {"features": []}
    pos_spots = [
        (f["geometry"]["coordinates"][1], f["geometry"]["coordinates"][0])
        for f in spots["features"]
        if unir.con_prevision(f)
    ]
    r = noche.generar(
        cands,
        provincias=provincias,
        zonas_starlight=zonas,
        cielo=lambda la, lo: _seguro(contaminacion, la, lo),
        perfil=lambda la, lo: _seguro(horizonte.perfil, la, lo),
        parkings=Indice(leer_aparcamientos(a.pbf)),
        fotos_noche=noche.contar_fotos_noche,
        mapas=mapas.leer_csv(a.csv),
        spots=pos_spots,
        total=a.total,
        por_provincia=a.por_provincia,
        limite_s=a.minutos * 60,
    )

    # con la popularidad nocturna a medias no se publica (spec 018): el workflow mira este fichero
    incompleto = a.salida / "INCOMPLETO"
    incompleto.unlink(missing_ok=True)
    a.salida.mkdir(parents=True, exist_ok=True)
    if r.contados < noche.MIN_CONTADOS:
        incompleto.write_text(f"{r.contados:.3f}\n")
        print(f"Fotos nocturnas contadas en el {r.contados:.0%} (< {noche.MIN_CONTADOS:.0%}): no se publica aún.")
        return
    print("[3/4] Escribiendo…", flush=True)
    escribir_json(a.salida / "sitios_noche.json", noche.a_json(r))
    print(f"[4/4] {len(r.sitios)} sitios → {a.salida / 'sitios_noche.json'}")


def _seguro(f, lat: float, lon: float):
    import requests

    try:
        return f(lat, lon)
    except requests.RequestException:
        return None


ORDENES = {"mapas": _mapas, "noche": _noche, "unir": _unir}


def main(argv: list[str] | None = None) -> None:
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] not in ORDENES:
        sys.exit(f"Uso: python -m rasante sitios <{'|'.join(ORDENES)}> [opciones]")
    ORDENES[argv[0]](argv[1:])
