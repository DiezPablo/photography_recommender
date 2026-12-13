"""El texto de la luna sin evento lo lee la web (`TEXTO_SIN_LUNA` en src/features/spots/modelo.ts) para no pintar tarjeta."""

import re
from pathlib import Path

from rasante.notas.luna import nota_luna


def test_texto_sin_luna_coincide_con_la_web():
    ts = (Path(__file__).parent.parent / "src/features/spots/modelo.ts").read_text(encoding="utf-8")
    web = re.search(r'TEXTO_SIN_LUNA = "([^"]+)"', ts).group(1)
    assert nota_luna(None).a_dict()["desglose"][0]["texto"] == web
