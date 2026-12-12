# 0033 — Rediseño 030: Noche como sección de Luz, Fauna abre en lista, una escala para todo y tema rojo
Fecha: 2026-12-11 · Estado: vigente (concreta la 0014, la 0029 y la 0032)
Contexto: Pablo pidió un rediseño completo de la interfaz. La barra de Luz escondía lo nocturno (La Vía Láctea
aquí, Sobre un objeto), Fauna abría en un mapa que no funciona sin JS y cada pantalla valoraba con un lenguaje
distinto, algunos por debajo del contraste AA.
Decisión:
- Luz tiene cuatro secciones: Hoy (selector de 0029, sin cambios) · **Noche** (`/luz/noche`, que reúne lo
  nocturno; es una sección, no un modo, como pide la 0032) · Calendario · Más.
- Fauna abre en **Dónde ir** (`/fauna`, lista del servidor con Hoy · Este finde · Este mes); la carta pasa a
  `/fauna/carta` y «Este finde» de cliente se retira.
- Toda valoración usa la misma escala de cuatro peldaños (forma + palabra + color) y los motivos los tres
  estados de la 0030; nunca caracteres ✓ ~ ✗ ni color solo.
- Tres temas: automático/claro/oscuro y **rojo** para el campo, aplicable sin JS en la página.
- La portada sigue preguntando «¿Cuándo tienes tiempo?», pero contesta «Hoy» sin pedir nada.
Consecuencias: las secciones van en el path (la navegación sale sin JS); URLs viejas de Fauna redirigen. Los
umbrales de la nota no cambian; los de «lo habitual» y fauna en la escala se anotan en `docs/modelos.md`.
