# 0031 — La Vía Láctea en cualquier punto: el cielo manda, las nubes solo como estadística
Fecha: 2026-12-11 · Estado: vigente (amplía la 0027); la fuente del cielo de un punto la cambia la 0036
Contexto: Pablo quiere elegir un punto del mapa y saber en lenguaje llano cómo de bien se ve allí la Vía Láctea y
qué noches son buenas, sin el lío de las apps. Para la foto nocturna, la contaminación lumínica pesa más que la
previsión.
Decisión: `/luz/via-lactea` (spec 029) da, para cualquier punto de España, un nivel (muy bien … mal) según el cielo
(Bortle), la cúpula de luz hacia el sur y, en spots del catálogo, el relieve; y un calendario de doce meses según
luna, noche cerrada y altura del núcleo. Las nubes entran solo como climatología del mes (ERA5, `clima.json`): sin
previsión ni llamadas a Open-Meteo por punto. La contaminación de un punto cualquiera sale de una rejilla derivada
del atlas de D. Lorenz, pendiente de su permiso (no publica licencia).
Consecuencias: tercera excepción al «no planificador» de la visión, siempre como respuesta directa: nada de
encuadres, focales, arco de la Vía Láctea ni realidad aumentada. La nota de noche a cinco días sigue igual en
`/luz`. Si el autor no da permiso, la página usa solo el cielo de los spots del catálogo.
