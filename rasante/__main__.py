"""Punto de entrada: python -m rasante <orden> [opciones]."""

from __future__ import annotations

import importlib
import sys

ORDENES = {
    "prevision": ("rasante.prevision.cli", "Previsión y notas de cada spot → informe.json"),
    "spots": ("rasante.spots.cli", "Descubrir spots en toda España → spots.geojson"),
    "eventos": ("rasante.eventos.cli", "Calendario del cielo y de naturaleza → eventos.json"),
    "fauna": ("rasante.fauna.ordenes", "Modo Fauna: cuadrícula, eBird, recientes, lugares… (fauna --help)"),
    "sitios": ("rasante.sitios.cli", "Sitios de los mapas de fotógrafos: importar y unir a spots.geojson"),
    "lugares": ("rasante.lugares.cli", "Índice común de spots y lugares de fauna → lugares.json"),
    "auditar": ("rasante.lugares.auditoria", "Auditoría de lugares.json: cobertura, vacíos y duplicados → informe .md"),
    "clima": ("rasante.clima.cli", "Climatología fotográfica por mes (ERA5) → clima.json"),
    "acceso": ("rasante.acceso.cli", "Aparcamiento más cercano y minutos andando (OSM) → acceso.json"),
    "cielo-poblaciones": (
        "rasante.cielo.poblacion",
        "Núcleos de población y calibración del cielo estimado → cielo_poblaciones.json",
    ),
    "dron": ("rasante.dron.cli", "¿Se puede volar un dron en cada spot? (ENAIRE y espacios protegidos) → dron.json"),
    "verificar": ("rasante.verificacion.cli", "Lo previsto frente a lo observado (METAR) → verificacion.json"),
    "validar": ("rasante.validacion.cli", "Validación histórica de las notas"),
}


def ayuda() -> str:
    filas = "\n".join(f"  {o:<14} {texto}" for o, (_, texto) in ORDENES.items())
    return f"Uso: python -m rasante <orden> [opciones]\n\nÓrdenes:\n{filas}\n\nAyuda de cada orden: python -m rasante <orden> --help"


def main(argv: list[str] | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] in ("-h", "--help"):
        print(ayuda())
        return 0
    orden, resto = argv[0], argv[1:]
    if orden not in ORDENES:
        print(f"Orden desconocida: {orden}\n\n{ayuda()}", file=sys.stderr)
        return 2
    importlib.import_module(ORDENES[orden][0]).main(resto)
    return 0


if __name__ == "__main__":
    sys.exit(main())
