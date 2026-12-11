"""Piezas comunes de los modelos de nota: la nota con su desglose y el acumulador de factores."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from itertools import pairwise


def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def valor(d, clave, defecto=0.0) -> float:
    """Valor numérico de un dict o Series, con defecto si falta o es NaN."""
    try:
        v = d.get(clave, defecto)
    except AttributeError:
        return defecto
    if v is None:
        return defecto
    try:
        v = float(v)
    except (TypeError, ValueError):
        return defecto
    return defecto if math.isnan(v) else v


def por_tramos(x: float, puntos: list[tuple[float, float]]) -> float:
    """Interpolación lineal por tramos: puntos (x, y) ordenados por x."""
    if x <= puntos[0][0]:
        return puntos[0][1]
    for (x0, y0), (x1, y1) in pairwise(puntos):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return puntos[-1][1]


ESTADOS = ("bien", "regular", "mal")


def estado_cociente(antes: float, despues: float) -> str:
    """Estado de un paso multiplicativo (decisión 0030): ≥ 0,9 bien, ≥ 0,6 regular, si no mal."""
    if antes <= 0:
        return "bien"
    c = despues / antes
    return "bien" if c >= 0.9 else "regular" if c >= 0.6 else "mal"


def estado_fraccion(puntos: float, maximo: float) -> str:
    """Estado de un factor aditivo (decisión 0030): fracción de su máximo ≥ 2/3 bien, ≥ 1/3 regular."""
    f = puntos / maximo if maximo > 0 else 0.0
    return "bien" if f >= 2 / 3 else "regular" if f >= 1 / 3 else "mal"


def num(x: float, decimales: int = 0) -> str:
    """Número con coma decimal española."""
    return f"{x:.{decimales}f}".replace(".", ",")


class Factor(tuple):
    """(texto, puntos) como siempre, con `nombre`, `valor` y `estado` opcionales (decisión 0030)."""

    def __new__(cls, texto, puntos, nombre=None, valor=None, estado=None):
        f = super().__new__(cls, (texto, puntos))
        f.nombre, f.valor, f.estado = nombre, valor, estado
        return f


@dataclass
class Nota:
    base: float
    texto_base: str
    factores: list[tuple[str, float]] = field(default_factory=list)
    avisos: list[str] = field(default_factory=list)
    extra: dict = field(default_factory=dict)  # datos del modelo útiles para la web

    def suma(self, texto: str, puntos: float, minimo: float = 0.05, nombre=None, valor=None, estado=None):
        if abs(puntos) >= minimo:
            # `+ 0.0` evita un «-0.0» al redondear un valor casi nulo
            self.factores.append(Factor(texto, round(puntos, 1) + 0.0, nombre, valor, estado))

    @property
    def bruta(self) -> float:
        return self.base + sum(p for _, p in self.factores)

    @property
    def valor(self) -> float:
        return round(clamp(self.bruta, 0, 10), 1)

    def a_dict(self) -> dict:
        d = {
            "nota": self.valor,
            "desglose": [{"texto": self.texto_base, "puntos": round(self.base, 1)}]
            + [_factor_a_dict(f) for f in self.factores],
            "avisos": self.avisos,
        }
        if self.extra:
            d["modelo"] = self.extra
        return d


def _factor_a_dict(f) -> dict:
    d = {"texto": f[0], "puntos": f[1]}
    for k in ("nombre", "valor", "estado"):
        v = getattr(f, k, None)
        if v is not None:
            d[k] = v
    return d


class Acumulador:
    """Explica como sumas una nota que se calcula multiplicando: cada paso anota cuánto cambia."""

    def __init__(self, nota: Nota):
        self.n = nota

    def paso(
        self, texto: str, antes: float, despues: float, minimo: float = 0.05, nombre=None, valor=None, estado=None
    ) -> float:
        if nombre is not None and estado is None:
            estado = estado_cociente(antes, despues)
        self.n.suma(texto, despues - antes, minimo, nombre, valor, estado)
        return despues
