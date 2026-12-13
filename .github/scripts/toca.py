"""¿Toca ejecutar este workflow? GitHub retrasa los cron horas (de 7 a 9 h en 11-2026), así que los diarios se
programan cada hora y este paso decide (decisión 0024): sigue si estamos dentro de una de sus ventanas, en hora
peninsular, y no hubo ya una ejecución con éxito en esa ventana. A mano o por push, siempre sigue.

Con --vencida H, sigue también fuera de las ventanas si la última ejecución con éxito tiene H horas o más: GitHub
llega a saltarse casi todas las horas (en 11-2026, tres o cuatro ejecuciones al día) y una ventana entera puede
quedarse sin ninguna (decisión 0025).

Con --vencida-noche H2, entre las 21:00 y las 04:59 la regla anterior usa H2 en lugar de H: de noche no se gasta una
previsión que luego se juzgaría con modelos viejos al amanecer (decisión 0025, ajustada el 11-12-2026).

«Con éxito» es que corrió el trabajo de verdad, no solo «cuando»: una ejecución que dijo «no» acaba también en
success y no cuenta.

Con --maximo N, además, no sigue si ese día (hora peninsular) ya hubo N ejecuciones con éxito, venga de donde venga
(programada, push o a mano): las previsiones gastan el cupo diario de Open-Meteo (spec 024, punto 6). Solo lo salta
una ejecución a mano con FORZAR=true.

Con --push-vencida H, un `push` (al fusionar un PR que toca el código) solo sigue si la última ejecución con éxito
tiene H horas o más (o no hay ninguna): si no, no se lanza el trabajo, no se llama a Open-Meteo y la ejecución no
cuenta para el tope. Sin la opción, un push siempre sigue (incidencia 12-12-2026, decisión 0035).

Uso (en un paso de GitHub Actions, con GH_TOKEN):
    python3 .github/scripts/toca.py luz_datos.yml "4-7,12-16" [--maximo 2] [--vencida 8] [--vencida-noche 16] [--push-vencida 20]
Escribe toca=true|false en $GITHUB_OUTPUT.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

MADRID = ZoneInfo("Europe/Madrid")


def ventanas(texto: str) -> list[tuple[int, int]]:
    return [tuple(int(h) for h in v.split("-")) for v in texto.split(",")]  # type: ignore[misc]


def inicio_ventana(ahora: datetime, vs: list[tuple[int, int]]) -> datetime | None:
    """El comienzo de la ventana en la que cae `ahora` (hora local), o None si no cae en ninguna."""
    for desde, hasta in vs:
        if desde <= ahora.hour < hasta:
            return ahora.replace(hour=desde, minute=0, second=0, microsecond=0)
    return None


def _gh(*args: str) -> list | dict:
    salida = subprocess.run(["gh", *args], capture_output=True, text=True, check=True).stdout
    return json.loads(salida or "[]")


def hizo_trabajo(trabajos: list[dict]) -> bool:
    """Si en una ejecución corrió con éxito algún trabajo además de «cuando» (si no, fue un «no toca»)."""
    return any(t.get("name") != "cuando" and t.get("conclusion") == "success" for t in trabajos)


def larga(r: dict, minimo: float = 120) -> bool:
    """Si una ejecución duró lo bastante para haber hecho el trabajo: un «no toca» dura menos de un minuto y una
    previsión o unos recientes, varios. Filtra sin pedir los trabajos de cada ejecución."""
    try:
        a = datetime.fromisoformat(r["startedAt"].replace("Z", "+00:00"))
        b = datetime.fromisoformat(r["updatedAt"].replace("Z", "+00:00"))
    except (KeyError, ValueError, AttributeError):
        return True  # sin tiempos, que lo decida la consulta de sus trabajos
    return (b - a).total_seconds() >= minimo


def buenas(workflow: str, cuantas: int = 400, desde: datetime | None = None) -> list[datetime]:
    """Las ejecuciones que hicieron el trabajo, de la más reciente a la más antigua (hasta `desde`). Con varios
    intentos por hora (decisión 0024) hay muchas ejecuciones de segundos: se descartan por duración con una sola
    consulta y solo las largas se confirman mirando sus trabajos."""
    previas = _gh(
        "run",
        "list",
        "--workflow",
        workflow,
        "--status",
        "success",
        "--limit",
        str(cuantas),
        "--json",
        "databaseId,createdAt,startedAt,updatedAt",
    )
    fechas = []
    for r in previas:
        t = datetime.fromisoformat(r["createdAt"].replace("Z", "+00:00"))
        if desde and t < desde:
            break
        if larga(r) and hizo_trabajo(_gh("run", "view", str(r["databaseId"]), "--json", "jobs")["jobs"]):
            fechas.append(t)
    return fechas


def decidir(
    evento: str,
    ahora: datetime,
    vs: list[tuple[int, int]],
    ultima: datetime | None,
    hoy: int = 0,
    maximo: int | None = None,
    forzar: bool = False,
    vencida: float | None = None,
    vencida_noche: float | None = None,
    push_vencida: float | None = None,
) -> tuple[bool, str]:
    """`hoy`: ejecuciones con éxito ese día en hora peninsular; `maximo`: tope diario (None, sin tope);
    `vencida`: horas desde la última buena a partir de las que se corre aunque no haya ventana (None, nunca);
    `vencida_noche`: lo mismo entre las 21:00 y las 04:59 (None, la misma que `vencida`)."""
    if evento == "workflow_dispatch" and forzar:
        return True, "a mano y forzada: siempre"
    if maximo is not None and hoy >= maximo:
        return False, f"ya hubo {hoy} con éxito hoy (tope {maximo}, por el cupo de Open-Meteo)"
    if evento == "push" and push_vencida is not None:
        if ultima is None:
            return True, "push y no hay ninguna ejecución buena reciente"
        horas = (ahora - ultima).total_seconds() / 3600
        if horas >= push_vencida:
            return True, f"push y la última buena tiene {horas:.0f} h (límite {push_vencida:g} h)"
        return False, f"push, pero la última buena tiene {horas:.0f} h (menos de {push_vencida:g} h): no se gasta cupo"
    if evento != "schedule":
        return True, f"evento {evento}: siempre"
    if vencida is not None:
        if ultima is None:
            return True, "no hay ninguna ejecución buena reciente"
        horas = (ahora - ultima).total_seconds() / 3600
        limite = vencida
        if vencida_noche is not None and (ahora.hour >= 21 or ahora.hour < 5):
            limite = vencida_noche
        if horas >= limite:
            return True, f"la última buena tiene {horas:.0f} h (vencida a las {limite:g} h)"
    inicio = inicio_ventana(ahora, vs)
    if inicio is None:
        return False, f"{ahora:%H:%M} fuera de las ventanas"
    if ultima and ultima >= inicio:
        return False, f"ya hubo una buena a las {ultima.astimezone(MADRID):%H:%M} en esta ventana"
    return True, f"{ahora:%H:%M}: ventana desde las {inicio:%H:%M} sin ejecución buena"


def main() -> None:
    workflow, texto = sys.argv[1], sys.argv[2]
    maximo = int(sys.argv[sys.argv.index("--maximo") + 1]) if "--maximo" in sys.argv else None
    vencida = float(sys.argv[sys.argv.index("--vencida") + 1]) if "--vencida" in sys.argv else None
    noche = float(sys.argv[sys.argv.index("--vencida-noche") + 1]) if "--vencida-noche" in sys.argv else None
    push = float(sys.argv[sys.argv.index("--push-vencida") + 1]) if "--push-vencida" in sys.argv else None
    evento = os.environ.get("GITHUB_EVENT_NAME", "")
    forzar = os.environ.get("FORZAR", "").lower() == "true"
    ahora = datetime.now(MADRID)
    # basta mirar desde ayer: el tope cuenta hoy y «vencida» no pasa de un día
    previas = buenas(workflow, desde=ahora - timedelta(hours=36))
    ultima = previas[0] if previas else None
    hoy = sum(1 for t in previas if t.astimezone(MADRID).date() == ahora.date())
    toca, motivo = decidir(evento, ahora, ventanas(texto), ultima, hoy, maximo, forzar, vencida, noche, push)
    print(f"¿Toca? {'sí' if toca else 'no'}: {motivo}")
    with open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a", encoding="utf-8") as f:
        f.write(f"toca={'true' if toca else 'false'}\n")


if __name__ == "__main__":
    main()
