# 0024 — Los workflows diarios, cada hora con ventana
Fecha: 2026-11-18 · Estado: vigente, ampliada por 0025
Contexto: GitHub ejecuta los `schedule` de este repo con 7 a 9 horas de retraso (11-2026): la previsión «de las
03:47» salía hacia las 11-12 h, después del amanecer, y la del mediodía, de noche. No es cuestión de elegir otra
hora: el retraso varía.
Decisión: `luz_datos.yml` y `fauna_recientes.yml` se programan cada hora; un primer trabajo (`cuando`,
`.github/scripts/toca.py`) deja seguir solo la primera ejecución que cae en una ventana en hora peninsular (previsión:
4-7 h y 12-16 h; recientes: 5-12 h) sin otra buena antes en esa ventana. A mano o por push, siempre sigue.
Consecuencias: Open-Meteo sigue en dos previsiones al día. Cada hora corre un trabajo de segundos que casi siempre
dice «no». Los semanales, mensuales y trimestrales siguen con su cron: unas horas de retraso no les afectan.
Ajuste (13-12-2026): GitHub llegó a lanzar solo 1-2 de las 24 programadas al día; ahora son cuatro intentos por hora
(minutos 7, 22, 37 y 52 en la previsión; 3, 18, 33 y 48 en recientes). Los de más se quedan en el paso `cuando`.
