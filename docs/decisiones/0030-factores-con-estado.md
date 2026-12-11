# 0030 — Cada factor de la nota lleva nombre, valor y estado (✓ / ~ / ✗)
Fecha: 2026-12-11 · Estado: vigente (amplía la 0003)
Contexto: el desglose en puntos es exacto pero hay que leerlo entero; Pablo quiere «Por qué esta nota» como
lista que se entienda de un vistazo, con el valor de cada factor.
Decisión: el pipeline añade a cada factor `nombre`, `valor` y `estado` (`bien`, `regular` o `mal`). El estado
sale de cuánto deja el factor respecto a su rango: en los multiplicativos, del cociente (≥ 0,9 bien, ≥ 0,6
regular); en los aditivos, de la fracción de su máximo (≥ 2/3, ≥ 1/3). Los factores principales se escriben
siempre, aunque sumen 0. Puntos y nota no cambian, y el desglose en puntos sigue a un clic.
Consecuencias: no puede salir un ✓ en un factor que quita mucho (un test lo comprueba). Los umbrales viven en
`docs/modelos.md`. Los factores nuevos de cualquier nota necesitan nombre, valor y estado. En la web, cada estado
es un icono de forma propia más texto («a favor», «regular», «en contra»), nunca solo color (spec 027).
