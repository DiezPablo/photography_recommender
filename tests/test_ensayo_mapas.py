"""Ensayo sin publicar de los sitios de paisaje de los mapas (spec 028e), con candidatos sintéticos."""

from datetime import date

import pandas as pd

from rasante.spots import cli as spots_cli
from rasante.spots.ensayo import (
    EXTRA_MAPAS,
    candidatos_de_sitios,
    ensayar,
    escribir_informe,
    puntuacion_sitio,
)


def candidatos(n=20):
    return pd.DataFrame(
        {
            "nombre": [f"Spot {i}" for i in range(n)],
            "lat": [40.0 + i * 0.1 for i in range(n)],
            "lon": [-3.0] * n,
            "tipo": ["mirador"] * n,
            "provincia": ["Madrid" if i % 2 else "Toledo" for i in range(n)],
            "ccaa": ["X"] * n,
            "cielo": [0.3] * n,
            "puntuacion": [5.0 - i * 0.1 for i in range(n)],
        }
    )


def sitios(n=6):
    return [
        {
            "nombre": f"Sitio {i}",
            "lat": 41.5 + i * 0.1,
            "lon": -3.5,
            "tipo": "cumbre",
            "noche": False,
            "provincia": "Madrid",
            "ccaa": "X",
            "cielo": 0.3,
            "puntuacion": 4.0 + i * 0.3,
        }
        for i in range(n)
    ]


def test_cada_sitio_que_entra_saca_un_spot_y_el_total_no_cambia():
    cand = candidatos()
    mapas = candidatos_de_sitios(sitios(), cand)
    r = ensayar(cand, mapas, total=10, por_provincia=2)
    assert [x["extra"] for x in r["resultados"]] == list(EXTRA_MAPAS)
    for x in r["resultados"]:
        assert x["total"] == r["base"] == 10
        assert len(x["entran"]) == len(x["salen"])
    entran = [len(x["entran"]) for x in r["resultados"]]
    assert entran == sorted(entran) and entran[-1] > 0  # a más extra, entran más (o los mismos)


def test_no_entran_sitios_de_noche_ni_a_menos_de_1_km_de_un_candidato():
    cand = candidatos()
    cerca = {**sitios(1)[0], "lat": 40.005, "lon": -3.0, "nombre": "Cerca"}
    de_noche = {**sitios(1)[0], "noche": True, "nombre": "Nocturno"}
    m = candidatos_de_sitios([cerca, de_noche, *sitios(2)], cand)
    assert set(m.nombre) == {"Sitio 0", "Sitio 1"}


def test_el_informe_solo_se_escribe_a_peticion(tmp_path):
    cand = candidatos()
    r = ensayar(cand, candidatos_de_sitios(sitios(), cand), 10, 2)
    assert list(tmp_path.iterdir()) == []
    ruta = escribir_informe(r, tmp_path / "docs", date(2026, 12, 12))
    assert ruta.name == "ensayo-mapas-2026-12-12.md"
    texto = ruta.read_text(encoding="utf-8")
    for extra in ("0,5", "1,0", "2,0"):
        assert f"## Extra {extra}" in texto
    assert "Reparto por provincia" in texto


def test_puntuacion_sitio_usa_la_formula_del_descubrimiento():
    assert puntuacion_sitio(None, "mirador", 0.3) == 1.3
    assert puntuacion_sitio(0, "tipo-raro", 0.0) == 0.3


def test_cli_ensayo_no_escribe_spots_ni_nada_publicado(tmp_path, monkeypatch):
    cand = candidatos(30).assign(
        fuente="osm", wikidata=None, imagen=None, sitelinks=0.0, fotos_cerca=1.0, direccion_vista=None, ele=None
    )
    monkeypatch.setattr(spots_cli, "candidatos_wikidata", lambda: cand.iloc[:0])
    monkeypatch.setattr(spots_cli, "candidatos_osm", lambda: cand.iloc[:0])
    monkeypatch.setattr(
        spots_cli, "fusionar", lambda *_: cand.drop(columns=["provincia", "ccaa", "cielo", "puntuacion"])
    )

    class Prov:
        def de(self, lat, lon):
            return {"provincia": "Madrid", "ccaa": "Comunidad de Madrid"}

    monkeypatch.setattr(spots_cli, "Provincias", Prov)
    monkeypatch.setattr(spots_cli, "nombre_valido", lambda n: True)
    monkeypatch.setattr(spots_cli, "fotos_cerca", lambda *_: [])
    monkeypatch.setattr(spots_cli, "ajuste_cielo", lambda *_: 0.3)
    import rasante.sitios.mapas as mapas

    csv_ = tmp_path / "s.csv"
    csv_.write_text("nombre,lat,lon,tipo,noche,mapas\nCumbre,45.0,-3.0,cumbre,0,rbg\n", encoding="utf-8")
    monkeypatch.setattr(mapas, "CSV", csv_)
    salida, informe = tmp_path / "pub", tmp_path / "docs"
    spots_cli.main(["--ensayo-mapas", "--salida", str(salida), "--informe", str(informe), "--total", "10"])
    assert not salida.exists()
    assert len(list(informe.glob("ensayo-mapas-*.md"))) == 1
