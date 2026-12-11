# 0034 — La comunidad de un lugar de fauna es la del spot más cercano
Fecha: 2026-12-11 · Estado: vigente (concreta la 0033 y la spec 030j)
Contexto: «Dónde ir» en fauna filtra por comunidad, pero `fauna_lugares.json` no lleva la comunidad de cada lugar.
Decisión: la comunidad de un lugar es la del spot de Luz más cercano a menos de 80 km (`ccaaDeLugar`,
`features/fauna/lista.ts`); sin spot cerca, el lugar solo sale en «Toda España». El nivel de la escala de un lugar es
su cuartil de especies esperadas (rarefacción a 100 registros) entre todos los lugares de España con datos ese mes (rango medio en los empates).
Consecuencias: un lugar fronterizo puede salir en la comunidad vecina; si el pipeline calcula la comunidad con
`territorio`, `ccaaDeLugar` se sustituye por ese campo sin tocar nada más.
