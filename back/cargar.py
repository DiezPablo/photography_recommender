"""Carga en PostgreSQL los documentos de la release `datos`: `python -m back.cargar`."""

import hashlib
import json
import os
import sys
import urllib.error
import urllib.request

from back.almacen import AlmacenPostgres
from back.documentos import FICHEROS, LUZ

REPO = "DiezPablo/photography_recommender"
#: los del modo Luz pueden estar aún solo en la release del repositorio anterior (como en descargar-datos.mjs)
REPO_ANTERIOR = "DiezPablo/photo_recommender"


def descargar(nombre: str) -> bytes | None:
    repo = os.environ.get("DATOS_REPO")
    repos = [repo] if repo else [REPO, REPO_ANTERIOR] if nombre in LUZ else [REPO]
    for r in repos:
        url = f"https://github.com/{r}/releases/download/datos/{nombre}"
        try:
            with urllib.request.urlopen(url, timeout=120) as respuesta:
                return respuesta.read()
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    return None


def cargar(almacen, descarga=descargar, ficheros=FICHEROS) -> tuple[list[str], list[str]]:
    """Guarda lo que haya cambiado. Devuelve (actualizados, fallidos); un fallo no interrumpe los demás."""
    versiones = almacen.versiones()
    actualizados, fallidos = [], []
    for nombre in ficheros:
        try:
            datos = descarga(nombre)
            if datos is None:
                continue  # aún no publicado
            sha = hashlib.sha256(datos).hexdigest()
            if versiones.get(nombre) == sha:
                continue
            texto = datos.decode("utf-8")
            json.loads(texto)  # no guardar un documento a medias
            almacen.guardar(nombre, sha, texto)
            actualizados.append(nombre)
        except Exception as e:
            print(f"{nombre}: {e}", file=sys.stderr)
            fallidos.append(nombre)
    return actualizados, fallidos


def main() -> int:
    almacen = AlmacenPostgres()
    almacen.preparar()
    actualizados, fallidos = cargar(almacen)
    print(f"actualizados: {len(actualizados)} {' '.join(actualizados)}")
    return 1 if fallidos else 0


if __name__ == "__main__":
    sys.exit(main())
