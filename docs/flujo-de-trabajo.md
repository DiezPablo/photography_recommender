# Flujo de trabajo con Claude Code

## Principio
El repositorio guarda todo lo importante; las conversaciones son desechables. La sesión principal coordina con un
contexto corto y el trabajo pesado (leer código, diffs, logs, datos, webs) va a subagentes con el modelo justo:
lo que leen se queda en su contexto y a la sesión principal solo le llega un resumen (decisión 0028).

```
Pablo ──► coordinador (sesión principal, Sonnet)
             │  ¿hace falta spec?
             ├──► producto (Opus) ──► docs/specs/NNN.md (+ decisión) ──► Pablo la aprueba
             ├──► diseno (skill, Sonnet) si toca la interfaz
             ├──► implementador (Sonnet) ──► rama, código, pruebas ──► PR con auto-merge
             │         └── revisor (Sonnet), solo en specs grandes
             ├──► datos (Sonnet): auditorías, validaciones, comparativas
             └──► Explore / web-fetch (integrados, Haiku): buscar en el código, leer una web
CI verde ──► se fusiona sola · CI roja ──► aviso ──► implementador con el número del PR
```

## Roles
| Rol | Dónde vive | Modelo | Por qué así |
|---|---|---|---|
| Coordinar: hablar con Pablo, plan, backlog, delegar | sesión principal | Sonnet (se elige al crear la sesión) | Es la que más turnos tiene: barata y con poco contexto |
| Producto: idea → spec o descarte | subagente `producto` (o `/producto`) | Opus, esfuerzo alto | El juicio de producto es donde Opus compensa; encargo corto |
| Diseño visual y UX | skill `/diseno` | Sonnet (Opus para un rediseño grande) | Sigue `docs/diseno/sistema.md` |
| Implementación | subagente `implementador` (o `/implementar NNN`) | Sonnet | El grueso del trabajo, fuera del contexto principal |
| Pruebas sueltas | subagente `verificador` | Haiku, esfuerzo bajo | Ejecutar y resumir |
| Revisión contra la spec | subagente `revisor` | Sonnet | Contexto limpio; solo en specs de más de ~10 ficheros |
| Datos: catálogo, validaciones, comparativas | subagente `datos` | Sonnet | Analiza con scripts sin cargar los datos en la conversación |
| Buscar en el código, leer webs | `Explore`, `web-fetch` (integrados) | Haiku | Extractos, no ficheros enteros |

Los subagentes no preguntan a Pablo: si les falta algo, devuelven la pregunta y el coordinador la hace.

## Reglas de ahorro
1. Una sesión por fase o por spec grande; se cierra al fusionar. Nunca dos repos en la misma sesión ni en su
   entorno (el `CLAUDE.md` de otro repo se carga en cada turno).
2. Modelo de la sesión principal: Sonnet. Opus solo dentro de `producto`, o en una sesión que Pablo abra
   expresamente para algo difícil. Haiku para ejecutar y leer.
3. El coordinador no programa, no ejecuta suites ni lee logs o datos: delega. Sí lee specs y resúmenes.
4. Los PR se abren con auto-merge: nadie vigila la CI turno a turno.
5. `CLAUDE.md` corto; el detalle en `rasante/CLAUDE.md` y `src/CLAUDE.md`, que solo se cargan al trabajar ahí.
6. No se leen datos generados, fixtures ni el archivo (`permissions.deny`).
7. Decisiones en ficheros cortos; peticiones pequeñas que apunten a una spec.
8. Si una sesión necesita `/compact`, la tarea era demasiado grande: pártela.
9. Para comparar: cada subagente informa de los tokens que gastó; apunta en el PR los de las specs grandes.
