# 032: hallazgos antes y después

Medidor `scripts/medir.js` (fuera del repositorio) sobre las mismas 38 rutas y estados (iPhone 14 emulado con Chromium,
390 px, oscuro), producción el 13-12-2026: «antes» con la web de la auditoría, «después» con la de 032a-032g. Sin mapas
Leaflet ni elementos fijos (la barra inferior).

| Categoría | Antes | Después |
|---|---:|---:|
| Solapes | 21 | 11 |
| Cortados | 61 | 1 |
| Palabras partidas con guion | 438 | 65 |
| Repetidos | 240 | 223 |
| Táctiles (< 44 px; incluye enlaces en línea) | 1 928 | 1 677 |
| Contraste bajo AA | 1 | 2 |
| Desplazables sin pista | 8 | 0 (12 con `.desliza`) |
| Fuera de su contenedor | 0 | 28 |

Notas de lectura:
- Los táctiles restantes son sobre todo enlaces dentro de frases y listas de rarezas, que la nota de la spec deja fuera.
  «Repetidos» son nombres iguales en listas (un mismo lugar o especie en varias filas), no «Cerca de mí».
- «Fuera de su contenedor» son las migas con relleno y margen negativo de 032e (área de toque de 44 px sin mover el
  diseño); «contraste» es la «D» del pico de la barra anual, que el medidor lee sin resolver el `color-mix` y que mide
  bien `contraste.spec.ts` (≥ 4,5).
- La E2E `diseno.spec.ts` (8 rutas × 4 proyectos × claro y oscuro) y la de contraste dan 0 en lo que prohíbe la spec.
- Capturas «después» (390 px, oscuro): `despues/01-portada-ubicacion-denegada.png`, `02-luz-hoy.png`,
  `03-ficha-spot.png`, `04-via-lactea.png`, con las «antes» del mismo nombre en `antes/`.
