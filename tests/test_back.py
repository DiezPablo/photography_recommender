import re
from pathlib import Path

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("psycopg")

from fastapi.testclient import TestClient

from back.api import crear_app
from back.cargar import cargar
from back.documentos import FICHEROS


class Memoria:
    def __init__(self):
        self.docs: dict[str, tuple[str, str]] = {}

    def versiones(self):
        return {n: s for n, (s, _) in self.docs.items()}

    def leer(self, nombre):
        return self.docs.get(nombre)

    def guardar(self, nombre, sha, texto):
        self.docs[nombre] = (sha, texto)


def test_cargar_solo_lo_que_cambia_y_sin_documentos_rotos():
    almacen = Memoria()
    fuente = {"a.json": b'{"b": 1, "a": 2}', "roto.json": b"{", "falta.json": None}
    assert cargar(almacen, fuente.get, fuente) == (["a.json"], ["roto.json"])
    assert cargar(almacen, fuente.get, fuente) == ([], ["roto.json"])


def test_api_conserva_el_orden_y_usa_etag():
    almacen = Memoria()
    cargar(almacen, {"a.json": b'{"b": 1, "a": 2}'}.get, ["a.json"])
    cliente = TestClient(crear_app(almacen))
    r = cliente.get("/documentos/a.json")
    assert r.text == '{"b": 1, "a": 2}'
    assert cliente.get("/documentos/a.json", headers={"If-None-Match": r.headers["etag"]}).status_code == 304
    assert cliente.get("/documentos/nada.json").status_code == 404
    assert list(cliente.get("/documentos").json()) == ["a.json"]


def test_misma_lista_que_el_prebuild():
    js = (Path(__file__).parent.parent / "scripts" / "descargar-datos.mjs").read_text(encoding="utf-8")
    bloque = js[js.index("const LUZ") : js.index("const PUBLICOS")]
    assert set(re.findall(r'"([\w]+\.(?:geo)?json)"', bloque)) == set(FICHEROS)
