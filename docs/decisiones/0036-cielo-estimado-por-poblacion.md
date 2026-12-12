# 0036 — El cielo de un punto cualquiera: estimación propia por población, sin rejilla del atlas ni VIIRS
Fecha: 2026-12-12 · Estado: vigente (cambia la fuente del cielo de la 0031)
Contexto: «La Vía Láctea aquí» (spec 029) necesita el ≈ Bortle de cualquier punto de España. La rejilla derivada del
atlas de D. Lorenz no tiene licencia clara y VIIRS directo pide cuenta y proceso pesado. Pablo: no hace falta ser finos.
Decisión: el ≈ Bortle de un punto sale de una fórmula propia y explicable: suma de la luz de los núcleos de 1 000
habitantes o más (IGN/CNIG o GeoNames, CC BY 4.0) según población y distancia (ley de Walker, exponente 2,5, hasta
150 km) más un fondo, pasada a Bortle con los cortes de zonas del atlas. Dos parámetros calibrados con el Bortle del
atlas en los ~1 500 spots; se acepta si acierta ±1 clase en el 80 % y falla por 3 o más en el 3 % como mucho. En un
spot del catálogo manda su Bortle del atlas; en cualquier otro punto, la estimación, dicha como «estimación propia a
partir de la población, no una medición».
Consecuencias: se borra la rejilla `cielo-rejilla` (029a) y `luz_cielo.yml` pasa a generar y calibrar
`cielo_poblaciones.json`. El atlas queda solo para el Bortle de cada spot. Descartados: rejillas del atlas o de VIIRS,
cuentas de pago, leer teselas al vuelo y afinar la estimación con interpolación entre spots.
