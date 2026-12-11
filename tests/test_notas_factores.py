"""Spec 027c: factores con nombre, valor y estado sin mover ninguna nota (decisión 0030)."""

import json
from pathlib import Path

import pytest
from casos_027c import CASOS_ASTRO, CASOS_LUZ, resumen

from rasante.notas.base import Nota, estado_cociente, estado_fraccion

GRABADO = json.loads((Path(__file__).parent / "fixtures" / "notas_027c.json").read_text(encoding="utf-8"))
TODOS = {**{"luz_" + k: v for k, v in CASOS_LUZ.items()}, **{"astro_" + k: v for k, v in CASOS_ASTRO.items()}}

PRINCIPALES_LUZ = {"Lienzo de nubes", "Camino del sol", "Nubes bajas", "Aire", "Lluvia", "Visibilidad"}
PRINCIPALES_ASTRO = {
    "Nubes en la ventana",
    "Luna",
    "Transparencia",
    "Contaminación lumínica",
    "Cúpula de luz",
    "Rachas",
    "Vía Láctea",
}


@pytest.mark.parametrize("caso", sorted(TODOS))
def test_nota_y_desglose_no_cambian(caso):
    """Mismas entradas grabadas antes de 027c: misma nota, misma suma y los mismos factores con puntos."""
    assert resumen(TODOS[caso]()) == GRABADO[caso]


@pytest.mark.parametrize("caso", sorted(TODOS))
def test_factores_completos_y_sin_buenos_que_restan(caso):
    d = TODOS[caso]().a_dict()
    if caso == "astro_sin_noche":
        return
    esperados = PRINCIPALES_ASTRO if caso.startswith("astro") else PRINCIPALES_LUZ
    con_meta = {f["nombre"]: f for f in d["desglose"] if "nombre" in f}
    assert esperados <= set(con_meta)
    for f in con_meta.values():
        assert f["valor"] and f["estado"] in ("bien", "regular", "mal")
        if f["puntos"] <= -1.5:
            assert f["estado"] != "bien"


def test_relieve_sale_si_se_conoce():
    d = CASOS_LUZ["relieve_amanecer"]().a_dict()
    assert any(f.get("nombre") == "Relieve" for f in d["desglose"])
    assert not any(f.get("nombre") == "Relieve" for f in CASOS_LUZ["ideal"]().a_dict()["desglose"])


def test_lluvia_cero_sale_bien():
    f = {f["nombre"]: f for f in CASOS_LUZ["ideal"]().a_dict()["desglose"] if "nombre" in f}["Lluvia"]
    assert (f["puntos"], f["valor"], f["estado"]) == (0.0, "0 %", "bien")


def test_umbrales():
    assert [estado_cociente(10, x) for x in (10, 9, 8.9, 6, 5.9)] == ["bien", "bien", "regular", "regular", "mal"]
    assert [estado_fraccion(x, 3) for x in (3, 2, 1.9, 1, 0.9)] == ["bien", "bien", "regular", "regular", "mal"]


def test_niebla_y_luna_sin_tocar():
    n = Nota(5, "base")
    n.suma("algo", 1.0)
    assert n.a_dict()["desglose"][1] == {"texto": "algo", "puntos": 1.0}
