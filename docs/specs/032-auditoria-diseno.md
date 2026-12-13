# 032 — Auditoría del diseño: un solo «Cerca de mí», nada partido con guion, nada cortado sin pista

Estado: hecha
Modo: ambos (plataforma)
Situación del fotógrafo: —

## Problema
Pablo abrió la portada en un iPhone con Safari en tema oscuro y la ubicación bloqueada, y vio la web
descuidada: «Cerca de mí» dos veces, un botón montado sobre «En toda España ·», un panel enorme que se sale de
la pantalla con instrucciones de iPhone, «· Elige tu zona» con el separador al principio de la línea, «Luan-co»
partido con guion, «(67 % so-» y las pastillas de «¿cuándo?» cortadas sin pista de que hay más. Pidió una
auditoría del diseño en detalle. Lo que cuesta no es una pantalla, sino tres reglas que se aplican a medias en
toda la web: una entrada por función, guiones solo en prosa y frases llanas en listas.

## Cómo se ha auditado
- 388 capturas de página completa en producción el 13-12-2026: 37 rutas × 4 perfiles (iPhone 14 y Pixel 7
  emulados con Chromium, 1366 × 768 y 1920 × 1080) × 2 temas (claro y oscuro), más estados en iPhone 14 y 1366:
  ubicación denegada (`/`, `/fauna`), sin JavaScript (9 rutas), previsión vieja (4), nombres largos (4, texto
  sustituido en el DOM) y lista vacía (4 URL). Medición del DOM con el script del implementador (24 307 hallazgos
  brutos: táctiles 18 982, partidos 2121, repetidos 2082, solapes 712, cortados 364, scroll interno 42, contraste 4).
  He mirado a mano una muestra de cada pantalla de la lista (móvil oscuro y escritorio claro).
- **Limitaciones**: WebKit no estaba instalado; Safari puede partir y plegar distinto (sobre todo guiones y
  `<details>`). La **previsión vieja** no salió (el aviso se calcula en el servidor) y la **lista vacía** no se
  reprodujo (Melilla tiene lugares): las dos quedan **pendientes de verificar con un fixture en la E2E** (032a).
  En las capturas de página completa la barra inferior aparece a media página: es un artefacto de Playwright y
  sus solapes (`fijo: true`) no cuentan.
- `/luz/via-lactea` y `/luz/metodo` cambian con la 029 (PR #84 de la spec, ya fusionado; quedan 029c, #85, y
  029d). Aquí solo se anotan; esta spec no toca sus ficheros salvo CSS genérico, y **se vuelven a revisar tras
  fusionar la 029d** (032h).
- Capturas clave en `docs/specs/032-capturas/antes/` (iPhone 14, oscuro, recortadas a la zona del hallazgo).

| Captura | Qué muestra |
|---|---|
| `01-portada-ubicacion-denegada.png` | Síntomas 1-4: el panel sale de la pantalla por la izquierda, dos selectores |
| `02-luz-hoy.png` | «En toda España» dos veces, botón en la línea de texto, motivos en dos líneas |
| `03-ficha-spot.png` | Pestañas y migas a la vez, crédito partido, «20.25» con punto |
| `04-via-lactea.png` | Pestañas cortadas («Sobre un obje»), campo de 21 px, huecos |
| `05-ficha-spot-hora-a-hora.png` | «Re-gu-lar» en tres líneas y «Buena» encima del texto |
| `06-fauna-linea-zona.png` | «En toda España · Cerca de mí · En toda España», título que repite la pestaña |
| `07-ficha-fauna.png` | «Mu-cha» partido, migas pegadas a las pestañas, rótulo «Destacado» |
| `08-lo-habitual.png` | La misma frase en cada fila, cortada con «…»; meses cortados sin pista |

## Los síntomas de Pablo
| # | Síntoma | ¿Se reproduce? | Causa | Hallazgo |
|---|---|---|---|---|
| 1 | «Cerca de mí» duplicado | Sí, en 9 rutas (`/`, `/?cuando=finde`, `/luz/dia/0/*`, `/luz/habitual/*`, `/fauna`, `/fauna?cuando=finde`, `/plan`, `/buscar`) | `app/layout.tsx:54` (cabecera) y la variante «linea» en `app/page.tsx:84`, `FiltroZona.tsx:56`, `FiltroFauna.tsx:33`; más los botones de `FormularioPlan` y `FormularioConsulta` | T1 |
| 2 | Botón sobre «En toda España ·» | Parcial | `.cerca-boton` (`12-diseno.css:1239`, 44 px con borde) dentro de `.cerca-linea{display:inline-block}` (1302) en un texto de 24 px | P1 |
| 3 | Panel de ubicación bloqueada | Sí | `.cerca-panel` (`12-diseno.css:1284`) `position:absolute; right:0; width:min(360px,…)`: va de x = −96 a 264; 949 caracteres, 4 controles, 367 px de alto; mensaje de `lib/ubicacion.ts:73` con la ruta de iPhone en todas las plataformas | T2 |
| 4 | «· Elige tu zona» huérfano | Parcial (34 casos de separador a principio de línea en la web) | « · » como texto suelto entre elementos `inline-block` (`app/page.tsx:84-85`) | T8 |
| 5 | «Luan-co» | Causa sí (hoy salen «maris-mas», «Mosqui-tero») | `02-base.css:62` `body{hyphens:auto}` + columna de texto de unos 140 px en `.tarjeta-plan` | T3, P2 |
| 6 | «(67 % so-» | Sí, 60 filas por lista de Luz | La portada pinta `motivos[0]` (`app/page.tsx:112`) en vez de `fraseFila()`; `.por-que` con `line-clamp:2` (`05-ranking.css:111-123`) | T9 |
| 7 | Pastillas cortadas sin pista | Sí | `.cuando` (`04-portada.css:251-268`), `nav.subpestanas`, `nav.selector-habitual.meses`, `.plan-resumen`: `overflow-x:auto` sin máscara ni indicador | T4 |
| 8 | Barra inferior | Bien | — | No se toca |

## Hallazgos
Gravedad: **alta** se ve roto o rompe un principio de `docs/diseno/sistema.md` (AA, 44 px, respuesta arriba, sin
JS) · **media** confunde o cuesta decidir · **baja** pulido. «PR» es el de la sección Plan.

### Transversal (toda la web)
| Id | Pantalla / estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| T1 | 9 rutas | alta | «Cerca de mí» en la cabecera y en la línea de zona (mismo destino), y un tercer botón en los formularios de `/plan` y `/buscar` (`CercaEnFormulario`, `ui/CercaDeMi.tsx:228`) | Solo en la cabecera (decisión 0036, que ya lo pone ahí). La línea de zona pasa a ser estado + enlace: «En toda España · Cambiar zona» / «⌖ Cerca de ti · a menos de 100 km · Cambiar zona». En los formularios, «Dónde» ofrece la opción «Cerca de ti» cuando hay ubicación guardada; sin ella, nada | c |
| T2 | Ubicación denegada, todas las páginas | alta | Panel de 360 px absoluto anclado a la derecha de un botón que está a 140-264 px; `FormularioZona` con provincia («Ir a su capital») y comunidad («Ver mi comunidad»); mensaje de 160 caracteres con la ruta de Ajustes de iPhone también en Android y escritorio | **Una sola forma de elegir zona**: un `<select>` «Provincia» con las 52 agrupadas por comunidad (`<optgroup>`) y un botón «Usar esta zona» (decisión 0041). Mensaje en una línea: «No podemos ver tu ubicación. Elige tu provincia:». La ayuda para activarla, plegada («¿Cómo activarla?») y solo con el texto de la plataforma detectada (iOS, Android); en otras, ninguna. En móvil el panel es una hoja a ancho completo bajo la cabecera (`position:fixed; inset-inline:16px; top:56px`); en escritorio, anclado a la derecha y dentro de la ventana. Alto ≤ 200 px | c |
| T3 | Toda la web, 2121 palabras partidas | alta | `body{hyphens:auto}` (decisión de 031d2 en `sistema.md`) | Política nueva (decisión 0040 propuesta): `hyphens: manual` por defecto; `auto` solo en prosa larga (`main.prosa p`, `main.prosa li`, `.entradilla`, `blockquote p`). Se mantiene `overflow-wrap: break-word` solo para lo que no cabe (URL, nombres latinos). Nunca guiones en nombres, palabras de la escala, horas, cifras, `th`, `h1-h3`, pastillas ni botones | b |
| T4 | `/`, `/luz/*`, `/luz/habitual/*`, `/plan`, `/luz/noche`, `/luz/alinear`, `/luz/via-lactea` | media | `overflow-x:auto` sin pista en `.cuando`, `nav.subpestanas`, `nav.selector-habitual.meses`, `.plan-resumen` | Componente CSS común `.desliza`: máscara que desvanece el borde con contenido oculto (`mask-image`), relleno final para que el último elemento salga entero, `scroll-snap` y, con JS, quitar la máscara del lado que ya llegó al final. El elemento activo se desplaza a la vista al cargar (hoy «Sobre un objeto» activo en `/luz/alinear` queda fuera). Sin JS, la máscara fija a la derecha | d |
| T5 | Fichas (spot, lugar, especie, evento) | media | `ui/Navegacion.tsx` pinta las pestañas también en rutas con migas: «Hoy» y «Dónde ir» dos veces y las pestañas pisan las migas (solape de 222 px² en móvil y 1366) | En rutas con migas no hay pestañas (lo que ya dice `sistema.md`) | f |
| T6 | Toda la web | media | Controles reales por debajo de 44 px: migas 21-32 × 32, menú de escritorio 26 × 56 (ancho) y «Más» 31 × 56, enlaces del pie 42 × 44, marca 88 × 30 (móvil) / 108 × 33, «Ir al contenido» 126 × 42, `button.quitar` 24 px («Aves 12», «Ver las 12», «Guardar sin conexión», «Mi ubicación»), `summary` de plegables 34-42 px, `nav.meses` 55 × 33, `fieldset.carta-meses button` 28 × 52, `nav.indice-provincias` 69 × 26, `nav.pestanas` de `/buscar` 96 × 38, `th > a` «Día 1» 33 × 15, campo de coordenadas 21 px | Todos a ≥ 44 × 44 con `min-height`/`min-inline-size` y relleno, sin cambiar el tamaño de letra. Ver la nota de táctiles abajo para enlaces en línea | e |
| T7 | `/luz/evento/*`, fotos | media | `.barra-anual .pico` (`11-calendario.css:248`): `--superficie` sobre `--c-cat` = 3,57:1 en oscuro (el mes «D»); el medidor no mira texto sobre degradados ni fotos: el chip `--velo`/`--sobre-foto` (`12-diseno.css:804`) da unos 4,7:1 sobre blanco puro, al límite | Color del texto del pico con ≥ 4,5:1 en los tres temas (token nuevo en `01-tokens.css` y `sistema.md` si hace falta). `contraste.spec.ts` comprueba también: texto del pico sobre cada `--c-*`, y `--sobre-foto` sobre `--velo` compuesto con blanco y con negro | e |
| T8 | `/`, `/fauna/rarezas`, veredicto de fauna (34 casos) | media | « · » suelto entre elementos en línea | Separador pegado al elemento anterior con espacio duro (`…&nbsp;·` + espacio normal) mediante un componente `ui/Sep.tsx` o `.sep` con `white-space:nowrap`; nunca a principio de línea | b |
| T9 | Portada, `/luz/dia/*`, `/luz/habitual/*`, `/plan`, `/buscar` | alta | Tres fuentes de frase en listas: `motivos[0]` (técnico, con %) en la portada; `fraseFila()` en `/luz`; «El 32 % de los amaneceres de enero salen buenos en la zona» en lo habitual y `/plan` (`small.por-que`). `line-clamp:2` oculta la tercera línea (`/luz/dia/0/amanecer`) | En tarjetas y filas, siempre `fraseFila()` (o su equivalente llano para lo habitual: lo que da el sitio, sin cifras); nada de porcentajes ni paréntesis técnicos fuera de la ficha. Fuera `line-clamp` de `.por-que`: la frase cabe en ≤ 45 caracteres o se reescribe | b |
| T10 | Ficha de spot, motivos | media | Punto decimal: «AOD 0.05» (`rasante/notas/luz.py:62,64`, `rasante/notas/noche.py:34` usan `:.2f`), «Bortle ≈6 · 20.25» (`NocheAqui.tsx:36`, `toFixed`), «Ver en puntos» con `toFixed(1)` («0.0», `Desglose.tsx:47`) | Coma decimal siempre: `num()` de `rasante/notas/base.py` en el pipeline y un formateador común en la web (`lib/formato.ts` o el que exista) | g |
| T11 | `/plan`, `/buscar`, `/luz/via-lactea`, `/luz/metodo`, fichas | baja | Hueco de 50-60 px entre las migas y el rótulo; huecos grandes entre bloques de la Vía Láctea | Mismo ritmo vertical que las entradas (`--e-5`) | f |
| T12 | Portada (y escritorio) | media | «Ir directo» repite la barra con otros nombres: «Atardecer y amanecer» (= Luz), «Fauna cerca» (= Fauna · Dónde ir, que no es «cerca»), «La Vía Láctea desde un punto» (= Noche) | Solo destinos que no están en la barra, con el nombre de su pestaña: «Sobre un objeto», «Calendario de luz», «Calendario de fauna», «Plan de varios días» | f |
| T13 | Escritorio | baja | Pestañas a x = 83 y contenido a x = 139 (no comparten columna) | Pestañas en la columna del contenido | d |
| T14 | Chip sobre foto | baja | `font: 600 var(--t-rotulo) var(--f-cuerpo)` sin interlineado (`12-diseno.css:807`), contra la regla de `sistema.md` | `/ 1.25` | b |

**Táctiles: qué es control y qué es enlace en línea.** De los 18 982 avisos, la mayoría son enlaces dentro de
texto o listas (agenda, rarezas, tablas de fuentes, `small > a`, notas al pie). Regla para 032e:
- **Control** (debe medir ≥ 44 × 44): todo lo que es navegación, botón, `summary`, pastilla, pestaña, migas,
  marca, enlaces del pie, selectores de mes y de grupo, campos.
- **Enlace en línea dentro de una frase** (aceptable): ≥ 24 px de alto de línea y ≥ 8 px a otro enlace
  (`sistema.md`).
- **Título-enlace de un elemento de lista** (`b > a`, `h3 > a`, `p.agenda-nombre > a`, `.lista-rarezas`,
  fenómenos del lugar): toda la fila es el objetivo (como ya hace la Agenda) o el enlace crece con relleno
  **sin pisar el texto vecino** (hoy el enlace de 43 px de «Aves invernantes…» se monta sobre «nov-feb» y
  «ahora, en diciembre»: tocar la fecha abre el enlace).

### Portada `/`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| P1 | Base, sin JS | alta | Síntoma 2: botón de 44 px con borde dentro de una línea de texto de 24 px | Desaparece con T1 (la línea de zona no lleva botón) | c |
| P2 | Base, nombres largos | alta | Síntoma 5: `.tarjeta-plan` reparte 358 px en cifra (~110), texto (~140) y foto (72); con un nombre largo, 10 líneas | En < 600 px: cifra y escala en una línea encima del nombre (tamaño de fila, 1,75 rem), nombre a todo el ancho de la columna de texto, foto de 72 px arriba a la derecha (o debajo si no cabe); nombre sin guiones, hasta 3 líneas con `text-wrap: balance` | b |
| P3 | Base | alta | Síntoma 6: `motivos[0]` en la tarjeta (`app/page.tsx:112`) | `fraseFila()` (T9) | b |
| P4 | Base | media | Síntoma 7 en `nav.cuando`: «Varios días» cortado en «Vari» | T4 | d |
| P5 | Base | media | Titulares asimétricos («Luz · hoy» y «Fauna · toda España»); «Ver los 20 mejores →» frente a «→ Dónde ir en fauna» (flecha a cada lado) | Los dos «<Modo> · <cuándo>» (la zona ya la dice la línea de zona); flecha siempre al final | f |
| P6 | Base, 390 px | baja | «Berrea, grullas…» cortado con elipsis en «Ir directo» | «Calendario de fauna» (T12) | f |

### Luz · Hoy `/luz/dia/<d>/<m>`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| L1 | Base | media | «En toda España» en la línea de zona y otra vez, una línea más abajo, como resumen del filtro (`FiltroZona.tsx:40`) | Un solo sitio para la zona: la línea (el resumen desaparece o dice solo distancia y orden) | c |
| L2 | Base | alta | Síntoma 6: `.por-que` con `line-clamp:2` + guiones; línea 3 oculta en amanecer | T9 | b |
| L3 | Base | media | El momento «Noche» del selector (→ `/luz/dia/0/astro`) y «Noche» de la barra (→ Vía Láctea) llevan a dos destinos con la misma palabra | Se queda «Noche» en los dos (duda 2, resuelta): en 032f se unifica el destino, sin renombrar el momento | f |
| L4 | Base | media | Cuatro filas de controles (pestañas, momentos, «Más: …», tira de días) y la línea de zona antes del primer spot: la fila 01 empieza en y ≈ 690 en 390 × 844 | Con L1 y T1 se ganan unos 90 px; la línea «Más: …» pasa debajo de la tira. Criterio: nombre y cifra de la fila 01 visibles sin desplazar | c |
| L5 | Base | baja | La fila 01 lleva la foto grande y además la miniatura (la misma foto) | Sin miniatura en la 01 | b |
| L6 | Base | baja | `la Platjola`, `cascada del Gollorio`: nombres en minúscula | Mayúscula inicial al mostrar (sin tocar el dato) | g |

### Luz · Lo habitual `/luz/habitual/<mes>/<momento>`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| H1 | Base | alta | Cada fila repite «El 32 % de los amaneceres de enero salen…», cortada con «…», que ya dice la cifra | Frase llana de lo que aporta el sitio (relieve, orientación) o ninguna; sin «…» (T9) | b |
| H2 | Base | media | «En toda España» dos veces (como L1) | Como L1 | c |
| H3 | Base | media | Meses «Ene … Jun» cortados sin pista | T4 | d |

### Ficha de spot `/luz/spot/<id>`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| S1 | Base, sin JS | alta | «El día, hora a hora»: columna de cifra estrecha; «Re-gu-lar» en tres líneas y «Buena» montada sobre «08:56. Buen lienzo…» (solape de 144 px² en móvil y 1366) | Palabra de la escala con `white-space:nowrap` y columna mínima `--ancho-cifra-fila` (o, en < 600 px, cifra y escala en una línea encima del texto) | b |
| S2 | Base | media | Pestañas y migas a la vez (T5) | T5 | f |
| S3 | Base | media | La misma nota aparece cuatro veces: veredicto, «Otros días y momentos», rejilla de chips del día («Amanecer 7,8 Buena») y tarjeta del momento | Fuera la rejilla de chips del día (ya está en la tabla) | g |
| S4 | Base | media | Dos entradas para llegar: botón «Cómo llegar ↗» y «llegar en coche ↗» en Acceso, más «Ruta en OpenStreetMap» | Un solo «Cómo llegar ↗» en Acceso (decisión 0023); la ruta de OSM como alternativa en la misma línea | g |
| S5 | Base | media | T10 en «La noche aquí», motivos y «Ver en puntos» abierto: «crepúsculo0.0» y «Nota0.0», sin separación ni coma | T10 y la rejilla de `.ver-puntos li` | g |
| S6 | Base | baja | Crédito «© velisj2 · CC BY 3.0» partido bajo la miniatura; en `/luz` es «Foto: velisj2 · CC BY 3.0» | Un formato («Foto: autor · licencia») en una línea bajo la imagen | g |
| S7 | Base | baja | `h2` «Previsión día a día» vacío, sangrado distinto, y justo debajo otro `h2` «El día, hora a hora» | Un solo título | g |
| S8 | Base | baja | Tarjetas «Salida o puesta de luna 0,0 Floja» y chip «Luna 0,0» cuando no hay salida ni puesta | Sin tarjeta ni chip: una línea «Sin salida ni puesta de luna en el crepúsculo» | g |
| S9 | Base | baja | «Lo mejor de hoy» + «Amanecer de hoy» en el veredicto; «Hoy · Domingo 13 Dic» frente a «13 dic», «Mañana» frente a «mar», «mié» | Un rótulo; formato de fecha único (minúscula, `lib/fechas`) | g |

### Ficha de fauna `/fauna/lugar/<id>`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| F1 | Base, sin JS | alta | «Mu-cha» partido en la caja del veredicto (columna de ~50 px) | Como S1 | b |
| F2 | Base | media | Pestañas pegadas a las migas (T5) | T5 | f |
| F3 | Base | media | Cada plegable cerrado («Visto estos días cerca», «Mareas hoy», «Rarezas…», «Otros lugares cerca») deja ~100 px vacíos | Causa por localizar (altura reservada del contenido en `details.seccion.plegable`); cerrado mide lo que su `summary` | g |
| F4 | Base | baja | Rótulo «Destacado» sin sentido sobre el nombre (`features/fauna/datos.ts`) | Tipo y comunidad («Humedal Ramsar · Andalucía»), como en la lista | g |
| F5 | Base | baja | La leyenda de frecuencia dibuja cuadros que no se parecen a los puntos de la lista | Leyenda con la misma marca que la fila | g |
| F6 | Nombres largos | baja | El enlace del fenómeno (68 px de alto) pisa la etiqueta «ahora, en diciembre» y la fecha | Nota de táctiles (T6) | e |

### Fauna · Dónde ir `/fauna`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| FA1 | Base, comunidad | media | «En toda España · ⌖ Cerca de mí · En toda España»; con comunidad, «En Melilla · Cerca de mí · En toda España» (el enlace para volver usa la misma palabra que el estado) | «En toda España · Cambiar zona»; con zona, «En Melilla · Cambiar zona · Ver toda España» | c |
| FA2 | Base | media | `h1` «Dónde ir · Fauna» repite la pestaña activa; «toda España» tres veces en 200 px | `h1` «Fauna en diciembre» (o «Lugares para hoy»); la entradilla sin la zona | c |
| FA3 | Base | media | `FilaLugar` no sigue la anatomía común de `sistema.md` (número en mono centrado, escala a la derecha, tarjeta con borde; en Luz, filas con filete y cifra a la izquierda) | Misma rejilla que `FilaSpot` (posición · escala · nombre · miniatura) | g |
| FA4 | Base | baja | Nota al pie «Por especie →» repite la pestaña | Fuera | f |

### Plan `/plan` y consulta `/buscar`
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| PL1 | Base | media | Migas «Inicio › Plan de varios días» y barra en «Inicio», pero `/mas` lo pone bajo Luz | Padre único: Más («Más › Plan de varios días», barra en «Más») | f |
| PL2 | Base | media | Botón «Cerca de mí» en el formulario (T1) | T1 | c |
| PL3 | Base | media | `.plan-resumen` con scroll sin pista y nombres partidos («Espacio ma-rino») | T4 y T3 | d |
| PL4 | Base | baja | «Cómo se calcula» y «Calendario del cielo» (en el resto, «Cómo se puntúa» y «Calendario de luz») | Glosario | f |
| B1 | Base | media | `h1` «Luz domingo 13 dic» sin separador y repetido en el resumen «Luz · domingo 13 dic · toda España»; migas «Otra fecha» con «Cuándo: Hoy» | Un `h1` («Luz · domingo 13 dic»), resumen solo con lo que no dice el título | f |
| B2 | Base | media | Botón «Cerca de mí» en el formulario (T1) | T1 | c |
| B3 | Lista vacía | — | No reproducida | Fixture en 032a | a |

### Más, zona, búsqueda de sitios y 404
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| M1 | Base | baja | El campo «Ir a un sitio…» de `/mas` repite la lupa de la cabecera en móvil | Fuera de `/mas` | f |
| Z1 | Base, sin JS | alta | `/zona`: dos selectores y dos botones, selectores a medio ancho, «(te ponemos en su capital)» | El mismo formulario de T2 (un selector, un botón), a todo el ancho | c |
| N1 | Base | baja | 404 solo con «Volver al inicio»; `sistema.md` pide Hoy y Dónde ir; «direc-ción» | «Ver Luz · hoy» y «Ver Fauna · dónde ir»; T3 | f |

### Vía Láctea y método (se revisan tras la 029d; aquí solo CSS genérico)
| Id | Estado | Grav. | Causa / archivo | Arreglo | PR |
|---|---|---|---|---|---|
| VL1 | Base | media | Pestañas cortadas («Sobre un obje») sin pista | T4 (CSS común) | d |
| VL2 | Base | media | Campo de coordenadas de 21 px de alto | Regla genérica `input` ≥ 44 px (T6) | e |
| VL3 | Base | baja | Huecos grandes entre bloques; «Usar mi ubicación» frente a «Cerca de mí» | Revisar tras 029d | h |
| ME1 | Base | baja | Índice «En esta página»: el número 1 desalineado de su enlace de dos líneas | CSS genérico de `ol` con enlaces en bloque | e |
| ME2 | Base | baja | «el desglose suma exactamente la nota»: jerga que la microcopia prohíbe | Revisar tras 029d | h |

### Otras pantallas
| Id | Pantalla | Grav. | Causa | Arreglo | PR |
|---|---|---|---|---|---|
| O1 | `/fauna/rarezas` | media | 58 000 px de alto en móvil; «confirmada», «sin revisar» y nombres latinos partidos; índice de provincias de 26 px; separador a principio de línea | T3, T6, T8; cada provincia en un `<details>` (abierta la tuya) | b, e |
| O2 | `/luz/calendario` | media | `nav.meses` 55 × 33; «¿Dónde verlas? →» de 34 px | T6 | e |
| O3 | `/fauna/carta` | media | Botones de mes 28 px de ancho | T6 | e |
| O4 | `/fauna/hides`, `/fuentes`, `/luz/metodo` (tablas) | baja | Enlaces de especies separados por comas con zonas que se pisan; `td > a` de 15 px | Nota de táctiles | e |
| O5 | `/luz/evento/*` | media | Mes «D» a 3,57:1 (T7); `h1` partido con guion | T7, T3 | e, b |

### Estados
| Id | Estado | Grav. | Qué pasa | Arreglo | PR |
|---|---|---|---|---|---|
| E1 | Previsión vieja | — | No reproducido (reloj adelantado 40 h no muestra el aviso: se calcula en el servidor) | Fixture con previsión de hace > 8 h en `e2e/datos-prueba`; comprobar aviso y que no rompe la maqueta | a |
| E2 | Lista vacía | — | No reproducido | Fixture sin lugares ni spots para una zona; comprobar la frase de vacío de `sistema.md` | a |
| E3 | Sin JS | media | Mismos T1 y T2 que con JS (el enlace de la cabecera y «Elige tu zona» van los dos a `/zona`) | T1 | c |
| E4 | Ubicación denegada | alta | T2 | T2 | c |
| E5 | WebKit | — | No probado | Proyecto `webkit-movil` (iPhone 14) en la E2E si el navegador se instala en la CI; si no, duda abierta | a |

## Glosario: una palabra para cada cosa
Variantes encontradas con `grep` en `src/` (textos visibles). La elegida va en **negrita**; las demás se cambian en 032f.

| Concepto | Variantes encontradas | Se dice |
|---|---|---|
| Usar mi posición | «Cerca de mí» (cabecera, línea, `/plan`, `/buscar`), «Mi ubicación» (`/fauna/aqui`), «Usar mi ubicación» (Vía Láctea), «Ver lo cercano», «Fauna cerca» (portada, lleva a `/fauna`) | Botón: **Cerca de mí**; estado: **Cerca de ti**; en un formulario de punto: **Usar mi ubicación**; «Fauna cerca» desaparece (T12) |
| Elegir zona | «Elige tu zona», «Tu zona», «Cambiar», «Cambiar mi zona», «Elegir provincia», «Ir a su capital», «Ver mi comunidad», «Elige una provincia/comunidad» | Página y panel: **Tu zona**; enlace: **Cambiar zona**; botón: **Usar esta zona** |
| Ámbito | «En toda España», «toda España», «Toda España» (selects), «Prueba con toda España» | Estado **En toda España**; opción **Toda España**; nunca dos veces en la misma pantalla |
| Método | «Cómo se puntúa» (menú, pie, título), «Cómo se calcula» (`/plan`), «Método» (`/fuentes`) | **Cómo se puntúa** |
| Avisos | «Avisos» (menú, pie), «Avisos en tu calendario» (`/mas`), «Recíbelo en tu calendario», `h1` «Los mejores momentos, en tu calendario», «alertas» (URL) | **Avisos en tu calendario** (título y `/mas`); **Avisos** en el pie |
| Noche | «Noche» (barra → Vía Láctea), «Noche» (momento → nota nocturna), «Noche y Vía Láctea» (tarjeta), «Noche estrellada» (método), «Esta noche» | **Noche** para la sección y para el momento; 032f unifica el destino, sin renombrar |
| Vía Láctea | «La Vía Láctea aquí» (ficha), «La Vía Láctea desde un punto» (portada), «→ Vía Láctea» | **Vía Láctea**; desde una ficha, **Vía Láctea desde aquí** |
| Llegar | «Cómo llegar» (botón en Luz, enlace en Fauna), «llegar en coche», «Ruta en OpenStreetMap» | **Cómo llegar** |
| Fauna en un punto y un día | «Qué veo aquí un día» (menú), «Qué veo aquí un día concreto, con luz y tiempo →» (ficha), «Qué veo en un lugar y un día →» (`/fauna`) | **Qué veo aquí un día** |
| Calendario | «Calendario de luz», «Calendario del cielo» (`/plan`), «Berrea, grullas…» (= calendario de fauna) | **Calendario de luz** / **Calendario de fauna** |
| Crédito de foto | «Foto: autor · licencia», «© autor · licencia» | **Foto: autor · licencia** |
| Fechas | «13 dic», «Domingo 13 Dic», «Mañana», «mar», «mié» | **hoy**, **mañana**, **dom 13 dic** (minúsculas salvo al principio) |
| Confianza | «previsión dudosa», «Los modelos coinciden/difieren algo», «Fiabilidad» | **Los modelos coinciden / difieren** en la ficha; **previsión dudosa** en la fila |
| Jerga | «desglose» (método), «Destacado» (ficha de fauna) | Fuera (método, tras 029d) |

## Alcance
- Los hallazgos de las tablas, en los PR de abajo.
- Una E2E medidora en móvil y escritorio que impide que vuelvan.
- **Fuera de alcance**: la barra inferior (síntoma 8: está bien); el contenido de `/luz/via-lactea` y
  `/luz/metodo` (029); el formato de resultados de `/buscar` (sigue con `.resultados`, como dice `sistema.md`);
  datos (los nombres en minúscula se arreglan al mostrar); el tema rojo salvo que un cambio lo rompa.

## Criterios de aceptación
- [ ] `e2e/diseno.spec.ts` (032a) en verde en iPhone 14, Pixel 7, 1366 y 1920, claro y oscuro, sin `test.fixme`
      al cerrar la 032 (cada PR quita los suyos).
- [ ] «Cerca de mí» aparece **una vez** por página (cabecera) en las 37 rutas, con y sin JS.
- [ ] Con la ubicación denegada (permiso denegado en Playwright), el panel queda dentro de la ventana
      (x ≥ 0, derecha ≤ ancho) en 390 y 1366, tiene **un** `<select>` y **un** botón, ≤ 200 px de alto, y su
      texto visible no contiene «iPhone» salvo con el agente de usuario de iOS.
- [ ] `/zona` (con y sin JS) tiene un solo `<select>` y un solo botón.
- [ ] Ninguna palabra partida con guion en nombres de tarjetas y filas, palabras de la escala, horas, `th`,
      `h1-h3`, pastillas ni botones (el medidor compara las cajas de línea de cada palabra); con el fixture de
      nombres largos también.
- [ ] Ningún `.por-que`, `.tarjeta-plan-txt small` ni frase de fila con cifras, «%» ni paréntesis; ninguno con
      `line-clamp` ni texto oculto (`scrollHeight > clientHeight + 1`).
- [ ] Ningún separador « · » a principio ni a final de línea (medidor).
- [ ] Todo contenedor con `scrollWidth > clientWidth + 1` y `overflow-x:auto` lleva la clase `.desliza` (máscara
      calculada distinta de `none`) y su elemento activo está dentro de la caja visible.
- [ ] Controles (lista de la nota de táctiles) ≥ 44 × 44 px en móvil y escritorio; enlaces en línea con ≥ 24 px de
      alto de línea; ningún objetivo táctil pisa texto de un hermano.
- [ ] `contraste.spec.ts` en verde con los pares nuevos (pico de la barra anual en cada categoría, `--sobre-foto`
      sobre `--velo`), en claro, oscuro y rojo.
- [ ] En rutas con migas no hay `nav.subpestanas`.
- [ ] Ningún texto visible con punto decimal en una cifra (`/\d\.\d/` fuera de URL, coordenadas y fechas ISO).
- [ ] En 390 × 844, el nombre y la cifra de la fila 01 de `/luz/dia/0/amanecer` y la tarjeta de luz de la
      portada se ven sin desplazar.
- [ ] Las palabras del glosario: un `grep` en `src/` no encuentra las variantes descartadas en textos visibles.
- [ ] Previsión vieja y lista vacía con fixture, cada una con su prueba.
- [ ] Capturas «después» en `docs/specs/032-capturas/despues/` con los mismos nombres que «antes».
- [ ] `make check` en verde; `escritorio.spec.ts`, `cerca.spec.ts`, `navegacion.spec.ts` y `recorridos.spec.ts`
      adaptados, ninguno saltado.

## Datos
Sin datos nuevos. `lib/provincias.ts` gana la comunidad de cada provincia (para el `<optgroup>`; dominio público,
INE). El pipeline cambia el formato de tres motivos (`num()` con coma); el tamaño de los JSON no cambia. Vercel:
sin rutas nuevas.

## Diseño
Sigue `docs/diseno/sistema.md`; esta spec lo cambia en cuatro puntos, que el PR correspondiente escribe allí:
1. **Tipografía**: `hyphens: manual` salvo prosa larga (032b, decisión 0040).
2. **Navegación**: «Cerca de mí» solo en la cabecera; la línea de zona es estado + «Cambiar zona»; «Tu zona» con
   un selector de provincia (032c, decisión 0041).
3. **Desplazables**: `.desliza` (máscara, relleno final, activo a la vista) para toda fila horizontal (032d).
4. **Tarjeta de la portada en móvil**: cifra encima, nombre a todo el ancho (032b).

Panel de ubicación denegada en móvil (390 px), después:
```
┌ Rasante ─────────── [⌖ Cerca de mí] 🔍 ☾ ┐
├──────────────────────────────────────────┤
│ No podemos ver tu ubicación.             │
│ Provincia                                │
│ [ Asturias                          ▾ ]  │
│ [ Usar esta zona ]                       │
│ ▸ ¿Cómo activarla?   (solo iOS/Android)  │
└──────────────────────────────────────────┘
```
Línea de zona, después: `En toda España · Cambiar zona` / `⌖ Cerca de ti · a menos de 100 km · Cambiar zona`.

## Decisiones propuestas (el PR que las aplica crea el fichero y la línea del índice)
```
# 0041 — «Tu zona» es una provincia y «Cerca de mí» vive solo en la cabecera
Fecha: 2026-12-13 · Estado: propuesta (modifica la 0036)
Contexto: la auditoría 032 encontró «Cerca de mí» en dos o tres sitios por página y un panel de ubicación
denegada con dos formas de elegir zona (provincia → su capital, comunidad) que se sale de la pantalla.
Decisión: un solo botón «Cerca de mí», en la cabecera. Sin permiso o sin JS, «Tu zona» se elige con un único
selector de provincia (agrupado por comunidad) que equivale a estar en su capital (cookie `rasante_cerca`).
La comunidad deja de ser una forma de elegir zona; `?ccaa=` y la cookie `rasante_ccaa` siguen leyéndose para
no romper enlaces, pero la interfaz no los ofrece.
Consecuencias: la línea de zona solo informa y enlaza «Cambiar zona»; los formularios ofrecen «Cerca de ti» si
hay ubicación guardada. El mensaje de permiso es corto y la ayuda solo habla de la plataforma detectada.

# 0040 — Sin guiones automáticos fuera de la prosa
Fecha: 2026-12-13 · Estado: propuesta (cambia la regla de 031d2 en sistema.md)
Contexto: `hyphens:auto` en `body` partía nombres de spots, palabras de la escala y frases de filas
(«Luan-co», «Re-gu-lar») en columnas estrechas del móvil.
Decisión: `hyphens: manual` por defecto; `auto` solo en párrafos de prosa larga (`main.prosa`, entradillas,
citas). Lo que no cabe se arregla con el reparto de columnas, no con guiones.
Consecuencias: el medidor falla si hay un guion de corte fuera de la prosa.
```

## Plan de PR (en este orden; cada uno rebasa sobre `main`)
Cada PR quita los `test.fixme` de 032a que arregla y añade sus capturas «después» de las pantallas que toca.

### 032a — E2E medidora (mediano: sin `revisor`, lo prueba `verificador`)
- Alcance: `e2e/diseno.spec.ts` con las 37 rutas y los estados (denegada, sin JS, nombres largos, previsión vieja
  y lista vacía con fixture) en iPhone 14 (proyecto nuevo, Chromium; WebKit si está en la CI), Pixel 7, 1366 y 1920.
  Amplía `e2e/util/medidor.ts` (o `medidor-movil.ts`) con: «Cerca de mí» único; palabra partida con guion en una
  lista de selectores (tarjetas, filas, escala, horas, `th`, títulos, controles); texto oculto por `line-clamp`;
  cifras y «%» en frases de fila; separador a principio o final de línea; desplazable sin `.desliza` o con el
  activo fuera; panel fuera de la ventana; solapes reales (sin `position:fixed`); controles < 44 px (lista de la
  nota de táctiles) y objetivos que pisan texto; punto decimal en cifras; pestañas con migas. La base es
  `scripts/medir.js` de la auditoría (en el scratchpad del encargo; si ya no está, los criterios de arriba bastan).
  Todo lo que hoy falla, con `test.fixme` y el id del hallazgo.
- Ficheros: `e2e/diseno.spec.ts` (nuevo), `e2e/util/medidor.ts`, `playwright.config.ts`, `e2e/datos-prueba/*`
  (fixtures de previsión vieja y lista vacía), `docs/specs/032-capturas/antes/*` (commit de las 8 capturas).
- Criterios: la suite corre en `pruebas.yml`; los fixme llevan id (`T1`, `S1`…); E1 y E2 verificados o anotados.

### 032b — Guiones y frases en tarjetas y filas (mediano: sin `revisor`)
- Alcance: T3, T8, T9, T14, P2, P3, L2, L5, H1, S1, F1, O1 (guiones), O5 (h1). Decisión 0040 y `sistema.md`.
- Ficheros: `src/estilos/02-base.css`, `04-portada.css`, `05-ranking.css`, `07-ficha.css`, `12-diseno.css`,
  `src/app/page.tsx`, `src/features/spots/frase.ts` (y la frase de lo habitual), `src/app/plan/page.tsx`,
  `src/ui/Sep.tsx` (nuevo), `docs/diseno/sistema.md`, `docs/decisiones/0040-*.md`.
- Criterios: los de guiones, frases y separadores; portada y fila 01 sin desplazar.

### 032c — «Cerca de mí» único y «Tu zona» (grande: `revisor`)
- Requisito: Pablo aprueba la decisión 0041 (la 0039 es poblaciones-geonames).
- Alcance: T1, T2, P1, L1, L4, H2, FA1, FA2, PL2, B2, Z1, E3, E4.
- Ficheros: `src/ui/CercaDeMi.tsx`, `src/lib/ubicacion.ts`, `src/lib/provincias.ts`, `src/app/layout.tsx`,
  `src/app/page.tsx`, `src/features/consulta/FiltroZona.tsx`, `src/features/fauna/FiltroFauna.tsx`,
  `src/features/plan/FormularioPlan.tsx`, `src/features/consulta/FormularioConsulta.tsx`,
  `src/app/fauna/page.tsx`, `src/app/zona/page.tsx` y `route.ts`,
  `src/estilos/12-diseno.css`, `e2e/cerca.spec.ts`, `docs/diseno/sistema.md`, `docs/decisiones/0041-*.md`.
- Criterios: los de «Cerca de mí», panel y `/zona`; recorridos R1 de la 031 siguen en ≤ 2 clics.

### 032d — Desplazables con pista (pequeño: sin `revisor`)
- Alcance: T4, T13, P4, H3, PL3, VL1 (CSS común, sin tocar la página de la Vía Láctea).
- Ficheros: `src/estilos/12-diseno.css` (`.desliza`), `04-portada.css`, `src/ui/Pestanas.tsx`,
  `src/features/eventos/componentes/NavMeses.tsx`, el selector de meses de lo habitual, `src/app/plan/page.tsx`
  (clase), una isla mínima para el activo a la vista y la máscara al final.
- Criterios: los de desplazables; sin JS, máscara fija y activo visible por orden del HTML o ancla.

### 032e — Táctil y contraste (mediano: sin `revisor`)
- Alcance: T6, T7, F6, VL2, ME1, O1 (índice), O2, O3, O4, O5 (contraste).
- Ficheros: `src/estilos/02-base.css`, `03-*` de cabecera y pie, `08-pie-y-textos.css`, `11-calendario.css`,
  `12-diseno.css`, `13-carta.css`, `src/estilos/01-tokens.css` (si hace falta un token), `e2e/contraste.spec.ts`,
  `docs/diseno/sistema.md`.
- Criterios: los de táctiles y contraste.

### 032f — Una palabra y una entrada para cada cosa (grande: `revisor`)
- Sin requisitos previos (la 0041 se descartó: el momento se queda «Noche»).
- Alcance: glosario entero, T5, T11, T12, P5, P6, L3, S2, F2, FA4, PL1, PL4, B1, M1, N1.
- Ficheros: `src/ui/Navegacion.tsx`, `src/ui/grupos-mas.ts`, `src/ui/Migas.tsx`, `src/app/page.tsx`,
  `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/app/mas/page.tsx`, `src/app/plan/page.tsx`,
  `src/app/buscar/page.tsx`, `src/app/luz/alertas/page.tsx`, `src/app/fauna/page.tsx`,
  `src/app/fauna/lugar/[id]/page.tsx`, `src/features/fauna/ElegirLugar.tsx`,
  `src/features/spots/componentes/SelectorMomento.tsx` y los textos de momento.
- Criterios: el del glosario (`grep`); pestañas sin migas; recorridos de la 031 en verde.

### 032g — Fichas sin repeticiones y con coma (mediano: `revisor` si pasa de 10 ficheros)
- Alcance: T10, L6, S3-S9, F3, F4, F5, FA3.
- Ficheros: `rasante/notas/luz.py`, `rasante/notas/noche.py` (+ sus tests), `src/features/spots/componentes/`
  (`Desglose.tsx`, `NocheAqui.tsx`, `AccesoSpot.tsx`, `DiaPrevision.tsx`), `src/app/luz/spot/[id]/page.tsx`,
  `src/app/fauna/lugar/[id]/page.tsx`, `src/features/fauna/datos.ts`, la fila de lugar de `src/app/fauna/page.tsx`,
  `src/estilos/07-ficha.css`.
- Criterios: el de la coma decimal; una sola entrada «Cómo llegar»; plegables cerrados a la altura de su
  `summary`; `FilaLugar` con la rejilla común.

### 032h — Vía Láctea y método tras la 029d (pequeño)
- Alcance: repetir la medición en `/luz/via-lactea` y `/luz/metodo` cuando la 029d esté fusionada; VL3, ME2 y lo
  que salga, en este PR o anotado como spec nueva.
- Criterios: `e2e/diseno.spec.ts` sin fixme en esas dos rutas.

### Cierre
Capturas «después», `docs/producto/backlog.md` y estado de la spec en «hecha».

## Notas de implementación
- 032f: «Noche» del selector lleva a `/luz/via-lactea`; el ranking nocturno de un día N>0 (`/luz/dia/N/astro`) ya solo se alcanza por la tira de días.
- Riesgo principal: 032c cambia la cookie que usa cada formulario; `?ccaa=` y `rasante_ccaa` se siguen leyendo.
- `hyphens: manual` puede desbordar columnas en Safari con palabras largas: por eso 032b reparte columnas antes de
  quitar los guiones, y la E2E mide desbordes (`scrollWidth`) en los mismos selectores.
- La máscara de `.desliza` no debe aplicarse en el tema rojo con colores distintos del negro (usa `mask-image`,
  no degradados de color).
- Medidas brutas de la auditoría (`medidas.json`, 26 k filas) y las 388 capturas quedan fuera del repositorio.

## Dudas resueltas
1. «Tu zona» **solo por provincia** (decisión 0041), no por comunidad.
2. El momento nocturno **se queda como «Noche»** (la barra inferior está bien y no se toca): se descarta la
   decisión 0041; en 032f se unifica el destino de las dos «Noche» sin renombrar.
3. **No se instala WebKit en la CI**: el proyecto iPhone corre en Chromium emulado (E5 queda cerrado así).

## Estado de 032a
Hecha: `e2e/diseno.spec.ts` (6 rutas × claro y oscuro, en proyectos `diseno-iphone`, `diseno-pixel`, `diseno-1366` y
`diseno-1920`), medidor en `e2e/util/diseno.ts`, y `e2e/diseno-estados.spec.ts` (E1 previsión vieja con
`RASANTE_PRUEBA_PREVISION_VIEJA` en la build de pruebas; E2 lista vacía con un punto en el Atlántico). Lo que aún falla
está en `PENDIENTES` de `diseno.spec.ts` con su id; cada PR siguiente borra sus líneas. Ampliar de 6 a las 37 rutas en
032h si el tiempo de CI lo permite.

## Estado de 032b
Hecha: decisión 0040 y `sistema.md`; `hyphens: manual` con `auto` solo en prosa; portada, `/plan`, `/buscar` y lo habitual
con frase llana (`fraseFila()` y `fraseLugar()` en `features/clima/habitual.ts`, sin cifras ni `line-clamp`); `ui/Sep.tsx`
y espacios duros antes de « · »; tarjeta de la portada y `FilaLugar` repartidas en móvil; «El día, hora a hora» con la
columna de la escala a su ancho; fila 01 sin miniatura. Ids cerrados en `PENDIENTES`: T3, T8, P3, H1, F1, S1. El medidor
solo marca el separador a principio de línea (al final es correcto) y `frases` mira solo `.por-que`.

## Estado de 032c
Hecha: decisión 0041. «Cerca de mí» solo en la cabecera; la línea de zona (portada, Luz, Fauna) es estado + «Cambiar zona»
(`Sep`); `/zona` y el panel de ubicación bloqueada con un único selector de provincia («Usar esta zona», sin optgroup por
comunidad: `provincias.ts` no trae la comunidad); mensaje corto y «¿Cómo activarla?» genérico; panel como hoja a ancho de
pantalla en móvil; `h1` de Fauna «Fauna en <mes>». Los formularios de `/plan` y `/buscar` ofrecen «Cerca de ti» solo con
ubicación guardada. El filtro por comunidad de las listas se mantiene como filtro. Ids cerrados: T1, T2, P1, L1, L4, H2,
FA1, FA2, PL2, B2, Z1, E3, E4. Captura: `032-capturas/despues/portada-denegada-iphone14-oscuro.png`.

## Estado de 032d
Hecha: clase común `.desliza` (`12-diseno.css`: máscara que desvanece el borde derecho y relleno final de 32 px) en
`.cuando` (portada y Fauna), `nav.subpestanas`, `.selector-habitual.meses` y `.plan-resumen`; la isla `ui/Desliza.tsx`
(montada en el `layout`) lleva el activo a la vista al cargar y quita la máscara del lado que ya llegó al final; sin JS
queda la máscara fija a la derecha. Ids cerrados: T4, P4, H3, PL3, VL1. **Pendiente**: T13 (pestañas y contenido en la
misma columna en escritorio): cada página tiene su propia columna de contenido (x = 79 a 323 con las pestañas a 83), no
hay una sola x a la que alinearlas sin tocar los `main`; se deja para decidir con 032e/032h. El medidor ya cubría el
desplazable sin `.desliza`. Captura: `032-capturas/despues/portada-iphone14-oscuro.png`.

## Estado de 032e
Hecha: todos los controles de la nota de táctiles a ≥ 44 × 44 px (`12-diseno.css`, bloque «Objetivos táctiles»): marca, menú
y «Más», pie, migas (relleno con margen negativo: el diseño no se mueve), `.meses`, `.pestanas`, índice de provincias,
`th > a`, `button.quitar`, `summary`, campos y enlaces de bloque; los de la carta de meses pasan a dos filas de seis en
< 600 px. Los enlaces en línea no se tocan. T7: el pico de la barra anual mezcla `--c-cat` con `--texto` (62 %) y la letra
usa `--superficie`; `--velo` del tema rojo sube a 88 %. F6: el título del fenómeno va en su línea; en `/plan` los dos
enlaces de la nota van en bloque. `contraste.spec.ts` mide el pico en cada categoría y el chip sobre blanco y negro en
los tres temas; `diseno.spec.ts` añade el táctil de cabecera, pie y barra inferior. Ids cerrados: T6, T7, F6, VL2, ME1,
O1 (índice), O2, O3, O4, O5 (contraste); fuera de `PENDIENTES` los `tactiles:*` y `solapes:*`. **Pendiente**: T13
(sin cambios: no hay una x común sin tocar los `main`).

## Estado de 032f
Hecha: glosario aplicado (Cerca de mí, Tu zona/Cambiar zona/Usar esta zona, Cómo se puntúa, Avisos en tu calendario, Noche,
Vía Láctea desde aquí, Cómo llegar, Qué veo aquí un día, Calendario de luz/fauna, «Previsión dudosa» en filas); «Ir directo»
de la portada solo con Sobre un objeto, Calendario de luz, Calendario de fauna y Plan de varios días; «Noche» del selector
de momento lleva a `/luz/via-lactea` como la barra (`/luz/dia/N/astro` sigue existiendo y la cookie de momento no cambia);
fichas sin pestañas (`FICHAS` en `Navegacion.tsx`); `/plan` cuelga solo de Más; `/buscar` con un `h1` «Luz · …»; sin campo
«Ir a un sitio» en `/mas`; 404 con «Ver Luz · hoy» y «Ver Fauna · dónde ir». Ids cerrados: T5, T12, P5, P6, L3, S2, F2, FA4,
PL1, PL4, B1, M1, N1. `diseno.spec.ts` gana tres pruebas (migas sin pestañas, `/plan` bajo Más, grep del glosario).
**Pendiente**: T11 (huecos entre migas y rótulo) no se midió ni se tocó; «Esta noche» (pestaña y portada) se mantiene como
expresión de tiempo, no como nombre de sección; no se ha revisado el formato de fechas del glosario.

## Estado de 032g
Hecha en la web; ids cerrados: T10 (en la web), L6, S3, S4, S5, S6, S7, S8, S9 (rótulo; el formato de fecha no), F3, F4, FA3.
`lib/formato.ts` (`dec`, `coma`, `comaTexto`, `mayuscula`): coma decimal solo al mostrar; el JSON sigue con punto.
Pendiente anotado: el texto del pipeline (`rasante/notas/luz.py`, `noche.py`, `niebla.py`: `:.1f`/`:.2f` → `num()`) no se
cambia porque `tests/fixtures/notas_027c.json` (los textos grabados) no se pudo regenerar en esta sesión; la web ya los
muestra con coma. También pendientes: F5 (leyenda de frecuencia con la marca de la fila; no hay un hallazgo concreto que
medir) y el formato único de fecha de S9 («Hoy · Domingo 13 Dic» frente a «13 dic»).
Deliberado (S4): en la ficha de Luz se quita el enlace de ruta al aparcamiento de la línea «Acceso» (`LineaAcceso`
con `enlace={false}`); queda un solo «Cómo llegar ↗» y «o en OpenStreetMap ↗» en la misma línea.

## Estado de 032h
Hecha. 029d no estaba abierta: se aplicó en `/luz/via-lactea` y `/luz/metodo`. `diseno.spec.ts` mide ya 8 rutas (las dos
nuevas, en los 4 proyectos y en claro y oscuro) sin `PENDIENTES`; el glosario ya cubre también esas páginas. Cambios:
el índice de «Cómo se puntúa» a 44 px; la licencia de la tabla de fuentes en su propia línea (sin « · » suelto);
«Vía Láctea desde aquí» (título y enlace del método) en lugar de «La Vía Láctea desde un punto»; el medidor de solapes
mide un enlace partido en varias líneas por fragmentos y no por su caja envolvente. Cifras antes/después y capturas:
`032-capturas/resumen.md` y `032-capturas/despues/`.

## Pendiente al cerrar (no bloquea la spec)
T11 (huecos entre migas y rótulo, sin medir), T13 (pestañas y contenido en una sola x en escritorio), F5 (leyenda de
frecuencia), S9 (formato único de fechas), «Esta noche» (se mantiene como expresión de tiempo), texto del pipeline con
punto decimal (`rasante/notas/*.py`, pendiente de regenerar `notas_027c.json`), optgroup de provincias en `/zona` y
foco/Escape del panel de ubicación.

## Segunda ronda (iPhone, Safari, oscuro, ubicación bloqueada)
Un informe sin verificar dio cinco defectos tras la 032c. Reproducidos en Chromium con iPhone 14 (claro y oscuro) y en
producción: **1** (panel superpuesto a «Luz · hoy», 8 px más ancho que las tarjetas, sin cerrar, y abierto tras navegar
sin recargar) y **2** («Cerca de ti» en la cabecera y «Cerca de mí» en otros sitios). Los demás (3-5) son de contenido,
visibles en la portada y no dependen del navegador. Capturas «antes»: `032-capturas/antes2/`.
- **032i (PR 97)**: el panel sale de la cabecera y va en el flujo (`PanelUbicacion`, estado en `lib/panelUbicacion.ts`),
  nace cerrado, se cierra al navegar, al elegir provincia, con Escape, con su botón (44 px) y al pulsar fuera; el foco va
  al selector al abrir y al botón al cerrar. Una sola palabra, «Cerca de mí» (botón, línea de zona y formularios); el primer
  ítem del menú con ubicación guardada pasa a «Ver lo de mi zona». Antes el glosario decía «estado: Cerca de ti»; ahora
  solo hay una variante (decisión de la ronda: una sola palabra en toda ruta medida).
- **032j**: (3) con nota «Floja» (< 4,5) la portada dice «Hoy no hay buena luz en tu zona; lo mejor, 3,4 en …» y el
  motivo de la tarjeta y de las filas es el factor que más baja la nota; (4) `mayuscula()` en todos los nombres de sitio y
  lugar que se muestran; (5) la escala de un lugar dice qué mide, «Muchas especies», «Pocas especies»… (en la ficha de especie, «Mucha actividad…»).
- E2E en `diseno.spec.ts`: panel que no tapa títulos ni se sale de márgenes, nace cerrado y no sobrevive a navegar,
  cierre con Escape/botón/fuera/provincia, una sola variante de la palabra; escala de fauna y mayúsculas.
- **Decidido (Pablo delegó)**: el rótulo de lugar es «Muchas/Pocas especies» porque la barra mide el cuartil de especies
  del lugar en su mes; la de especie, «Mucha/Poca actividad» (registros de este mes frente a su mejor mes).
- **Pendiente para Pablo**: con nota floja no se sugiere mañana ni la noche (harían falta criterios: ¿cuánto mejor tiene
  que ser mañana?).
- **Cierre de la segunda ronda**: PR 97 (032i), 98 (032j) y 99 (032l: la foto de la fila 01 de Luz a 140 px en móvil; la
  prueba de la primera pantalla de Luz pasaba 7 px con las fuentes de la CI). Capturas de la portada con ubicación
  denegada en iPhone 14: `032-capturas/antes2/` (producción antes) y `032-capturas/despues2/` (producción después), claro y oscuro.
