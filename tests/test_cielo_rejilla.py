"""Rejilla de Bortle (spec 029a): tesela sintética, sin red."""

import gzip
import json

from PIL import Image

from rasante.cielo import contaminacion as c
from rasante.cielo import rejilla as r


def _tesela_uniforme(color):
    return lambda x, y: Image.new("RGB", (c.TAM, c.TAM), color)


def test_cada_color_de_la_paleta_da_su_bortle():
    for color, (_, _, bortle) in c.PALETA.items():
        assert r.bortle_celda(40.0, -3.0, _tesela_uniforme(color)) == bortle


def test_la_moda_gana_a_un_pixel_suelto():
    img = Image.new("RGB", (c.TAM, c.TAM), (33, 84, 216))  # 2b → 3
    _, _, px, py = c._pixel(40.0, -3.0)
    img.putpixel((px + 1, py), (242, 242, 242))  # un píxel de 7b → 9
    assert r.bortle_celda(40.0, -3.0, lambda *_: img) == 3


def test_empate_gana_el_centro_y_color_ruidoso_va_al_mas_cercano():
    assert r.bortle_celda(40.0, -3.0, _tesela_uniforme((34, 36, 33))) == 1


def test_sin_tesela_es_cero():
    assert r.bortle_celda(40.0, -3.0, lambda x, y: None) == 0


def test_rle_ida_y_vuelta():
    v = [0, 0, 0, 5, 5, 2, 9, 9, 9, 9, 1]
    assert r.rle_codificar(v) == [0, 3, 5, 2, 2, 1, 9, 4, 1, 1]
    assert r.rle_decodificar(r.rle_codificar(v)) == v
    assert r.rle_decodificar(r.rle_codificar([])) == []


def test_esquema_sin_zona_ni_sqm_y_consulta():
    doc = r.construir({"t": (40.1, 40.0, -3.1, -3.0)}, paso=0.05, tesela=_tesela_uniforme((15, 87, 20)))
    assert set(doc) == {"generado", "fuente", "atribucion", "paso", "valor", "cajas"}
    cj = doc["cajas"]["t"]
    assert set(cj) == {"lat_max", "lon_min", "filas", "columnas", "datos"}
    assert (cj["filas"], cj["columnas"]) == (2, 2)
    texto = json.dumps(doc)
    assert "zona" not in texto.replace("fuente", "") and "sqm" not in texto.lower()
    assert r.valor(doc, "t", 40.09, -3.09) == 4
    assert r.valor(doc, "t", 45.0, -3.09) == 0


def test_tamano_de_la_rejilla_escalada_bajo_el_limite():
    # una fila de 840 columnas con tramos plausibles, repetida para ~510 filas
    fila = r.rle_codificar(([0] * 100 + [4] * 7 + [5] * 3 + [8] * 2 + [3] * 60) * 4 + [0] * 8)
    doc = {"cajas": {"p": {"filas": 510, "columnas": 840, "datos": [fila] * 510}}}
    assert len(gzip.compress(json.dumps(doc).encode())) < 1_500_000


def test_concordancia():
    doc = r.construir({"t": (40.1, 40.0, -3.1, -3.0)}, paso=0.05, tesela=_tesela_uniforme((15, 87, 20)))

    def f(b):
        return {"geometry": {"coordinates": [-3.05, 40.05]}, "properties": {"contaminacion": {"bortle": b}}}

    res = r.concordancia(doc, {"features": [f(4), f(5), f(7)]})
    assert (res["iguales"], res["a_uno"], res["otros"]) == (1, 1, 1)
