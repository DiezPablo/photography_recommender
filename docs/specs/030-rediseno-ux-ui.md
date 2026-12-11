# 030 — Rediseño de la interfaz: una sola forma de leer la nota, Luz con Noche y una ficha que decide

Estado: lista (Pablo encargó el rediseño completo y su implementación sin esperar visto bueno, 11-12-2026). 030a (tokens, temas y capas), 030b (componentes base) y 030c (navegación) 030d (mapa común y FiltroZona) y 030e (portada) y 030f (Luz · Hoy) hechas, y 030j (Fauna).
Modo: ambos
Situación del fotógrafo: una tarde · un finde · un viaje · un evento

## Problema
La web ha crecido spec a spec (004, 012, 013, 016, 027, 029, 028) y cada pantalla habla un idioma: la nota es
una cifra teñida de ámbar que en modo claro no llega al contraste mínimo, el cielo de «La Vía Láctea aquí» usa
✓ ~ ✗ como caracteres y verde/amarillo, la fila de días usa tintes, la ficha usa medidores de barra. En el móvil,
la barra inferior de Luz (Hoy, Calendario, Avisos, Método) esconde lo que más ha crecido, la noche: «La Vía Láctea
aquí» (`/luz/via-lactea`) y «Sobre un objeto» (`/luz/alinear`) solo se encuentran por enlaces sueltos. La ficha de
un spot apila catorce bloques (foto, datos, enlaces, «Hoy», siete días con tres paneles cada uno, plan, mapa,
galería, gráfico de meses, clima, fauna y dos listas de eventos) y lo que decide queda por debajo de lo que
informa. Fauna abre en un mapa que necesita JavaScript, y sus «Cerca de mí» y «Este finde» no funcionan sin él
(contra la 0014). Para la visión («dime cuándo tienes tiempo y te digo adónde ir») sobra ruido y falta orden.

## Cómo se ha auditado
- **Sin captura revisada**: el permiso de esta sesión deniega leer `capturas/` y no se ha rodeado. La auditoría
  sale del código (`src/app`, `src/features`, `src/ui`, `src/estilos`), de los e2e y de calcular el contraste de
  los tokens de `01-tokens.css` (WCAG 2.1, fórmula de luminancia relativa). Cada problema cita la captura donde
  debería verse (`capturas/antes/<ruta>__<movil|escritorio>__<claro|noche>.png`) para que el PR 030a las compare
  y corrija lo que no cuadre. Las capturas de «después» van en `capturas/despues/` con los mismos nombres.

## Problemas por pantalla
Severidad: **A** rompe un principio (0014, AA, información justa) · **B** cuesta decidir · **C** pulido.

### Toda la web (cabecera, barra inferior, pie, tema)
| # | Sev. | Problema | Dónde (código · captura) |
|---|---|---|---|
| G1 | A | La navegación es un componente cliente que lee `useSearchParams` dentro de `<Suspense fallback={null}>`. En las páginas estáticas, Next aplaza ese árbol al navegador: **sin JS no hay conmutador Luz/Fauna, ni menú, ni barra inferior** (lo usa Fauna para `?modo=aqui|finde`). Ningún e2e lo prueba sin JS. | `ui/Navegacion.tsx`, `app/layout.tsx` · todas `__movil__*` |
| G2 | A | Luz en el móvil: Hoy · Calendario · Avisos · Método. «La Vía Láctea aquí» y «Sobre un objeto» no están en la barra; Método (consulta) ocupa un hueco de uso diario. | `Navegacion.tsx` (`LUZ`) · `luz-dia-0-*__movil__*` |
| G3 | B | Fauna en el móvil: Mapa · Cerca · Finde · Hides · Rarezas. «Cerca» y «Finde» son dos maneras de decir «cuándo» y deberían ser una pantalla; Calendario (berrea, grullas) y Normas no están. | `Navegacion.tsx` (`FAUNA`) · `fauna*__movil__*` |
| G4 | A | El «modo noche» es un tema oscuro con blanco y ámbar intensos: en el campo de noche deslumbra. No hay modo rojo. Sin JS el conmutador no sale (`if (!hidratado) return null`). | `ui/ModoNoche.tsx` · `*__noche.png` |
| G5 | A | Escala de la nota en claro: la cifra «Buena» sale a 2,8:1, «Regular» a 2,2:1 y «Floja» a 3,1:1 (mezcla al 84 % con la tinta); la palabra de la calificación (`.cal`) va en el color puro: «Buena» 2,1:1, «Regular» 1,7:1. Por debajo de 4,5:1 (texto) y de 3:1 (cifra grande). En oscuro, `--n-floja` 2,6:1 y `--n-regular` 3,7:1. | `01-tokens.css`, `02-base.css` (`.cifra`, `.cal`) · `luz-dia-0-atardecer__*__claro`, `luz-spot-*__claro` |
| G6 | B | Cuatro lenguajes para lo mismo: cifra teñida (ranking), medidor de barra (`.medidor`, bloque «Hoy» de la ficha), tintes de la fila de días (`nivel()` relativo al máximo de la fila), ✓ ~ – como caracteres en verde/amarillo/gris (`/luz/via-lactea`, «✓ Se ve muy bien»). La 027 ya prohibió caracteres ✓ ~ ✗ en el texto. | `Almanaque.tsx`, `features/vialactea/Vistas.tsx`, `app/luz/via-lactea/page.tsx` · `luz-via-lactea*` |
| G7 | C | Quince hojas de estilo y dos que «mandan sobre 01-11» (`12-diseno.css`, `13-carta.css`); clases heredadas de pantallas retiradas (`main.calendario.safaris.espana` en la ficha de fauna, `buscar plan alinear via-lactea` en la Vía Láctea); estilos en línea en la ficha. Cada cambio visual toca tres ficheros. | `src/estilos/*`, `app/fauna/lugar/[id]/page.tsx`, `app/luz/spot/[id]/page.tsx` |
| G8 | C | El pie repite el menú de los dos modos y una lista larga de fuentes, que ya están en `/fuentes`. | `app/layout.tsx` · `*__movil__*` (final) |

### Portada `/`
| # | Sev. | Problema | Captura |
|---|---|---|---|
| P1 | B | Lo primero es un formulario de cuatro campos (cuándo, dónde, qué, momento): hay que contestar antes de ver nada. La respuesta de hoy (`.portada-hoy`) queda debajo del pliegue en 390×844. | `inicio__movil__claro` |
| P2 | B | «Lo mejor de hoy» es el mejor momento de toda España, casi siempre lejos. «Hoy» repite atardecer y noche sin decir dónde estás. | `inicio__*` |
| P3 | C | «Más adelante» mezcla siete enlaces de cosas distintas (lo habitual, plan, tres fenómenos, calendario de fauna). | `inicio__*` |
| P4 | C | El texto blanco sobre la foto (`.portada-hoy-texto`) depende de la foto: sin control de contraste. | `inicio__*` |

### Luz · Hoy `/luz/dia/<d>/<m>`
| # | Sev. | Problema | Captura |
|---|---|---|---|
| L1 | B | El primer resultado sale dos veces: en `Destacado` (cifra enorme, foto) y como fila 01 del ranking. | `luz-dia-0-atardecer__movil__*` |
| L2 | B | Entre el selector y la lista hay seis bloques (enlace Vía Láctea solo en Noche, titular, aurora, destacado, «¿Otra fecha?», temporada): el ranking empieza tras dos pantallas en el móvil. | `luz-dia-0-*__movil__*` |
| L3 | B | «¿Otra fecha? Lo habitual de cada mes» va siempre al atardecer, aunque estés en Noche. | `luz-dia-0-astro__*` |
| L4 | B | La fila del ranking lleva todos los motivos unidos por puntos: dos o tres líneas por spot. | `luz-dia-0-*` |
| L5 | B | «Cerca de mí», comunidad, distancia y orden son cuatro controles sueltos (`.herramientas`), solo con JS; sin JS, un formulario dentro de `<noscript>` al final del bloque. | `luz-dia-0-*__movil__*` |
| L6 | C | El rótulo dice «12 de 340 spots con buena nota · previsión fiable»; la fiabilidad importa a 4-5 días, no hoy. | `luz-dia-0-*` |
| L7 | C | «Ranking · atardecer · hoy» como título de la lista: jerga interna. | `luz-dia-0-*` |

### Luz · Ficha de spot `/luz/spot/<id>`
Buena: `luz-spot-cascada-del-gollorio-10e6`; mala: `luz-spot-playa-de-aguadu-c1ba`.
| # | Sev. | Problema |
|---|---|---|
| F1 | A | Catorce bloques; el veredicto del momento por el que se llega (la tarjeta del fragmento `#d<d>-<m>`) está dentro de «Previsión día a día», no arriba. Arriba manda «Lo mejor de hoy», que puede ser otro momento. |
| F2 | B | El veredicto va en blanco sobre la foto (`.ficha-veredicto` en `.ficha-portada`): con una foto clara (playa) no se lee; sin foto, cambia la maqueta (`.sin-foto`). |
| F3 | B | «Hoy» (tres cifras con medidor) repite lo de la cabecera y de la tarjeta del día. |
| F4 | B | Cada día abre tres paneles de datos (sol, luna y oscuridad, Vía Láctea y meteo nocturna), capas de nubes, mareas y una nota al pie sobre el horizonte: material de consulta, no de decisión, siempre a la vista en el día 0. |
| F5 | B | El acceso (aparcamiento y minutos) va en la rejilla de datos junto a altitud y Bortle; «Cómo llegar», «Fotos en Google Maps», «Ruta en OSM», «La Vía Láctea aquí» y «Guardar sin conexión» en una sola línea de enlaces. |
| F6 | C | «Lo que fotografía la gente» con gráfico de meses y porcentajes de hora; «Previsión día a día · el desglose suma exactamente la nota» como título. |
| F7 | C | Fauna cerca, eventos de fauna cerca y eventos cerca: tres bloques al final que no ayudan a decidir este spot. |
| F8 | B | El mapa (Leaflet) sin JS es un hueco; la leyenda usa solo color (sol, puesta, Vía Láctea, vista). |

### Luz · Noche, Vía Láctea y Sobre un objeto
| # | Sev. | Problema | Captura |
|---|---|---|---|
| N1 | A | Sin entrada en la navegación (ver G2). Desde Noche solo hay «La Vía Láctea aquí →» encima del titular. | `luz-dia-0-astro__movil__*` |
| N2 | B | `/luz/via-lactea`: titular con caracteres ✓/~/✗, calendario de 365 casillas con verde/amarillo/gris y símbolos tipográficos; la línea de nubes por mes compite con el calendario. | `luz-via-lactea*` |
| N3 | B | `/luz/alinear`: formulario técnico (punto, altura, astro) sin ejemplo en la primera pantalla; no dice qué responde. | `luz-alinear*` |

### Luz · Calendario, habitual, eventos, avisos, método
| # | Sev. | Problema | Captura |
|---|---|---|---|
| C1 | B | El calendario del mes va por categorías (cielo, luego naturaleza por categorías), no por fecha: para saber qué hay este finde hay que leerlo entero. | `luz-calendario*` |
| C2 | C | Los puntos de categoría (`.punto-cat`) son solo color. | `luz-calendario*` |
| C3 | C | `luz-habitual*`: la cifra es un porcentaje con el mismo aspecto que la nota de 0-10; se confunden. | `luz-habitual*` |
| C4 | C | Avisos: tres párrafos antes del botón de suscribirse. | `luz-alertas*` |
| C5 | C | Método: texto largo sin índice. | `luz-metodo*` |

### Fauna
| # | Sev. | Problema | Captura |
|---|---|---|---|
| A1 | A | `/fauna` abre en la carta (cliente, Leaflet + bloques): sin JS no responde nada. «Cerca de mí» y «Este finde» son cliente puro con Open-Meteo en el navegador. | `fauna__movil__*` |
| A2 | B | Ficha de lugar: el veredicto es un recuento («23 especies frecuentes en diciembre»), no si merece ir; tres filas de eBird en jerga («listas en los últimos 7 días») antes de las especies. | `fauna-lugar*` |
| A3 | B | El botón principal de la ficha de lugar («Qué veo aquí un día concreto, con luz y tiempo →») lleva a la herramienta cliente. | `fauna-lugar*` |
| A4 | C | Hides, rarezas y normas sin relación visible con el lugar que estás viendo salvo bloques plegados al final. | `fauna-*` |

### Consulta y plan (`/buscar`, `/plan`)
| # | Sev. | Problema | Captura |
|---|---|---|---|
| B1 | B | `/buscar` repite el formulario entero arriba; las pestañas Luz/Fauna van debajo del formulario. | `buscar*` |
| B2 | C | `/plan`: cada día es una lista larga; el resumen del plan (qué día, dónde) no cabe en una pantalla. | `plan*` |

## Principios del rediseño
1. **Una pregunta por pantalla y la respuesta arriba.** En 390×844, la respuesta (lugar + veredicto + cuándo)
   cabe en la primera pantalla sin desplazar. Lo demás, debajo o plegado.
2. **Un solo lenguaje para valorar.** Toda valoración de Rasante (nota de luz, nota fija de noche, «lo habitual»,
   nivel del cielo, noche de Vía Láctea, fauna del mes) usa la misma **escala de cuatro peldaños** y, para los
   motivos, los mismos **tres estados**. Siempre forma + palabra + color; el color nunca va solo.
3. **Información justa** (0022-0023). Un bloque entra si ayuda a decidir **dónde ir o cuándo**. Lo que solo
   informa (capas de nubes, mareas, porcentajes de Commons, puntos del desglose) va a «Más datos», plegado.
4. **Sin JS y con mala cobertura** (0014). Todo lo que decide sale en el HTML del servidor; la navegación no
   depende de hidratar; los mapas son una mejora con alternativa en texto; ninguna pantalla de decisión pide
   datos a terceros desde el navegador.
5. **Móvil primero; en escritorio, lista + mapa.** Una columna en el móvil; en escritorio, la lista o la ficha a
   la izquierda y el mapa fijo a la derecha.
6. **Accesible de verdad.** AA en claro, oscuro y rojo (comprobado en un test), objetivos de 44 px, foco visible,
   `forced-colors` y lector de pantalla.
7. **Propio.** Ni textos ni maquetación de PhotoPills o PhotoTools+: sin tarjetas por factor, sin píldoras de
   color, sin «semáforos». Libro de campo: filetes finos, cifras en monoespaciada, tinta sobre papel.

## Arquitectura de información y navegación

### Cabecera (todas las páginas)
`[logo Rasante] [Luz | Fauna] ··· [Tema]` en 56 px. En escritorio (≥ 1000 px) se suma el menú del modo en la
misma línea. El conmutador Luz/Fauna es un `<nav>` de dos enlaces con `aria-current`. «Tema» es un `<details>`
(ver «Tema»). Sin buscador global (la consulta está en la portada y en `/buscar`).

### Luz: cuatro secciones
| Sección | Ruta | Qué responde | Contiene |
|---|---|---|---|
| **Hoy** | `/luz` → `/luz/dia/<d>/<m>` (proxy, 0029) | ¿Adónde voy en el próximo momento? | Selector Amanecer · Atardecer · Noche, fila de días, lista + mapa. Niebla, luna y «Todos» en la línea secundaria (0029). |
| **Noche** | `/luz/noche` (nueva, estática) | ¿Qué hago esta noche o en una noche sin luna? | Esta noche (top 3 de la nota de noche → `/luz/dia/0/astro`), la luna de esta noche, sitios para la noche (028c), **La Vía Láctea aquí** (`/luz/via-lactea`), **Sobre un objeto** (`/luz/alinear`), próximos eventos de cielo. |
| **Calendario** | `/luz/calendario` | ¿Qué viene y cuándo? | Agenda del mes por fecha (cielo y paisaje), «Lo habitual de cada mes». |
| **Más** | `/luz/mas` (nueva, estática) | — | Avisos en tu calendario, Lo habitual de cada mes, Plan de varios días, Cómo se puntúa, Fuentes, Guardar para sin conexión. |

- Noche **no** es un modo (0032): es una sección de Luz que reúne lo nocturno. El momento «Noche» del selector
  de Hoy sigue igual (0029) y Noche enlaza a él.
- Activa: Hoy en `/luz`, `/luz/dia/*` (salvo `astro`) y `/luz/spot/*` llegando de Hoy; Noche en `/luz/noche`,
  `/luz/dia/*/astro`, `/luz/via-lactea`, `/luz/alinear`; Calendario en `/luz/calendario`, `/luz/evento/*`,
  `/luz/habitual/*`; Más en `/luz/mas`, `/luz/alertas`, `/luz/metodo`. La ficha de spot marca la sección por su
  migas, no por la barra (sin estado en la URL: la barra marca Hoy).

### Fauna: cuatro secciones
| Sección | Ruta | Qué responde | Contiene |
|---|---|---|---|
| **Dónde ir** | `/fauna` (pasa a ser lista del servidor) | ¿A qué lugar voy hoy, el finde o este mes? | Selector **Hoy · Este finde · Este mes** (enlaces `?cuando=hoy|finde|mes`), comunidad (GET) o «Cerca de mí» (JS), lista de lugares + mapa, fenómenos en temporada. |
| **Mapa** | `/fauna/carta` (la carta, con sus parámetros) | ¿Dónde se ve esta especie este mes? | La carta por cuadrícula actual. |
| **Calendario** | `/fauna/calendario` | ¿Cuándo es la berrea, las grullas…? | Fenómenos por fecha; ficha de evento. |
| **Más** | `/fauna/mas` (nueva) | — | Hides, Rarezas de la semana, Normas, «Qué veo aquí un día» (la herramienta cliente, en `/fauna/aqui`), Fuentes. |

- Redirecciones (308, en `next.config.ts` o en la página): `/fauna?especie=…|mes=…` → `/fauna/carta?…`;
  `/fauna?modo=aqui&lat=…` y `/fauna?lat=…|zona=…` → `/fauna/aqui?…`; `/fauna?modo=finde` →
  `/fauna?cuando=finde`; `/fauna?modo=donde` → `/fauna/carta`. Hoy `/fauna/carta` redirige a `/fauna`: se invierte.
- Con las secciones en el **path**, la navegación solo necesita `usePathname` (sin `useSearchParams`) y sale en el
  HTML estático: arregla G1.

### Barra inferior (móvil, < 1000 px)
Cuatro accesos por modo, iconos de 22 px con su nombre debajo, 64 px de alto + `safe-area-inset-bottom`, fondo
`--superficie` opaco (sin `backdrop-filter`: coste en móviles modestos y contraste variable). Activo: icono
relleno, texto en peso 700 y raya superior de 3 px en `--texto` (no solo color). En la portada y en `/fuentes`,
`/buscar` y `/plan` (comunes) no hay barra: el conmutador basta.
- Luz: Hoy (sol a ras de horizonte) · Noche (luna creciente con estrella) · Calendario · Más (tres puntos).
- Fauna: Dónde ir (marcador) · Mapa (carta) · Calendario · Más.

### Menú de escritorio (≥ 1000 px)
Las cuatro secciones como enlaces de texto en la cabecera; «Más» es un `<details>` con su lista (sin JS). La
página `/luz/mas` existe igual para el móvil y para enlazar.

### Pie
Una línea: «Rasante · dónde ir a fotografiar naturaleza en España · sin cuentas ni publicidad» y tres enlaces:
Fuentes y licencias · Cómo se puntúa · Avisos. Fuera el doble menú y la lista de fuentes (están en `/fuentes`).
En el móvil, el pie deja 64 px + `safe-area` libres para la barra.

### Navegación sin JS (G1)
`Navegacion.tsx` sigue siendo cliente (necesita la ruta), pero solo con `usePathname`, que Next resuelve en el
prerender; se quita el `Suspense fallback={null}` del layout o se pone de respaldo la barra sin marca activa.
Criterio: el HTML de `/luz/calendario` y de `/fauna/hides` servido sin JS contiene `.barra-inferior` y `.mundos`
con el `aria-current` correcto.

## Portada `/`: «¿Cuándo tienes tiempo?» respondida de entrada
La visión pide la pregunta; el fotógrafo quiere la respuesta. La portada **mantiene la pregunta como titular y
contesta «Hoy» sin que haya que elegir**:

Móvil, de arriba abajo:
1. `h1` «¿Cuándo tienes tiempo?» (sección 1,75 rem, no el titular gigante actual) y una fila de **cuatro
   pastillas-enlace** (`nav.cuando`, 44 px, desplazables si no caben, sin JS): **Hoy** (activa por defecto, con
   `aria-current`) · **Este finde** · **Otra fecha** · **Varios días**. Hoy y Este finde llevan a la propia portada
   con `?cuando=finde` (la portada pasa a dinámica ligera o se generan dos variantes estáticas: `/` y
   `/?cuando=finde` vía `/finde` interna, a elegir en 030e; preferencia: dos rutas estáticas). Otra fecha →
   `/buscar` (el formulario completo). Varios días → `/plan`.
2. **Respuesta de luz** (`TarjetaPlan`): el próximo momento de hoy (misma regla que el proxy) con el mejor spot
   **de tu comunidad o cerca de ti** si se sabe (cookie `rasante_ccaa` que pone el formulario de comunidad de
   `/buscar` y `/luz`; con JS, la ubicación guardada), si no, de toda España y lo dice: «en toda España · elige tu
   zona». Cifra con escala, nombre, «Atardecer · 18:02 · Asturias», un motivo. Foto en miniatura 72 px a la
   derecha, no de fondo (arregla P4). Debajo, «Ver los 20 mejores →» a `/luz/dia/0/<m>`.
3. **Respuesta de fauna**: el lugar con más especies frecuentes este mes en tu zona (o el fenómeno en temporada
   más cercano), con su escala de fauna y «→ Dónde ir en fauna».
4. **Esta noche** en una línea: «Luna al 12 % · buena noche para la Vía Láctea en sitios oscuros → Noche» (o
   «Luna llena: noche para paisaje nocturno con luna»). Solo si aporta.
5. **En temporada** (máximo tres): fenómenos y eventos de cielo de las próximas dos semanas, una línea cada uno.
6. «Elige tu zona»: formulario GET de comunidad (sin JS) + «Cerca de mí» (con JS).

Con `cuando=finde`: lo mismo con el sábado y el domingo (si entran en la previsión; si no, «lo habitual» del mes
y lo dice). Escritorio: columna de 620 px + a la derecha el mapa de los planes de la respuesta.
Se elimina el formulario de cuatro campos de la portada (sigue en `/buscar`).

## Sistema visual

### Tokens de color (tres temas)
Los nombres viejos se mantienen como alias un PR (030a) y se borran en 030k. Contraste medido sobre `--fondo`, `--superficie` y
`--superficie-2` (los tres fondos donde puede ir texto).

| Token | Claro | Oscuro | Rojo | Uso | Contraste mín. |
|---|---|---|---|---|---|
| `--fondo` | `#fcfcfa` | `#151816` | `#000000` | Papel | — |
| `--superficie` | `#ffffff` | `#1b1f1c` | `#0d0100` | Tarjetas, barra | — |
| `--superficie-2` | `#f1f1ec` | `#232825` | `#1a0402` | Bandas, activo | — |
| `--borde` | `#d6d8d2` | `#343a36` | `#3a0d08` | Filetes decorativos | — |
| `--borde-control` | `#868b85` | `#6b736d` | `#c23524` | Bordes de controles | ≥ 3:1 |
| `--texto` | `#1f2420` | `#e9ebe6` | `#ff4a36` | Tinta | ≥ 6:1 |
| `--texto-2` | `#4d544e` | `#bfc4bd` | `#e03e2b` | Secundaria | ≥ 4,5:1 |
| `--texto-3` | `#5f6660` | `#9aa198` | `#e03e2b` | Notas al pie | ≥ 4,5:1 |
| `--nivel-4` | `#8a4500` | `#f3b642` | `#ff4a36` | Excelente / muy bien | ≥ 4,5:1 |
| `--nivel-3` | `#965c00` | `#d99a3a` | `#ff4a36` | Buena / bien | ≥ 4,5:1 |
| `--nivel-2` | `#7d6a45` | `#bfa67a` | `#e03e2b` | Regular | ≥ 4,5:1 |
| `--nivel-1` | `#6b6f6a` | `#9aa198` | `#e03e2b` | Floja / mal | ≥ 4,5:1 |
| `--estado-bien` | `#2c7a4b` | `#5fc48a` | `#ff4a36` | Icono ✓ | ≥ 4,5:1 |
| `--estado-mal` | `#ab4f39` | `#e58a72` | `#ff4a36` | Icono ✗ | ≥ 4,5:1 |
| `--estado-regular` | `#4d544e` | `#bfc4bd` | `#e03e2b` | Icono ~ | ≥ 4,5:1 |
| `--fauna` | `#a3105f` | `#ea5aa3` | `#ff4a36` | Lo de fauna | ≥ 4,5:1 |
| `--sol` | `#a85a00` | `#f0a04a` | `#ff4a36` | Sol (líneas, iconos) | ≥ 3:1 |
| `--luna` | `#4f5d7a` | `#a9b7d6` | `#e03e2b` | Luna | ≥ 3:1 |
| `--vl` | `#5a3fa3` | `#a98bf0` | `#e03e2b` | Vía Láctea | ≥ 3:1 |
| `--aviso` | `#8a5a00` | `#f0b75a` | `#ff4a36` | Borde e icono de avisos | ≥ 4,5:1 |
| `--foco` | `#1f5fbf` | `#8fb8ff` | `#ff4a36` | Anillo de foco | ≥ 3:1 |

- La escala de nivel es **una sola tinta en cuatro luminosidades** (ámbar oscuro → gris): legible con
  protanopía, deuteranopía y tritanopía porque lo que cambia es la luminosidad, y redundante con la forma.
- Fuera los tintes de fondo por nivel (`--tinte-buena`, `--tinte-regular`) y `--mezcla-nota`: la cifra se pinta
  con el token de su nivel, que ya cumple 4,5:1.
- Las categorías de eventos (`--c-flora`, `--c-otono`, `--c-paisaje`, `--c-agua`, `--c-nieve`) quedan solo para
  bordes e iconos y siempre con su icono y su nombre (arregla C2).
- **Tema rojo**: fondo negro, todo en rojo (ningún píxel blanco, azul o verde). Fotos con
  `filter: grayscale(1) brightness(.55) sepia(1) hue-rotate(-50deg) saturate(4)` y mapas con
  `--mapa-filtro: grayscale(1) invert(1) brightness(.5) sepia(1) hue-rotate(-50deg) saturate(5)`. Los niveles se
  distinguen solo por forma y palabra (el color es el mismo), que ya es la regla.

### Tema
- Cuatro valores: **Automático** (sigue al sistema, claro u oscuro) · Claro · Oscuro · **Rojo (noche de campo)**.
- `ui/Tema.tsx` sustituye a `ModoNoche.tsx`: un `<details class="tema">` en la cabecera con un icono (media luna)
  y un `<fieldset>` de cuatro `<input type="radio" name="tema">`. **Sin JS**, el CSS aplica el tema con
  `:root:has(.tema input[value="rojo"]:checked)` (y lo mismo para claro y oscuro): funciona en la página actual
  sin recordarse. **Con JS**, el cambio se guarda en `localStorage("tema")` y el script del `<head>` lo pone en
  `data-tema` antes de pintar (como hoy), marcando el radio.
- `theme-color` del `viewport`: `#000000` con tema rojo (lo pone el script).

### Tipografía
Archivo (eje `wdth`) para todo y IBM Plex Mono para horas, distancias y valores. Escala (rem, móvil → escritorio):
| Token | Tamaño | Uso |
|---|---|---|
| `--t-titulo` | `clamp(1.75rem, 6vw, 2.6rem)`, `wdth` 75, 700 | `h1` de página (antes llegaba a 3,4 rem) |
| `--t-seccion` | 1,25 rem, 650 | `h2` |
| `--t-cuerpo` | 1 rem / 1,5 | Texto |
| `--t-pequeno` | 0,875 rem / 1,4 | Metas, notas (mínimo para texto; nada por debajo de 0,8 rem) |
| `--t-rotulo` | 0,75 rem, versalitas, `letter-spacing: .06em`, 650 | Rótulos (`.rotulo`) |
| `--t-cifra` | 1,75 rem / `grande` 2,75 rem / `enorme` `clamp(3.5rem, 11vw, 5rem)`, `wdth` 72, 700, `tabular-nums` | Cifra |

### Espacios, radios, sombras, movimiento
- Espacios en una escala de 4 px: `--e-1` 4, `--e-2` 8, `--e-3` 12, `--e-4` 16, `--e-5` 24, `--e-6` 32, `--e-7` 48.
  Margen lateral móvil 16 px; columna de lectura 620 px; ancho máximo 1240 px.
- Radios: `--radio-s` 2 px (casillas), `--radio` 4 px (tarjetas, botones), `--radio-pastilla` 999 px (solo las
  pastillas de «¿cuándo?» y del selector de momento).
- Sombras: ninguna en reposo; `--sombra-alta` solo en lo que flota (menú «Más», tema, mapa a pantalla completa).
- Movimiento: ninguno salvo el foco; `prefers-reduced-motion` anula `scroll-behavior: smooth`.
- Objetivos táctiles ≥ 44×44 px (los enlaces en línea de texto, ≥ 24 px de alto); foco: `outline: 2px solid
  var(--foco); outline-offset: 2px` en todo lo enfocable.

### Iconos
`ui/Iconos.tsx`, trazo 1,8 px, `currentColor`, 16/20/22 px, `aria-hidden="true"` y `focusable="false"`. Se añaden:
`IconoMas` (tres puntos), `IconoNocheSeccion` (luna creciente y estrella), `IconoAviso` (triángulo),
`IconoProtegido` (hoja dentro de un escudo), `IconoNada` (raya), `IconoTema` (media luna partida). Los iconos de
momento (`IconoAmanecer`, `IconoAtardecer`, `IconoNoche`) son los únicos que representan un momento en toda la web.

### Hojas de estilo
Se reordenan en capas (`@layer tokens, base, componentes, pantallas, utilidades`), una hoja por componente o
pantalla nueva en `src/estilos/` con prefijo numérico. `12-diseno.css` y `13-carta.css` dejan de «mandar»: lo
que sigue vivo pasa a su capa; lo muerto se poda (método de `sistema.md`, «Cómo podar»). Sin estilos en línea en
las páginas (salvo anchos calculados de barras, con `--ancho` en `style`).

## Componentes
Todos de servidor salvo donde se diga. Nombre, fichero, anatomía, estados y accesibilidad.

### 1. `Escala` (nuevo, `ui/Escala.tsx`) — el lenguaje común
- Entrada: `nivel: 1|2|3|4`, `texto` («Excelente», «Buena», «Regular», «Floja»; o «Muy bien», «Bien»,
  «Regular», «Mal» para el cielo; o los de fauna), `tam: "s"|"m"`.
- Forma: **cuatro barras verticales de alturas crecientes** (como una escalera: 6, 9, 12, 15 px en `m`), las
  `nivel` primeras rellenas con `--nivel-<n>`, las demás solo con borde `--borde-control` de 1 px. Al lado, la
  palabra en `--t-pequeno`, color `--nivel-<n>`. En `s` (filas densas) solo las barras, con la palabra en `.sr`.
- `role="img"` y `aria-label="Buena (3 de 4)"`. En `forced-colors`, rellenas con `CanvasText` y vacías con borde.
- Correspondencias (una tabla en `features/escala.ts`, que importan todas las pantallas):

| Valoración | 4 | 3 | 2 | 1 |
|---|---|---|---|---|
| Nota de luz y nota fija de noche (0-10) | ≥ 8 Excelente | ≥ 6,5 Buena | ≥ 4,5 Regular | < 4,5 Floja |
| «Lo habitual» (días buenos del mes) | ≥ 60 % | ≥ 40 % | ≥ 20 % | < 20 % |
| Cielo de «La Vía Láctea aquí» (029) | Muy bien | Bien | Regular | Mal |
| Fauna de un lugar en el mes (especies frecuentes, cuantiles de su catálogo) | cuartil 4 | 3 | 2 | 1 |
| Fila de días (spots ≥ 8 ese día, relativo al máximo de la semana) | > 60 % | > 25 % | > 0 | 0 |

  Los umbrales de la nota son los de `calificacion()` (no cambian). Los de «lo habitual» y fauna se fijan en el
  PR que los use, se anotan en `docs/modelos.md` y no mueven ningún orden.

### 2. `Cifra` (rehecho, `ui/Cifra.tsx`)
- La cifra (una decimal, coma española: «7,8») en `--nivel-<n>`, `--t-cifra`. Al lado o debajo, `Escala`.
  Variantes: `fila` (cifra 1,75 rem + escala `s`), `tarjeta` (2,75 rem + escala `m` con palabra), `veredicto`
  (enorme + escala `m` + palabra).
- `aria-label` del conjunto: «Nota 7,8 de 10, buena». Se quita el `title` (no llega al tacto).
- «Lo habitual» usa la misma pieza con **«62 %»** y la palabra «días buenos» debajo (arregla C3): la unidad la
  distingue de la nota.
- La coma decimal es un cambio de lectura (hoy «7.8»): `toLocaleString("es-ES", { minimumFractionDigits: 1 })`.

### 3. `Estado` (iconos ✓ / ~ / ✗ / –) y `ListaPorQue`
- Los tres de la 0030 (`IconoBien`, `IconoRegular`, `IconoMal`) y uno más, `IconoNada` (raya horizontal), para
  «sin noche útil» en los calendarios. Formas distintas, color de `--estado-*`, texto oculto «A favor»,
  «Regular», «En contra», «Sin noche útil».
- `ListaPorQue` (`features/spots/componentes/PorQue.tsx`, extraído de `Desglose`): la lista de 027d tal cual
  (orden ✗, ~, ✓; nombre; valor en monoespaciada a la derecha; recuento visible). La usan la tarjeta de luz, la
  nota fija de noche (028c) y el titular de «La Vía Láctea aquí» (sus motivos pasan de caracteres a esta lista).

### 4. `SelectorMomento` (ajuste)
- Tres pastillas (Amanecer · Atardecer · Noche) con icono de momento + nombre; activa con fondo `--texto`, texto
  `--fondo` e icono relleno (no solo color: inversión completa + `aria-current`). Debajo, la línea secundaria de
  0029 sin cambios de contenido.
- La fila de días (`Almanaque`) usa `Escala tam="s"` en cada celda en lugar del tinte y mantiene la cifra (nº de
  spots ≥ 8). Celda activa: borde de 2 px `--texto`.

### 5. `FilaSpot` (ranking de Luz) — una fila, tres líneas como mucho
```
01  7,8 ▂▄▆█  Mirador de la Peña Furada            [foto 56]
              Atardecer 18:02 · 34 km · Asturias
              Cielo despejado hacia el oeste
```
- Rejilla `2ch 64px 1fr 56px`, alto mínimo 72 px, filete inferior `--borde`. Toda la fila es un enlace a
  `/luz/spot/<id>#d<d>-<m>`.
- Línea 2 en `--texto-2`, horas y km en monoespaciada: momento (solo en «Todos»), hora, distancia (si hay
  ubicación o comunidad), provincia. Marca «previsión dudosa» con `IconoAviso` + texto, no un color.
- Línea 3: **un** motivo (el primero de `motivos`), una línea con `text-overflow: ellipsis` (arregla L4).
- `data-spot` como hoy (027b). Sitios sin previsión (028c): misma fila con la cifra en contorno («nota fija») y
  sin hora.

### 6. `FiltroZona` (nuevo, `features/consulta/FiltroZona.tsx`, isla cliente con respaldo)
Una sola línea encima de la lista: **«En toda España ▾»**. Sin JS es un `<form method="get">` con el `<select>`
de comunidad y un botón «Ver» que lleva a `/buscar` (027b) y pone la cookie `rasante_ccaa` por la respuesta del
proxy de `/luz`; con JS, el `<select>` filtra en el sitio y aparece «Cerca de mí» y, con ubicación, «a 25 · 50 ·
100 km» como tres pastillas y «Ordenar: nota | cercanía». Sustituye a `.herramientas` y al `<noscript>` del final
(arregla L5). El resumen («14 spots a menos de 50 km, de mejor a peor nota») queda debajo, `aria-live`.

### 7. `Mapa` (envoltorio de `useMapaBase`)
- Marcadores: círculo de 26 px con **el número de la fila** dentro (01, 02…), relleno `--nivel-<n>` y número en
  `--fondo`; sitios sin previsión, círculo hueco con borde de 2 px y número en `--texto`; el seleccionado, anillo
  de 3 px `--foco`. Así la lista y el mapa se cruzan por el número, no por el color.
- Ficha: el punto, y las líneas de sol (continua `--sol`), puesta (discontinua larga `--sol`), Vía Láctea
  (punteada `--vl`) y vista (discontinua corta `--texto-2`): **cada una con su trazo**, y la leyenda dibuja el
  trazo, no un cuadrado de color (arregla F8).
- **Sin JS**: en su lugar, un bloque `.mapa-sin-js` (mismo alto reservado, 240 px en móvil) con las coordenadas
  («43,512 N · 5,873 O»), «Abrir en OpenStreetMap ↗» y «Cómo llegar ↗». Con JS, Leaflet lo sustituye. Las
  teselas no se piden hasta que el mapa entra en la vista (`IntersectionObserver`), para ahorrar datos.
- Escritorio (≥ 1000 px): en `/luz/dia/*`, `/fauna` y `/luz/noche`, mapa fijo a la derecha (como hoy) que sigue al
  filtro (027b). En móvil, el mapa va **después** de la lista, plegable («Ver en el mapa», `<details>` abierto en
  escritorio), para que la lista sea lo primero.

### 8. `Veredicto` (cabecera de ficha, nuevo `ui/Veredicto.tsx`)
Sin foto de fondo. De arriba abajo:
1. Migas: «← Atardecer de hoy» (vuelve a la vista de la que se viene si llega `?desde=` en el enlace del ranking;
   si no, «← Hoy») · provincia.
2. Rótulo «Mirador · Asturias» y `h1` con el nombre; a la derecha, miniatura de 72 px de la foto si la hay,
   enlazada a `#fotos`.
3. Caja del veredicto (`--superficie`, filete de 2 px `--texto` arriba): `Cifra` variante `veredicto` + «**Atardecer
   de hoy**» + «Mejor momento **17:58–18:21**» + «Previsión de las 06:40». El momento es el del fragmento de
   llegada (`#d<d>-<m>`), leído en el servidor no se puede: se pinta el **mejor de hoy** en el HTML y un script
   mínimo (el `AbrirFragmento` actual) cambia la caja al del fragmento si hay JS. Sin JS manda el fragmento, que
   desplaza a la tarjeta del día (027a). Alternativa limpia: el ranking enlaza `?m=<m>&d=<d>#d<d>-<m>` y la ficha
   (ISR) no puede leer `searchParams` sin volverse dinámica: **se descarta**; se queda el script.
4. `ListaPorQue` del mismo momento (primeros tres factores; «Ver los 7 motivos» plegado si hay más de tres).
Fauna usa la misma pieza: cifra = escala de fauna del mes, «En diciembre: grullas, avutardas… (12 especies
frecuentes)», mejor franja («Al amanecer y al atardecer»), lista de motivos (especies frecuentes, fenómeno en
temporada, actividad reciente en eBird en lenguaje llano: «visitado esta semana»).

### 9. `TiraDias` (nuevo, ficha de spot) — «Otros días y momentos»
Tabla de 3 filas (Amanecer, Atardecer, Noche) × hasta 7 columnas (Hoy, Mañ, Vie…). Cada celda: la cifra pequeña
y `Escala s`, enlace a `#d<d>-<m>`; sin nota, «·» con `aria-label` «sin previsión». `<table>` real con `<th
scope>`, desplazable en horizontal **dentro** de su caja si no cabe (390 px: caben 6 columnas de 52 px).
Sustituye al bloque «Hoy» (F3) y a los resúmenes `mini-notas` de los `<details>` de cada día.

### 10. `Aviso` (nuevo, `ui/Aviso.tsx`)
Bloque con borde izquierdo de 3 px y un icono propio por tipo, texto en `--texto`:
| Tipo | Icono | Ejemplos |
|---|---|---|
| `atencion` | triángulo (`--aviso`) | «A 4-5 días: puede cambiar» (fiabilidad baja), «Previsión dudosa: los modelos no coinciden», aurora posible |
| `protegido` | hoja en escudo (`--estado-bien`) | 028d: «Está en el Parque Natural de Redes: consulta las normas de acceso nocturno» |
| `info` | «i» (`--texto-2`) | «Sin previsión del tiempo: es lo que da de sí el sitio», «Datos de hace 9 h» |
`role="note"`; nunca `role="alert"` (no son urgentes). Sustituye a `.aviso`, `.fiabilidad`, `.dudosa`,
`AvisoAurora` (su contenido no cambia) y a las notas de 028c/028d.

### 11. `CalendarioNoches` (nuevo, `ui/CalendarioNoches.tsx`)
El calendario ✓/~/– común a `/luz/via-lactea` (029), las noches de `/luz/alinear` (026) y la Vía Láctea del
calendario de Luz.
- Un mes = rejilla de 7 columnas (L a D, la semana empieza en lunes), casillas de 40×44 px en móvil (390 px caben
  7 × 44 con 16 px de margen), número del día arriba a la izquierda y el icono de estado de 16 px centrado
  (✓ buena, ~ corta, – nada). Fondo de la casilla: buena `--superficie-2` con borde `--nivel-3`; corta `--fondo`
  con borde `--borde-control`; nada `--fondo` sin borde y número en `--texto-3`. Hoy: anillo de 2 px `--texto`.
- Cada casilla es un enlace (si hay detalle) con `aria-label` «sábado 13 de junio: noche buena, 3 h 10 min útiles».
- Encima, la leyenda con los tres iconos y su palabra. Debajo de cada mes, la línea de nubes de 029 en
  `--t-pequeno` («7 de cada 10 noches de junio suelen estar despejadas»).
- Meses sin noches útiles seguidos: un solo bloque «De noviembre a enero el núcleo no sale de noche» en lugar de
  sus rejillas (029, pendiente de diseño: resuelto así).
- En móvil se ven **tres meses** y «Ver los 12 meses» (`<details>`); en escritorio, los doce en rejilla de 3 o 4.

### 12. Calendario del mes (`/luz/calendario`): `Agenda`
Lista por fecha, agrupada por semanas («Esta semana», «Del 15 al 21», …): cada evento en una fila: fecha en
monoespaciada («sáb 13»), icono de categoría + nombre («Gemínidas, máximo»), una línea de por qué importa y
«Dónde verlo →» (015). Los eventos de varios días (otoño, berrea) aparecen en la semana en que empiezan y en una
banda «En temporada todo el mes» arriba. Navegación de meses: «← noviembre · enero →».

### 13. `TarjetaSeccion` (para Noche y Más)
Enlace-bloque con icono de 22 px, título (`--t-seccion`) y una línea de qué responde. 72 px de alto mínimo.

### 14. Estados vacíos y de error (texto final en «Microcopia»)
| Caso | Componente | Qué se ve |
|---|---|---|
| Sin informe publicado | Hoy, portada | `Aviso info`: «Aún no hay previsión publicada. Mientras, mira lo habitual de cada mes.» + enlace. Sin selector ni fila de días. |
| Informe con más de 8 h (0025) | Hoy, ficha | `Aviso info` «Datos de las 06:40 de ayer: la previsión de hoy aún no ha llegado». |
| Ningún spot ese día y momento | Hoy | «Sin previsión de atardecer para el viernes 13. Prueba otro día o mira lo habitual de diciembre.» |
| Filtro sin resultados | Hoy, Fauna | «Ningún spot a menos de 25 km con nota. Amplía a 50 km.» (el enlace amplía) |
| Ubicación denegada | FiltroZona | «No tenemos tu ubicación. Elige tu comunidad.» y el `<select>` con el foco |
| Sin conexión (service worker, página no guardada) | global | Página `/sin-conexion`: «Sin cobertura. Estas son las fichas que guardaste:» y la lista local |
| Sin JS en un mapa | Mapa | Bloque `.mapa-sin-js` (ver 7) |
| Sitio sin previsión | Ficha | Veredicto con la nota fija (noche) o «lo habitual» (paisaje) y `Aviso info` |
| Fuera de España (VL, alinear) | Formulario | `Aviso atencion` «Ese punto está fuera de España: Rasante solo calcula aquí.» |
| 404 | `not-found.tsx` | «Ese lugar no está en Rasante.» + Hoy (Luz) y Dónde ir (Fauna) |

## Pantallas rediseñadas

### Luz · Hoy (`/luz/dia/<d>/<m>`)
Móvil, en este orden (arregla L1, L2, L6, L7):
1. `nav.momentos` (027a): selector, línea secundaria, fila de días.
2. `h1` «Atardecer, hoy» y, en `--texto-2`, una línea: «Jueves 11 dic · 12 spots excelentes». La fiabilidad solo
   si no es alta, como `Aviso atencion` (L6).
3. `AvisoAurora` (si toca), como `Aviso`.
4. `FiltroZona`.
5. `h2.sr` «Dónde ir» y la lista: **la fila 01 es la destacada**, con la foto a ancho completo (16:9, 200 px de
   alto máx.) encima de su fila y el crédito debajo; desaparece `Destacado` (L1). Luego las demás filas (20 en el
   HTML, «Ver más» con JS).
6. «Ver en el mapa» (plegable en móvil).
7. Una línea: «¿Otro mes? Lo habitual de <mes> al <momento activo> →» (L3: respeta el momento).
- Fuera de esta pantalla: `Temporada` (va a Calendario y a la portada) y el enlace «La Vía Láctea aquí →» de
  Noche (va a la sección Noche y queda en la línea de Noche como «Vía Láctea aquí»).
- Escritorio: columna izquierda de 620 px con 1-7; mapa fijo a la derecha, alto `100vh − cabecera`, que resalta
  la fila bajo el ratón o el foco (`data-spot`).

### Luz · Ficha de spot (`/luz/spot/<id>`)
Orden único, móvil y escritorio (arregla F1-F8). En escritorio, dos columnas: izquierda 1-5 y 9; derecha fija
6-8.
1. **Veredicto** (componente 8): nombre, cifra, momento, mejor momento, previsión, tres motivos.
2. **Otros días y momentos** (`TiraDias`).
3. **Acceso** (`h2` «Cómo se llega»): «Aparcamiento a 350 m · 6 min andando» (023) en `--t-cuerpo`, y dos
   botones de 44 px: «Cómo llegar ↗» (Google Maps) y «Ruta en OpenStreetMap ↗». Si el spot tiene `SelloDron` o
   `Aviso protegido`, aquí.
4. **La noche aquí** (si el spot tiene marca de noche o es de cielo oscuro): Bortle en lenguaje llano con `Escala`
   del cielo («Cielo bueno · Bortle ≈ 3») y dos `TarjetaSeccion`: «La Vía Láctea aquí» y «Sobre un objeto», con
   las URLs de 028c/029.
5. **Previsión de cada día** (`section.dias`, plegada por días como hoy, **sin** los paneles de datos): cada
   `Desglose` con su `id="d<d>-<m>"` (027a, intacto), su `ListaPorQue` y «Ver en puntos». Los paneles de sol, luna,
   Vía Láctea y capas de nubes pasan a «Más datos de este día» (`<details>` dentro del día).
6. **Mapa** con las líneas (componente 7).
7. **Fotos** (`id="fotos"`): galería de Commons, 2 columnas en móvil, con crédito; «Fotos en Google Maps ↗» aquí.
8. **Más datos del sitio** (`<details>`): altitud, cielo (zona, SQM), Starlight, vista, fuente, «En Commons: N
   fotos de N autores», meses más fotografiados (el gráfico, sin porcentajes de hora), mareas del día, clima del
   mes (`ClimaSpot`).
9. **Cerca** (`<details>`, cerrado): fauna cerca y eventos cerca en una sola lista (F7).
- «Guardar para sin conexión» pasa a un botón pequeño junto al nombre (icono de descarga + «Guardar»).
- Ficha de **sitio sin previsión** (028a/c/e, `FichaSitio`): mismo orden; en 1, la nota fija de noche (escala con
  la cifra en contorno y `Aviso info` «Sin previsión del tiempo») o, en paisaje, «lo habitual» del mes; sin 2 ni
  5; 4 con «Noche en este sitio» (028c) y el aviso de 028d.

### Luz · Noche (`/luz/noche`, nueva)
1. `h1` «Noche» y una línea: «Luna al 12 %, sale a las 05:40 · noche cerrada de 19:10 a 06:20» (centro
   peninsular, `lib/luna.ts`, `lib/sol.ts`).
2. **Esta noche**: las tres primeras filas de la nota de noche de hoy (`FilaSpot`) y «Ver todas →» a
   `/luz/dia/0/astro`. Si no hay previsión, se omite.
3. **Sitios para la noche** (028c): cinco filas con nota fija y «Ver los sitios cerca de ti →» (a
   `/luz/dia/0/astro#sitios-noche`). Si 028c no está en main al implementar 030g, el bloque no sale.
4. Dos `TarjetaSeccion`: **La Vía Láctea aquí** («Elige un punto y te decimos cómo se ve y qué noches») y **Sobre
   un objeto** («La luna llena o el núcleo encima de un faro, un castillo, una torre»).
5. **Próximas noches señaladas**: los tres siguientes eventos de cielo (meteoros, eclipses, luna nueva), una línea
   cada uno con fecha → ficha de evento.
Estática, se regenera con cada despliegue de datos (como `/luz/dia/*`).

### Luz · La Vía Láctea aquí (`/luz/via-lactea`)
1. Formulario del punto (029b) con **los dos ejemplos de un clic arriba** y el mapa debajo (JS).
2. Con punto: `Veredicto` del cielo (`Escala` del cielo + palabra: «Se ve bien») y `ListaPorQue` (cielo, cúpula,
   relieve) en lugar de los caracteres (G6).
3. «Mejores ventanas» (frases de 029, tal cual).
4. `CalendarioNoches` (3 meses + «Ver los 12 meses»).
5. Enlace «Sobre un objeto».
Detalle de una noche: igual que 029, con iconos de momento para aparición, máximo y fin.

### Luz · Sobre un objeto (`/luz/alinear`)
- Arriba, qué responde en una línea: «Dinos qué quieres fotografiar y su altura: te decimos qué días y desde dónde
  sale la luna llena o el núcleo de la Vía Láctea justo encima.» y dos ejemplos de un clic (las Cuatro Torres con
  la luna; un faro con la Vía Láctea).
- Selector «Luna llena | Vía Láctea» como `SelectorMomento` (pastillas), luego punto y altura.
- Resultado: las fechas como filas (fecha, hora, distancia y dirección en palabras), el mapa con la línea, y las
  noches de la Vía Láctea con `CalendarioNoches`.

### Luz · Calendario (`/luz/calendario`), evento, habitual
- Calendario: `Agenda` (componente 12). Arriba, «Recíbelo en tu calendario →» como enlace secundario, no como
  párrafo destacado.
- Ficha de evento: `Veredicto` con fecha y «Dónde verlo» primero (015), luego la luna esa noche, luego el resto.
- Lo habitual (`/luz/habitual/<mes>/<tipo>`): mismo selector de momento que Hoy (con niebla fuera, como 0029),
  selector de mes como fila de 12 pastillas desplazable y la lista con `Cifra` de porcentaje («62 % días buenos»).

### Luz · Más (`/luz/mas`), Avisos, Método
- Más: `TarjetaSeccion` de Avisos, Lo habitual, Plan de varios días, Cómo se puntúa, Fuentes y «Tema».
- Avisos: el botón «Suscribirse» (webcal) lo primero, a ancho completo en el móvil; debajo, «Qué incluye» en tres
  líneas y «Cómo se añade» plegado por plataforma.
- Método: índice de anclas arriba («La nota de luz · La nota de noche · Lo habitual · La nota fija de noche ·
  Por qué esta nota»), y el texto actual sin cambios.

### Fauna · Dónde ir (`/fauna`, nueva)
De servidor y sin JS (arregla A1), con los datos que ya usa `/buscar?que=fauna` (`resultadosFauna`,
`lugaresCerca`) ampliados a comunidad:
1. `h1` «Dónde ir: fauna» y el selector **Hoy · Este finde · Este mes** (pastillas-enlace, `?cuando=`).
2. `FiltroZona` (comunidad sin JS; cerca de mí con JS, como en Luz).
3. **En temporada**: los fenómenos activos (berrea, grullas…) en la zona, una línea cada uno, → ficha de evento.
4. **Lugares**: `FilaLugar` = `FilaSpot` con la escala de fauna, nombre, «12 especies frecuentes · al amanecer»,
   distancia o provincia y un motivo («grullas en paso»). Con `cuando=hoy|finde` y previsión, una marca «lluvia
   prevista» como `Aviso atencion` en línea si la hay (el tiempo sale del informe de Luz del spot más cercano: no
   hay llamadas desde el navegador). Si eso no es posible sin datos nuevos, se omite el tiempo y se anota.
5. Mapa a la derecha (escritorio) o plegado (móvil).
- La herramienta «Qué veo aquí un día» (cliente) pasa a `/fauna/aqui`; «Este finde» (cliente) se retira: su
  función la cubre `?cuando=finde`. Las URLs viejas redirigen (ver Arquitectura).

### Fauna · Ficha de lugar (`/fauna/lugar/<id>`)
Mismo orden que la ficha de spot: 1 `Veredicto` de fauna; 2 «Este mes» (especies por grupo, las tres más
fiables de cada grupo visibles, «Ver las 23» plegado); 3 Acceso; 4 Normas e hides cerca (una línea cada uno, →
`/fauna/normas#…`, → hide); 5 fenómenos del lugar; 6 mapa; 7 visto estos días cerca y rarezas (plegados); 8 «Más
datos» (actividad de eBird en cifras, contorno Natura 2000, especies registradas en eBird); 9 «Luz cerca» (010).
El botón «Qué veo aquí un día concreto» pasa a enlace secundario en 8.

### Fauna · Especie, evento, calendario, hides, rarezas, normas
- Especie: `Veredicto` «¿Es buena época?» (escala del mes) + «Dónde verla» (lista de lugares, 010) primero.
- Evento (berrea): `Veredicto` con la ventana y el pico; luego lugares (`FilaLugar`), franja, normas.
- Calendario de fauna: `Agenda` (componente 12) con los fenómenos.
- Hides, rarezas y normas: sin cambios de contenido; cabecera y filas con los componentes comunes.

### Consulta (`/buscar`) y plan (`/plan`)
- `/buscar`: arriba, el resumen de la consulta en una línea («Luz · sábado 13 · Asturias») con «Cambiar»
  (`<details>` con el formulario, abierto si no hay consulta); debajo, las pestañas Luz | Fauna y los resultados
  con `FilaSpot` / `FilaLugar` (B1).
- `/plan`: arriba, el resumen del plan como `<table>` compacta (día × amanecer, fauna, atardecer, noche con el
  nombre del lugar y su escala `s`), cada celda enlaza al bloque del día; debajo, los días como hoy (B2).

## Microcopia
Tuteo, frases cortas, sin jerga interna («ranking», «desglose», «filtro»), horas en 24 h, coma decimal, «km».
| Antes | Después |
|---|---|
| «Ranking · atardecer · hoy» | (`h2` oculto) «Dónde ir» |
| «12 de 340 spots con buena nota · previsión fiable» | «Jueves 11 dic · 12 spots excelentes» |
| «fiabilidad baja: a más de 3 días las nubes cambian» | «A 4-5 días: las nubes pueden cambiar. Revísalo la víspera.» |
| «dudosa» | «Previsión dudosa» (con icono) |
| «Ver el plan completo →» | (desaparece con `Destacado`) |
| «Lo mejor de hoy: atardecer» | «Atardecer de hoy» (o el del fragmento) |
| «Previsión día a día · el desglose suma exactamente la nota» | «Previsión de cada día» |
| «Hoy» (bloque de la ficha) | «Otros días y momentos» |
| «Lo que fotografía la gente» | «Fotos» |
| «Más datos del sitio» | «Más datos del sitio» (igual) |
| «¿Otra fecha? Lo habitual de cada mes →» | «¿Otro mes? Lo habitual de diciembre al atardecer →» |
| «✓ Se ve muy bien» | «Se ve muy bien» (+ `Escala`) |
| «Mapa» (Fauna) | «Mapa» en Fauna · Mapa; la sección de lista es «Dónde ir» |
| «Cerca de mí» / «Este finde» (barra de Fauna) | Selector «Hoy · Este finde · Este mes» en Dónde ir |
| «Qué veo aquí un día concreto, con luz y tiempo →» | «Qué veo aquí un día (con tiempo y luz)» (secundario) |
| «Avisos» (barra) | «Avisos en tu calendario» (en Más) |
| Modo noche (botón) | «Tema: automático, claro, oscuro, rojo» |
| «Aún no hay datos publicados. El primer cálculo se hace en GitHub Actions.» | «Aún no hay previsión publicada. Mientras, mira lo habitual de cada mes.» |
Etiquetas accesibles nuevas: «Nota 7,8 de 10, buena», «Buena (3 de 4)», «Sábado 13 de junio: noche buena, 3 h 10
min útiles», «Atardecer, jueves 11 dic: 12 spots excelentes» (027a).

## Alcance
- Todo lo de las secciones anteriores, en los PR de «Plan de entregas».
- **Fuera de alcance**: cambiar notas, umbrales de `calificacion()`, pesos o datos del pipeline (0004); rutas o
  páginas nuevas por spot (0002); buscador de texto; cuentas o estado en servidor; ilustraciones o fotos propias;
  textos o diseño de PhotoPills o PhotoTools+; IA generativa; animaciones; nuevas fuentes de datos (salvo lo que
  ya hay en el build). El tiempo en Fauna · Dónde ir solo si sale de datos ya publicados.

## Criterios de aceptación (globales; cada PR añade los suyos)
- [ ] Contraste: `e2e/contraste.spec.ts` (sin navegador, lee `01-tokens.css`) comprueba en los tres temas los pares
  de la tabla de tokens con el mínimo de su columna; falla si uno baja.
- [ ] Sin JS (Playwright `javaScriptEnabled: false`), en móvil 390×844: `/`, `/luz/dia/0/atardecer`,
  `/luz/noche`, `/luz/calendario`, `/luz/spot/<id>`, `/fauna`, `/fauna/lugar/<id>` y `/fauna/hides` tienen
  `.mundos`, `.barra-inferior` (salvo `/`) con un `aria-current="page"` correcto y el contenido principal
  (primera fila o veredicto).
- [ ] En 390×844, sin desplazar: en `/luz/dia/0/<m>` se ve la fila 01 (nombre y cifra); en la ficha, la cifra, el
  momento y «Mejor momento»; en `/fauna`, el primer lugar (e2e con `boundingBox` por encima de la barra inferior).
- [ ] Ninguna valoración solo con color: test del HTML de que cada `.cifra` va con una `Escala` (`role="img"` y
  `aria-label` con «de 4») y cada fila de `ListaPorQue` y casilla de `CalendarioNoches` con icono + texto oculto.
  No queda ningún carácter ✓, ✗ ni «~» de estado en el HTML servido (grep en el e2e).
- [ ] La barra inferior de Luz es Hoy · Noche · Calendario · Más y la de Fauna Dónde ir · Mapa · Calendario · Más
  (test de textos y `href`); desde la barra se llega en dos toques a `/luz/via-lactea`, `/luz/alinear`,
  `/luz/alertas`, `/luz/metodo`, `/fauna/hides`, `/fauna/rarezas` y `/fauna/normas`.
- [ ] Tema rojo: con `data-tema="rojo"` ningún elemento visible de las ocho páginas anteriores tiene un color
  calculado (texto, fondo o borde) con canal verde o azul > 0x40 salvo imágenes filtradas (e2e recorre el DOM).
  Sin JS, marcar «Rojo» en el `<details>` del tema aplica el tema (e2e).
- [ ] Objetivos táctiles: en móvil, todos los `a` y `button` fuera de párrafos miden ≥ 44×44 px (e2e).
- [ ] `forced-colors: active` (emulación de Chromium): la `Escala` y los iconos siguen visibles (captura).
- [ ] Ningún componente ni texto copiado de PhotoPills o PhotoTools+ (revisión del PR por el revisor).
- [ ] Capturas de después en `capturas/despues/` con los mismos 144 nombres de `capturas/antes/` (o las rutas
  nuevas equivalentes) en cada PR de pantalla.
- [ ] `make check` y la e2e en verde en cada PR; los criterios de 027a, 027d, 028 y 029 siguen pasando.

## Datos
Ninguna fuente nueva ni campo nuevo del pipeline. Todo sale de lo publicado: `informe.json`, `spots.geojson`,
`lugares.json`, `eventos.json`, `clima.json`, `acceso`, `dron.json`, la cuadrícula de fauna. Páginas nuevas
estáticas: `/luz/noche`, `/luz/mas`, `/fauna/mas` y la variante de finde de la portada (cuatro páginas; sin
efecto apreciable en el build, 0002). `/fauna` pasa de dinámica (`force-dynamic`) a estática con ISR por
`?cuando` (tres variantes), lo que **baja** el coste en Vercel. Cookie nueva `rasante_ccaa` (comunidad elegida,
sin datos personales, `SameSite=Lax`, 60 días), puesta por el proxy de `/luz` y por la portada; como la de 0029.
Si Fauna · Dónde ir no puede dar el tiempo sin datos nuevos, no lo da.

## Diseño
Esta spec es el diseño. `docs/diseno/sistema.md` recoge el sistema resultante (tokens, escala, componentes,
reglas). Decisión 0033 para lo que cambia de criterio (Noche como sección, Fauna abre en lista, escala única,
tema rojo, portada que responde «Hoy»).

## Preguntas para Pablo
Ninguna choca con `vision.md` ni con decisiones vigentes:
- «Noche» es una sección de Luz, no un modo (0032 lo descarta y se respeta); el selector de 0029 no cambia.
- La portada sigue preguntando «¿Cuándo tienes tiempo?» (visión y `modos.md`); solo deja contestado «Hoy».
- `/fauna` abriendo en lista y no en la carta cambia lo que hizo el «rediseño B» (mock, 0016) y cumple la 0014.

## Plan de entregas (un PR cada una, en este orden)
Cada PR lleva sus capturas antes/después (390×844 y 1440×900, claro, oscuro y rojo) y no rompe lo de los demás.
Si 028c/028d no están en main al llegar a 030f/030g, esos PR dejan el hueco y lo anotan; nada de 030 bloquea 028.

### 030a — Tokens, temas y capas de CSS
- Alcance: tokens nuevos de la tabla en `01-tokens.css` (con alias de los viejos), tema rojo, escala tipográfica y
  de espacios, `@layer`, foco visible global, `ui/Tema.tsx` (sustituye a `ModoNoche.tsx`) con radios y `:has()`,
  script del `<head>` con `rojo`, `theme-color`. Cifras con coma decimal.
- Ficheros: `src/estilos/01-tokens.css`, `02-base.css`, `src/app/globals.css`, `src/app/layout.tsx`,
  `src/ui/Tema.tsx` (nuevo), `src/ui/ModoNoche.tsx` (fuera), `src/ui/Cifra.tsx` (solo la coma), `e2e/contraste.spec.ts`
  (nuevo), `e2e/tema.spec.ts` (nuevo).
- Criterios: test de contraste en verde (si un par de la tabla no llega en `--superficie-2`, se ajusta la
  luminosidad del token sin cambiar el tono y se actualiza `sistema.md`); tema rojo sin JS y con JS (persistente); sin cambios de maqueta (capturas
  de las páginas principales en claro iguales salvo color de la escala y coma).

### 030b — Componentes base: Escala, Cifra, Estado, Aviso, TarjetaSeccion
- Alcance: `Escala` y la tabla `features/escala.ts`; `Cifra` con sus variantes; `IconoNada`, `IconoAviso`,
  `IconoProtegido`, `IconoMas`, `IconoNocheSeccion`, `IconoTema`; `ListaPorQue` extraída de `Desglose`; `Aviso`;
  `TarjetaSeccion`. Se aplican donde ya hay cifra (ranking, ficha, portada, plan, buscar, habitual) sin cambiar
  maquetas. Fuera `.medidor`, `.cal` coloreado, `--tinte-*`, `--mezcla-nota`.
- Ficheros: `src/ui/{Escala,Cifra,Aviso,TarjetaSeccion,Iconos}.tsx`, `src/features/escala.ts`,
  `src/features/spots/componentes/{Desglose,PorQue}.tsx`, `src/estilos/16-componentes.css` (nuevo), usos en
  `features/spots`, `features/clima`, `features/plan`, `features/consulta`.
- Criterios: test del HTML (cada `.cifra` con `Escala`; `aria-label` «Nota 7,8 de 10, buena»); «lo habitual» con
  «%» y «días buenos»; `forced-colors` en captura; criterios de 027d siguen verdes.

### 030c — Navegación: cabecera, barra inferior, menú «Más», pie, sin JS (hecha)
- Hecho: G1 confirmado (en `main` la barra salía en un bloque `<div hidden id="S:0">` que solo el navegador coloca); sin
  `useSearchParams` ni `Suspense` sale en el HTML (e2e `navegacion.spec.ts`). Fauna, hasta 030j: «Dónde ir» →
  `/fauna?modo=finde` (marcada solo en la ficha de lugar) y «Mapa» → `/fauna`, porque las secciones aún viven en la
  consulta. No hecho: «Guardar para sin conexión» en Más de Luz (no existe aún). Menú y barra cambian en 1000 px.
- Alcance: `Navegacion.tsx` solo con `usePathname`, secciones nuevas de Luz y Fauna, iconos, `<details>` «Más»
  en escritorio, páginas `/luz/mas` y `/fauna/mas`, pie de una línea. `/luz/noche` se crea aquí como página mínima
  (las dos `TarjetaSeccion` y «Esta noche») para que la barra no apunte al vacío; se completa en 030g.
- Ficheros: `src/ui/Navegacion.tsx`, `src/app/layout.tsx`, `src/app/luz/mas/page.tsx`, `src/app/fauna/mas/page.tsx`,
  `src/app/luz/noche/page.tsx`, `src/estilos/03-cabecera.css`, `e2e/navegacion.spec.ts` (nuevo, con y sin JS).
- Criterios: los de barra inferior y sin JS de la lista global; `/luz/via-lactea` y `/luz/alinear` a dos toques.

### 030d — Mapa común y FiltroZona
- Alcance: marcadores numerados y huecos, trazos por línea con leyenda dibujada, bloque `.mapa-sin-js`, carga
  perezosa de teselas, mapa plegable en móvil; `FiltroZona` (comunidad sin JS con cookie `rasante_ccaa` desde el
  proxy, cerca de mí con JS) sustituyendo `.herramientas` y el `<noscript>`.
- Ficheros: `src/ui/mapa/*`, `src/features/spots/componentes/{MapaSpots,MapaSpot,Ranking,FormularioComunidad}.tsx`,
  `src/features/consulta/FiltroZona.tsx` (nuevo), `src/proxy.ts` (cookie de comunidad), `src/estilos/06-mapa.css`.
- Criterios: los de 027b siguen; sin JS, la ficha muestra coordenadas y enlaces en lugar del mapa; el número del
  marcador coincide con la fila (e2e con `data-spot`).

### 030e — Portada
- Hecho (12-2026): una sola ruta `/` dinámica (lee la cookie `rasante_ccaa`, así que no hay dos rutas estáticas; `?cuando=finde`
  da el finde). La lógica en `features/consulta/portada.ts`. La escala de fauna de la tarjeta es provisional (el mejor
  lugar de la zona, nivel «Mucha»); 030j la afina con los cuartiles por mes.
- Alcance: la portada de «Portada `/`», variante de finde, tarjetas de respuesta de Luz y Fauna, «Esta noche», «En
  temporada», «Elige tu zona». El formulario de cuatro campos sale de la portada.
- Ficheros: `src/app/page.tsx`, `src/app/finde/page.tsx` o equivalente interno, `src/features/consulta/*`,
  `src/estilos/04-portada.css`, `e2e/portada.spec.ts`.
- Criterios: en 390×844 sin JS, la tarjeta de luz (cifra y nombre) dentro de la primera pantalla; con cookie
  `rasante_ccaa=Asturias` el plan es de Asturias (e2e); «Este finde» sin previsión dice «lo habitual».

### 030f — Luz · Hoy y lo habitual
- Alcance: orden nuevo de `VistaDia`, `FilaSpot`, fila 01 con foto, fuera `Destacado` y `Temporada`, `Almanaque`
  con `Escala`, enlace de «lo habitual» con el momento activo, selector en pastillas; `/luz/habitual` con el mismo
  selector y la cifra de porcentaje.
- Ficheros: `src/features/spots/componentes/{VistaDia,SelectorMomento,Almanaque,Ranking,Destacado}.tsx`,
  `src/features/clima/componentes/VistaHabitual.tsx`, `src/estilos/05-ranking.css`, `e2e/luz.spec.ts`,
  `e2e/luz-momento.spec.ts`.
- Criterios: fila 01 sin JS dentro de la primera pantalla; ningún spot repetido entre destacado y lista; el
  enlace «lo habitual» lleva el momento de la URL; criterios de 027a en verde.

### 030g — Luz · Noche, La Vía Láctea aquí, Sobre un objeto (hecha)
- Hecho (12-2026): `/luz/noche` completa (luna y noche cerrada, tres filas de «Esta noche», las dos tarjetas arriba para
  llegar en dos toques, próximas noches señaladas); `ui/CalendarioNoches.tsx` con iconos SVG en `/luz/via-lactea` y
  `/luz/alinear`; ejemplos de un clic arriba; `ListaPorQue` con el cielo de la Vía Láctea; selector Luna llena | Vía
  Láctea en pastillas (radios, sin JS). No hecho: «Sitios para la noche» (028c no está en main); las próximas noches
  enlazan al calendario del mes porque meteoros, eclipses y luna nueva no tienen ficha propia.
- Alcance: `/luz/noche` completa (luna, esta noche, sitios para la noche si 028c está, eventos); `CalendarioNoches`
  usado en `/luz/via-lactea` y `/luz/alinear`; titular de la Vía Láctea con `Escala` + `ListaPorQue`; ejemplos
  arriba en los dos formularios.
- Ficheros: `src/app/luz/noche/page.tsx`, `src/ui/CalendarioNoches.tsx` (nuevo), `src/features/vialactea/Vistas.tsx`,
  `src/app/luz/via-lactea/page.tsx`, `src/features/alinear/{FormularioAlinear,ResultadoVia}.tsx`,
  `src/app/luz/alinear/page.tsx`, `src/estilos/15-via-lactea.css`, `e2e/via-lactea.spec.ts`, `e2e/alinear.spec.ts`.
- Criterios: sin caracteres ✓/~/✗ en el HTML; cada casilla con icono y `aria-label`; en 390 px los 7 días de una
  semana caben sin desplazamiento horizontal; criterios de 029b en verde.

### 030h — Luz · Ficha de spot y de sitio sin previsión (hecha)
- Hecho (12-2026): `ui/Veredicto` (sin foto de fondo, miniatura junto al nombre; con JS `AbrirFragmento` lo pone en el
  momento del fragmento, p. ej. «Atardecer de mañana»; sin JS sigue en lo mejor de hoy), `TiraDias`, `AccesoSpot`,
  `NocheAqui`, `DiaPrevision` (datos del día en «Más datos de este día»), `MapaFicha`, `GaleriaSpot`, `MasDatosSpot` y
  `CercaDe` plegados; dos columnas en escritorio (mapa, fotos y más datos a la derecha). `page.tsx` de 139 líneas. Fuera
  `.medidor`, `.lectura`, `.ficha-portada*` y los colores sueltos. No hecho: «Noche en este sitio» de 028c (no está en
  main): `FichaSitio` enseña «El cielo aquí» con el hueco comentado en `NocheAqui.tsx`.
- Alcance: `Veredicto`, `TiraDias`, orden nuevo, acceso como bloque, «La noche aquí», paneles de datos dentro de
  «Más datos de este día», galería «Fotos», «Más datos del sitio» y «Cerca» plegados, dos columnas en escritorio;
  `FichaSitio` con el mismo orden (y «Noche en este sitio» de 028c si está). `AbrirFragmento` cambia también el
  veredicto al momento del fragmento.
- Ficheros: `src/app/luz/spot/[id]/page.tsx` (se parte en componentes de `features/spots/componentes/`),
  `src/ui/Veredicto.tsx` (nuevo), `src/features/spots/componentes/{TiraDias,FichaSitio,AbrirFragmento,Desglose}.tsx`,
  `src/estilos/07-ficha.css`, `e2e/luz-ficha.spec.ts`, `e2e/luz-sitio-sin-prevision.spec.ts`.
- Criterios: en 390×844 sin desplazar, cifra, momento y «Mejor momento»; al entrar por `#d1-atardecer` la tarjeta
  queda visible sin JS (027a) y con JS el veredicto dice «Atardecer de mañana»; ninguna imagen de fondo bajo texto;
  `page.tsx` de la ficha por debajo de 250 líneas; criterios de 027d y 028 en verde.

### 030i — Luz · Calendario, evento, avisos, método (hecha)
- Hecho (12-2026): `Agenda` (`features/eventos/componentes/Agenda.tsx`, lógica en `agenda.ts`) en `/luz/calendario/[mes]` y
  `/fauna/calendario`: por semana, «Ya en marcha» primero, icono y nombre de categoría, «Dónde verlo →»; ficha de evento con
  «Dónde verlo» (mapa y spots) antes de «Para la foto»; Avisos con el botón en la primera pantalla; Método con índice y
  sin desbordamiento (la tabla de fuentes se apila en móvil). Del revisor de 030h: crédito visible de Commons bajo la
  miniatura del veredicto (`alt` vacío); `AbrirFragmento` restablece el veredicto; E2E de sitio sin previsión forzado
  con `RASANTE_PRUEBA_SIN_PREVISION` (solo en `playwright.config.ts`); el cielo de `NocheAqui` en texto. «En el cielo»
  del mes sigue en su orden (lunas, Vía Láctea, meteoros, eclipses).
- Alcance: `Agenda` en `/luz/calendario` y `/fauna/calendario`; ficha de evento con «Dónde verlo» primero; avisos
  con el botón primero; método con índice.
- Ficheros: `src/features/eventos/componentes/{VistaMes,FichaEvento,Agenda}.tsx`, `src/app/luz/{calendario,alertas,metodo}/page.tsx`,
  `src/app/fauna/calendario/page.tsx`, `src/estilos/11-calendario.css`.
- Criterios: los eventos salen por fecha (test del orden); cada categoría con icono y nombre; el botón
  «Suscribirse» en la primera pantalla del móvil.

### 030j — Fauna · Dónde ir, ficha de lugar, especie y evento (hecha)
- Hecho (12-2026): `/fauna` es la lista del servidor (`?cuando=hoy|finde|mes`, `?ccaa=` o la cookie `rasante_ccaa`, que el
  proxy escribe también desde `/fauna`; `?cerca=lat,lon` con JS) con `FilaLugar` y los fenómenos en marcha, sin llamadas
  a Open-Meteo. La carta está en `/fauna/carta`; `/fauna/aqui` es la herramienta de cliente (y, con `?modo=finde`, «Este
  finde» con previsión, que la 0033 daba por retirado: se conserva enlazado desde la lista del finde). Redirecciones en
  `features/fauna/redirecciones.ts` y `next.config.ts`. `aria-current` de la barra con las rutas finales. Fichas de
  lugar, especie y fenómeno con `VeredictoFauna` (misma caja que Luz, con la escala de fauna). La escala se calcula con
  los cuartiles de especies esperadas entre los lugares evaluados de España en el mes (`features/fauna/lista.ts`); la
  portada la usa; la población son todos los lugares de España con datos (un punto de eBird por cuadrícula) y los empates cuentan por rango medio. La escala de la ficha de especie usa `escalaFilaDias` (mes frente a su mejor mes) a propósito: es una curva, no una población. `/fauna/mapa` redirige (307) a `/fauna/carta`: la antigua redirección permanente a `/fauna` está en la caché de los navegadores. Los nombres de especies sensibles no se destacan en las filas (`features/fauna/sensibles.ts`). Los lugares de fauna no llevan comunidad: se toma la del spot más cercano a menos de 80 km (decisión
  0034). Fuera `safaris`, `.ficha-veredicto` y `.num-fauna`. No hecho: «Cerca de mí» sin JS solo filtra por comunidad
  (no hay ubicación sin JS); `FichaEvento` (evento de un solo lugar) no cambia de orden.
- Alcance: `/fauna` como lista del servidor con `?cuando=` y `FiltroZona`; la carta a `/fauna/carta`; `/fauna/aqui`
  para la herramienta cliente; redirecciones; `FilaLugar`; ficha de lugar, especie y evento con `Veredicto` y el
  orden nuevo. Clases heredadas (`calendario safaris espana`) fuera.
- Ficheros: `src/app/fauna/{page,mapa/page,aqui/page}.tsx`, `src/app/fauna/{lugar,especie,evento}/*/page.tsx`,
  `src/features/fauna/*`, `src/features/consulta/resultados.ts` (lugares por comunidad), `next.config.ts`,
  `src/estilos/13-carta.css`, `14-rasante.css`, `e2e/carta.spec.ts`, `e2e/finde.spec.ts`, `e2e/fauna.spec.ts` (nuevo).
- Criterios: `/fauna` sin JS lista lugares de una comunidad (e2e); las URLs viejas (`?modo=aqui|finde|donde`,
  `?especie=`) redirigen a su sitio (test de cada una); la carta funciona en `/fauna/carta` con sus parámetros;
  ninguna llamada a Open-Meteo desde `/fauna`.

### 030k — Consulta, plan y poda final
- Alcance: `/buscar` con resumen y «Cambiar»; `/plan` con la tabla resumen; borrar alias de tokens viejos y el CSS
  muerto (método «Cómo podar»), estilos en línea fuera; `sistema.md` al día con lo que haya cambiado al
  implementar; capturas finales.
- Ficheros: `src/app/{buscar,plan}/page.tsx`, `src/features/{consulta,plan}/*`, `src/estilos/*`,
  `docs/diseno/sistema.md`, `src/CLAUDE.md` (rutas nuevas).
- Criterios: `grep` sin `style={{` en `src/app` (salvo anchos de barras); ningún token viejo usado; las 144
  capturas de después en `capturas/despues/`.

## Notas de implementación
- Riesgos:
  - **Navegación sin JS** (G1): comprobar primero con un e2e sin JS en `main`; si ya sale, 030c solo cambia
    secciones. Si `usePathname` también se aplaza, la barra se pinta en cada `layout.tsx` de sección
    (`app/luz/layout.tsx`, `app/fauna/layout.tsx`) como componente de servidor con la marca activa puesta por CSS
    (`[data-seccion]` en `<main>`), sin hooks.
  - **`:has()` para el tema sin JS**: soportado en Chromium, WebKit y Firefox actuales; en navegadores viejos, sin
    JS el tema no cambia (aceptable).
  - **Ficha ISR**: el veredicto por fragmento necesita el script; sin JS manda el fragmento (027a) y el veredicto
    muestra lo mejor de hoy. Se dice en el PR.
  - **Fauna estática**: `resultadosFauna` necesita punto; por comunidad hay que ordenar los lugares de la comunidad
    (si `lugares.json` no lleva comunidad del lugar de fauna, se calcula en el build con `territorio`; si no es
    posible, 030j lo anota y usa el centroide de la comunidad).
  - 028 está en curso en las mismas pantallas (ficha de sitio, Noche): 030 se adapta a lo que haya en main y no
    cambia sus criterios ni sus textos de 028c/028d.
  - Cada PR pequeño: si uno pasa de ~600 líneas de diff sin contar capturas, se parte.
