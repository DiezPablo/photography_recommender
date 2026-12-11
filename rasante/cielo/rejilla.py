"""Rejilla de clases de Bortle de España (spec 029a) → cielo_rejilla.json.

Muestrea el atlas de D. Lorenz (el mismo de `contaminacion.py`) en una rejilla regular de lat/lon y guarda
solo la clase de Bortle aproximado (1-9); 0 = sin dato (mar o fuera del dominio del atlas). Ni zona ni brillo SQM:
mientras el autor no dé permiso, la rejilla no se publica (pregunta 1 de la spec).

  python -m rasante cielo-rejilla --salida salida/cielo_rejilla.json
"""

from __future__ import annotations

import argparse
import math
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

from rasante.cielo import contaminacion as c
from rasante.comun.ficheros import escribir_json

PASO = 1 / 60  # grados (~2 km); constante
FUENTE = "Atlas mundial del brillo artificial del cielo, D. Lorenz (2025, datos VIIRS)"
ATRIBUCION = (
    "Contaminación lumínica: David J. Lorenz, djlorenz.github.io/astronomy/lp (derivado: clases de Bortle a ~2 km)"
)
# cajas: nombre → (lat_max, lat_min, lon_min, lon_max)
CAJAS = {
    "peninsula": (44.0, 35.5, -9.5, 4.5),
    "canarias": (29.5, 27.5, -18.5, -13.0),
}
RADIO_PX = 1  # voto por moda en 3×3 píxeles, como `contaminacion`

_color_a_bortle: dict[tuple, int] = {}


def bortle_de_color(rgb) -> int:
    rgb = tuple(rgb)
    if rgb not in _color_a_bortle:
        _color_a_bortle[rgb] = c.PALETA[c._color_mas_cercano(rgb)][2]
    return _color_a_bortle[rgb]


def bortle_celda(lat: float, lon: float, tesela: Callable | None = None) -> int:
    """Bortle (1-9) de un punto por moda de los píxeles vecinos (gana el del centro en empates); 0 sin dato."""
    tesela = tesela or c._tesela
    x, y, px, py = c._pixel(lat, lon)
    img = tesela(x, y)
    if img is None:
        return 0
    votos: dict[int, int] = {}
    for dx in range(-RADIO_PX, RADIO_PX + 1):
        for dy in range(-RADIO_PX, RADIO_PX + 1):
            cx, cy = min(c.TAM - 1, max(0, px + dx)), min(c.TAM - 1, max(0, py + dy))
            b = bortle_de_color(img.getpixel((cx, cy)))
            votos[b] = votos.get(b, 0) + 1
    centro = bortle_de_color(img.getpixel((px, py)))
    return max(votos, key=lambda b: (votos[b], b == centro))


def rle_codificar(valores: list[int]) -> list[int]:
    """[v, n, v, n …]: pares valor-repeticiones."""
    salida: list[int] = []
    for v in valores:
        if salida and salida[-2] == v:
            salida[-1] += 1
        else:
            salida += [v, 1]
    return salida


def rle_decodificar(pares: list[int]) -> list[int]:
    salida: list[int] = []
    for i in range(0, len(pares), 2):
        salida += [pares[i]] * pares[i + 1]
    return salida


def caja(lat_max: float, lat_min: float, lon_min: float, lon_max: float, paso: float = PASO, tesela=None) -> dict:
    filas = math.ceil(round((lat_max - lat_min) / paso, 6))
    columnas = math.ceil(round((lon_max - lon_min) / paso, 6))
    out = []
    for i in range(filas):
        lat = lat_max - (i + 0.5) * paso  # centro de la celda
        out.append(rle_codificar([bortle_celda(lat, lon_min + (j + 0.5) * paso, tesela) for j in range(columnas)]))
    return {"lat_max": lat_max, "lon_min": lon_min, "filas": filas, "columnas": columnas, "datos": out}


def construir(cajas: dict | None = None, paso: float = PASO, tesela=None) -> dict:
    return {
        "generado": datetime.now(UTC).isoformat(timespec="seconds"),
        "fuente": FUENTE,
        "atribucion": ATRIBUCION,
        "paso": paso,
        "valor": "clase de Bortle aproximado 1-9; 0 = sin dato",
        "cajas": {n: caja(*v, paso=paso, tesela=tesela) for n, v in (cajas or CAJAS).items()},
    }


def valor(doc: dict, nombre: str, lat: float, lon: float) -> int:
    """Bortle de la celda que contiene el punto (0 si cae fuera de la caja)."""
    cj = doc["cajas"][nombre]
    paso = doc["paso"]
    i, j = int((cj["lat_max"] - lat) / paso), int((lon - cj["lon_min"]) / paso)
    if not (0 <= i < cj["filas"] and 0 <= j < cj["columnas"]):
        return 0
    return rle_decodificar(cj["datos"][i])[j]


def concordancia(doc: dict, spots: dict) -> dict:
    """Spots con el mismo Bortle que su `contaminacion.bortle`, a ±1 y el resto."""
    igual = uno = otro = 0
    for f in spots.get("features", []):
        b = ((f.get("properties") or {}).get("contaminacion") or {}).get("bortle")
        if not b:
            continue
        lon, lat = f["geometry"]["coordinates"][:2]
        v = 0
        for nombre in doc["cajas"]:
            v = valor(doc, nombre, lat, lon)
            if v:
                break
        if not v:
            continue
        d = abs(v - b)
        igual, uno, otro = igual + (d == 0), uno + (d == 1), otro + (d > 1)
    n = igual + uno + otro
    return {
        "spots": n,
        "iguales": igual,
        "a_uno": uno,
        "otros": otro,
        "pct_iguales": round(100 * igual / n, 1) if n else 0,
    }


def main(argv: list[str] | None = None) -> None:
    import json

    ap = argparse.ArgumentParser(prog="python -m rasante cielo-rejilla", description=__doc__.split("\n")[0])
    ap.add_argument("--salida", type=Path, default=Path("salida/cielo_rejilla.json"))
    ap.add_argument("--spots", type=Path, default=Path("public/datos/spots.geojson"))
    ap.add_argument("--resumen", type=Path, help="fichero donde escribir el resumen (GITHUB_STEP_SUMMARY)")
    a = ap.parse_args(argv)
    doc = construir()
    escribir_json(a.salida, doc)
    print(f"Rejilla: {a.salida} ({a.salida.stat().st_size / 1024:.0f} KB)")
    if a.spots.exists():
        r = concordancia(doc, json.loads(a.spots.read_text()))
        texto = (
            f"Concordancia con spots.geojson: {r['spots']} spots, {r['pct_iguales']} % con el mismo Bortle, "
            f"{r['a_uno']} a ±1, {r['otros']} más lejos"
        )
        print(texto)
        if a.resumen:
            with a.resumen.open("a") as f:
                f.write(f"### Rejilla de Bortle\n\n{texto}\n")
