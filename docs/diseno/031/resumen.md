# Resumen de la spec 031 (segunda vuelta del rediseño)

Cierre del 13-12-2026, comprobado con Playwright contra el build de `main`. Un toque es un clic en un enlace, botón o
pestaña; el permiso de ubicación va aparte y escribir no cuenta. «Antes» sale de `antes/mediciones.md` y de la spec.

## Toques: antes y después

| # | Tarea | Antes (portada / otra página) | Después (desde cualquier página) | Prueba |
|---|---|---|---|---|
| R1 | Dónde voy hoy cerca de mí | 3-4 en Luz, 2 en Fauna / 3-4 | **1** (+ permiso); con ubicación guardada, 0 | `recorridos.spec.ts` R1 |
| R2 | Qué tal el atardecer en un sitio | 2-5 / +1 | **2** (Luz y el sitio, o escribir el nombre y Enter) | R2 |
| R3 | Vía Láctea desde un punto | 4 / 4 | **2** (Noche y «Usar mi ubicación»); con ubicación guardada, 1 | R3 (nuevo en el cierre) |
| R4 | La luna o la Vía Láctea sobre un objeto | 3 / 4 | **2** (Noche y «Sobre un objeto») | R4 |
| R5 | Fauna este finde cerca | 3 / 3 | **1** desde la portada con ubicación guardada, o **2** | R5 |
| R6 | Volver atrás o cambiar de modo | 1 (cae en la entrada) / 2-3 | **1** (barra común o menú), migas y atrás del navegador al mismo estado | R6 |

## Capturas antes y después (tema claro, escala 1, recortadas a 2200 px en escritorio y 3000 px en móvil)

Antes: `antes/1440/` y `antes/movil/` (el móvil «antes» está a escala del Pixel 7, 1082 px de ancho).
Después: `despues/final/1440/` y `despues/final/movil/` (412 px). `luz` abre en el momento del día en que se capturó.

| Página | Escritorio antes | Escritorio después | Móvil antes | Móvil después |
|---|---|---|---|---|
| Portada `/` | [antes](antes/1440/portada.png) | [después](despues/final/1440/portada.png) | [antes](antes/movil/portada.png) | [después](despues/final/movil/portada.png) |
| `/luz` | [antes](antes/1440/luz.png) | [después](despues/final/1440/luz.png) | [antes](antes/movil/luz.png) | [después](despues/final/movil/luz.png) |
| Ranking de `/luz` (solo la lista) | — | [después](despues/final/1440/luz-ranking.png) | — | [después](despues/final/movil/luz-ranking.png) |
| Vía Láctea sin punto | [antes](antes/1440/via-lactea.png) | [después](despues/final/1440/via-lactea.png) | [antes](antes/movil/via-lactea.png) | [después](despues/final/movil/via-lactea.png) |
| Vía Láctea con punto (Madrid) | [antes](antes/1440/via-punto.png) | [después](despues/final/1440/via-punto.png) | [antes](antes/movil/via-punto.png) | [después](despues/final/movil/via-punto.png) |
| `/fauna` (con mapa) | [antes](antes/1440/fauna.png) | [después](despues/final/1440/fauna.png) | [antes](antes/movil/fauna.png) | [después](despues/final/movil/fauna.png) |
| `/fauna/carta` | [antes](antes/1440/fauna-carta.png) | [después](despues/final/1440/fauna-carta.png) | [antes](antes/movil/fauna-carta.png) | [después](despues/final/movil/fauna-carta.png) |

Las de `despues/c/` (Vía Láctea, 1366 y móvil) se han regenerado con el build final.

## Qué se comprobó

- Barra y menús sin JavaScript con `aria-current` y «Cerca de mí» a `/zona` (`navegacion.spec.ts`).
- «Cerca de mí» con ubicación simulada, con permiso denegado (formulario de provincia) y sin JS (`cerca.spec.ts`);
  visible sin abrir nada en `/`, `/luz/dia/1/atardecer` y `/fauna` a 1440 y Pixel 7 (capturas) y a 1366 (`cerca.spec.ts`).
- La ubicación solo va con un decimal en la URL y la cookie, y ninguna petición la lleva a un tercero.
- La Vía Láctea de Madrid contesta con día, ventana, rumbo, altura y «lo mejor» aunque el cielo sea «mal».

## Arreglado en el cierre

- El titular quedaba detrás del contenido en la Vía Láctea, Sobre un objeto, `/buscar` y `/plan`
  (`.titular { order: 1 }`): ahora va el primero.
- En `/fauna` móvil el número de cada lugar («01») se partía en dos líneas.
- La barra inferior móvil tapaba el botón al desplazarse a la vista: `scroll-padding-bottom`.

## Huecos pendientes

- En el móvil, el mapa de `/fauna` y de `/fauna/carta` queda al final de la página, debajo de la lista; no hay un
  toque que lo suba. Es lo que pedía la spec (un mapa común en la misma maqueta), pero conviene decidir si en móvil
  debe ir arriba.
- La captura `fullPage` del móvil muestra la barra inferior en mitad de la imagen (es un efecto de la captura, no de la web).
- Los mapas se cargan al llegar a ellos: una captura completa sin desplazarse los vería en «Cargando mapa…».
