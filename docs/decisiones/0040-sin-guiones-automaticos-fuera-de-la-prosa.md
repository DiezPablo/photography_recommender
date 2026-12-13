# 0040 — Sin guiones automáticos fuera de la prosa

Fecha: 13-12-2026. Spec 032b (cambia la regla de 031d2 en `docs/diseno/sistema.md`).

**Decisión**: `hyphens: manual` por defecto; `hyphens: auto` solo en prosa larga (`main.prosa p`, `main.prosa li`,
`.entradilla`, `blockquote p`). Lo que no cabe se arregla repartiendo columnas (cifra y escala encima del nombre en
móvil), no con guiones. En tarjetas y filas el motivo es una frase llana, sin cifras ni `line-clamp`; los porcentajes
quedan para la ficha. El separador « · » va pegado a lo anterior con un espacio duro (`ui/Sep.tsx`).

**Por qué**: `hyphens:auto` en `body` partía nombres de spots, palabras de la escala y frases de fila («Luan-co»,
«Re-gu-lar») en las columnas estrechas del móvil.

**Revisar** si en Safari alguna palabra larga desborda su columna: la E2E mide palabras partidas fuera de la prosa.
