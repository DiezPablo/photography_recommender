"""Ensayo sin publicar (spec 028e): ¿qué sitios de paisaje de los mapas entrarían entre los spots con previsión si
compitieran con un extra de puntuación («los eligió un fotógrafo»)? No escribe nada publicado: solo devuelve cifras y
un informe en Markdown que el CLI guarda en `docs/datos/` si se pide."""

from __future__ import annotations

from collections import Counter
from datetime import date
from pathlib import Path

import pandas as pd

from rasante.acceso.calculo import km

from .seleccion import PESO_TIPO, seleccionar

EXTRA_MAPAS = (0.5, 1.0, 2.0)
RADIO_KM = 1.0  # como en `sitios unir`: a menos de esto de un candidato, el sitio es el mismo


def puntuacion_sitio(fotos_cerca: float | None, tipo: str, cielo: float) -> float:
    """La misma fórmula que los candidatos del descubrimiento, sin Wikipedia ni imagen (los sitios no las tienen)."""
    import math

    return math.log1p(fotos_cerca or 0) + PESO_TIPO.get(tipo, 0.3) + cielo


def candidatos_de_sitios(sitios: list[dict], cand: pd.DataFrame) -> pd.DataFrame:
    """Los sitios de paisaje (sin marca de noche) que no están a menos de 1 km de un candidato. Necesitan las claves
    nombre, lat, lon, tipo, provincia, ccaa, cielo y puntuacion (la base, sin el extra)."""
    pos = list(zip(cand.lat, cand.lon, strict=True))
    filas = [
        s
        for s in sitios
        if not s["noche"] and s.get("provincia") and not any(km((s["lat"], s["lon"]), p) <= RADIO_KM for p in pos)
    ]
    columnas = ["nombre", "lat", "lon", "tipo", "provincia", "ccaa", "cielo", "puntuacion"]
    return pd.DataFrame([{c: s.get(c) for c in columnas} for s in filas], columns=columnas)


def ensayar(cand: pd.DataFrame, mapas: pd.DataFrame, total: int, por_provincia: int, extras=EXTRA_MAPAS) -> dict:
    """Por cada extra: los sitios de los mapas que entran y los spots que salen, frente a la selección actual."""
    base = seleccionar(cand, total, por_provincia)
    resultados = []
    for extra in extras:
        m = mapas.assign(puntuacion=mapas.puntuacion + extra, mapas=True)
        todos = pd.concat([cand.assign(mapas=False), m], ignore_index=True)
        sel = seleccionar(todos, total, por_provincia)
        entran = sel[sel.mapas]
        claves = set(zip(sel.nombre, sel.lat.round(5), sel.lon.round(5), strict=True))
        en_base = zip(base.nombre, base.lat.round(5), base.lon.round(5), strict=True)
        salen = base[[k not in claves for k in en_base]]
        resultados.append(
            {
                "extra": extra,
                "total": len(sel),
                "entran": entran.sort_values("puntuacion", ascending=False),
                "salen": salen.sort_values("puntuacion"),
            }
        )
    return {"base": len(base), "candidatos_mapas": len(mapas), "resultados": resultados}


def _tabla(df: pd.DataFrame) -> list[str]:
    if df.empty:
        return ["_Ninguno._", ""]
    filas = ["| Nombre | Provincia | Puntuación |", "|---|---|---|"]
    filas += [f"| {r.nombre} | {r.provincia} | {r.puntuacion:.2f} |" for r in df.itertuples()]
    return [*filas, ""]


def informe(r: dict, hoy: date | None = None) -> str:
    hoy = hoy or date.today()
    lineas = [
        f"# Ensayo de los sitios de paisaje de los mapas ({hoy.isoformat()})",
        "",
        "Spec 028e. Sin publicar: repite la selección del descubrimiento con los sitios de paisaje de los mapas como "
        "candidatos más, sumando a su puntuación un extra («los eligió un fotógrafo»).",
        "",
        f"- Spots seleccionados hoy: {r['base']}.",
        f"- Sitios de paisaje candidatos (a más de 1 km de un candidato): {r['candidatos_mapas']}.",
        "",
    ]
    for x in r["resultados"]:
        lineas += [
            f"## Extra {str(x['extra']).replace('.', ',')}",
            "",
            f"- Sitios de los mapas que entrarían: {len(x['entran'])}.",
            f"- Spots que saldrían: {len(x['salen'])}.",
            "",
            "Reparto por provincia de los que entrarían:",
            "",
        ]
        por = Counter(x["entran"].provincia)
        lineas += [f"- {p}: {n}" for p, n in sorted(por.items())] or ["- Ninguna."]
        lineas += ["", "### Entrarían", "", *_tabla(x["entran"]), "### Saldrían", "", *_tabla(x["salen"])]
    return "\n".join(lineas) + "\n"


def escribir_informe(r: dict, carpeta: Path, hoy: date | None = None) -> Path:
    hoy = hoy or date.today()
    carpeta.mkdir(parents=True, exist_ok=True)
    ruta = carpeta / f"ensayo-mapas-{hoy.isoformat()}.md"
    ruta.write_text(informe(r, hoy), encoding="utf-8")
    return ruta
