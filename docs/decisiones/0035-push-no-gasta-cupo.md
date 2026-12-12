# 0035 — Un push a main no lanza una previsión si la última es reciente
Fecha: 2026-12-12 · Estado: vigente (ajusta la 0024 y la 0025)
Contexto: Open-Meteo devolvió 429 por cupo diario y la previsión de Luz quedó parada. Cada `push` a main que tocaba
`rasante/` lanzaba una previsión completa y contaba para el tope de dos al día, así que los PR de código se comían el
cupo de las previsiones programadas. Además `luz_validar.yml` (ERA5 de Open-Meteo) también corría en cada push.
Decisión: `toca.py --push-vencida 20`: un push solo sigue si la última previsión buena tiene 20 h o más (o no hay
ninguna); si no, el trabajo no corre, no se llama a Open-Meteo y la ejecución no cuenta para el tope. `luz_validar.yml`
queda solo a mano. Ningún otro workflow llama a Open-Meteo en un push.
En la web, «hoy», «mañana» y el título del día se calculan con la fecha real en Europa/Madrid, no con la del
informe; las páginas de `/luz/dia` se regeneran cada 30 min; y con una previsión de más de 12 h se muestra un aviso
con su hora.
Consecuencias: tras un cambio de código la previsión no se recalcula hasta la siguiente ventana (o a mano con
`forzar`). Un fallo de la previsión se ve en la web en vez de dar «hoy» a una fecha vieja.
