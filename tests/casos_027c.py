"""Entradas fijas de la spec 027c: las usa el test de igualdad (nota y puntos no cambian)."""

from rasante.notas import nota_astro, nota_luz


def cielo(low=0, mid=0, high=0, lluvia=0, mm=0.0, vis=24000, viento=10, hum=60):
    return {
        "cloud_cover_low": low,
        "cloud_cover_mid": mid,
        "cloud_cover_high": high,
        "precipitation_probability": lluvia,
        "precipitation": mm,
        "visibility": vis,
        "wind_speed_10m": viento,
        "relative_humidity_2m": hum,
    }


def camino(bajas=(0, 0, 0, 0), medias=(0, 0, 0, 0), altas=(0, 0, 0, 0)):
    return [
        {"km": km, "low": b, "mid": m, "high": h}
        for km, b, m, h in zip((15, 40, 80, 150), bajas, medias, altas, strict=True)
    ]


def noche(nubes=0, luna=0.0, n=8):
    return [{"t": f"{(21 + i) % 24:02d}:00", "nubes": nubes, "luna": luna} for i in range(n)]


CASOS_LUZ = {
    "despejado": lambda: nota_luz(cielo(), camino()),
    "ideal": lambda: nota_luz(cielo(high=50), camino(altas=(50, 40, 0, 0))),
    "banco": lambda: nota_luz(cielo(high=50), camino(bajas=(0, 100, 0, 0))),
    "cubierto": lambda: nota_luz(cielo(low=100, mid=100), camino(bajas=(100, 100, 100, 100))),
    "lluvia_vis": lambda: nota_luz(
        cielo(low=50, high=60, lluvia=40, vis=3000, hum=95), camino(bajas=(30, 70, 20, 0)), {"aod": 0.3}
    ),
    "calima": lambda: nota_luz(cielo(high=50), camino(), {"aod": 0.7, "polvo": 150}),
    "aire_lavado": lambda: nota_luz(cielo(high=50), camino(), {"aod": 0.05, "lluvia_previa_mm": 6}),
    "relieve_amanecer": lambda: nota_luz(
        cielo(high=50), camino(), momento="amanecer", relieve=5.0, hora_relieve="08:10"
    ),
    "agua": lambda: nota_luz(cielo(high=50, viento=2), camino(), es_agua=True),
    "sin_camino": lambda: nota_luz(cielo(high=40), []),
}

_B = dict(sqm=21.8, zona_lp="1b", vapor_mm=8, aod=0.05, humedad=60)
CASOS_ASTRO = {
    "perfecta": lambda: nota_astro(noche(), **_B),
    "luna": lambda: nota_astro(noche(luna=1.0), **_B),
    "nublada": lambda: nota_astro(noche(nubes=100), **_B),
    "urbana": lambda: nota_astro(noche(), **{**_B, "sqm": 18.0, "zona_lp": "7b"}),
    "cupula_rachas": lambda: nota_astro(
        noche(nubes=40, luna=0.3), **{**_B, "sqm": 20.3}, cupula={"zona": "6a", "km": 20}, rachas=45
    ),
    "transparencia": lambda: nota_astro(noche(), **{**_B, "vapor_mm": 35, "aod": 0.5, "humedad": 95}),
    "via_lactea": lambda: nota_astro(noche(), **_B, vl_horas_sin_luna=3, vl_altura_max=20),
    "sin_sqm": lambda: nota_astro(noche(nubes=20), sqm=None),
    "sin_noche": lambda: nota_astro([], 21.8),
}


def resumen(nota) -> dict:
    """Lo que no puede cambiar: nota, base y los factores con puntos distintos de cero."""
    d = nota.a_dict()
    return {
        "nota": d["nota"],
        "base": d["desglose"][0]["puntos"],
        "factores": [[f["texto"], f["puntos"]] for f in d["desglose"][1:] if f["puntos"] != 0],
        "suma": round(sum(f["puntos"] for f in d["desglose"]), 1),
        "avisos": d["avisos"],
    }
