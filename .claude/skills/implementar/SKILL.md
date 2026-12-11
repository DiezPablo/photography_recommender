---
name: implementar
description: Implementa una spec de docs/specs/ con el subagente implementador (rama, código, pruebas, PR con auto-merge).
argument-hint: "<número de spec>"
disable-model-invocation: true
---
Lanza el subagente `implementador` con la spec $ARGUMENTS. No leas tú la spec ni el código: lo hace él.
Cuando vuelva, si dice que la spec es grande, lanza `revisor` con el número de spec y, si marca algo importante,
vuelve a lanzar `implementador` con el PR y esos puntos. Dile a Pablo en 3 líneas qué cambia y el enlace del PR.
Si después llega un aviso de CI en rojo de ese PR, lanza `implementador` con el número del PR y el fallo.
