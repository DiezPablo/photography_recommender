---
name: producto
description: Convierte una idea de Pablo en una spec de docs/specs/ (o la descarta) usando el subagente producto.
argument-hint: "<idea en lenguaje libre>"
disable-model-invocation: true
---
Lanza el subagente `producto` con la idea: «$ARGUMENTS», más lo que ya sepas de la conversación que le ahorre
lecturas. Si devuelve preguntas, házselas a Pablo con AskUserQuestion y vuelve a lanzarlo con las respuestas.
Al final, enseña a Pablo el veredicto y la ruta de la spec, y pregúntale si sigue con `diseno` o con `/implementar`.
