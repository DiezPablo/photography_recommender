# 0041 — «Tu zona» solo por provincia; «Cerca de mí» solo en la cabecera

Fecha: 13-12-2026. Spec 032c (modifica la 0036).

**Decisión**: un solo botón «Cerca de mí», en la cabecera. Sin permiso o sin JavaScript, «Tu zona» se elige con un
único selector de provincia («Usar esta zona»), que equivale a estar en su capital (cookie `rasante_cerca`). La
comunidad deja de ser una forma de elegir zona; `?ccaa=` y la cookie `rasante_ccaa` se siguen leyendo para no romper
enlaces, y el filtro por comunidad de las listas de Luz y Fauna se queda como filtro, no como zona.

**Consecuencias**: la línea de zona solo informa y enlaza «Cambiar zona»; los formularios de `/plan` y `/buscar`
ofrecen «Cerca de ti» solo si hay ubicación guardada. El aviso de ubicación bloqueada es corto («Ubicación bloqueada.
Elige tu provincia.») con una ayuda genérica plegada; en móvil el panel es una hoja a ancho de pantalla.

**Por qué**: la auditoría 032 encontró «Cerca de mí» hasta tres veces por página y un panel con dos formas de elegir
zona que se salía de la pantalla.
