# 0029 — `/luz` se lee por momento: Amanecer, Atardecer, Noche
Fecha: 2026-12-11 · Estado: vigente
Contexto: «Lo mejor de hoy» mezcla cinco momentos, pero el fotógrafo va a uno concreto: el próximo o el que
siempre hace. `/buscar` ya usaba estos tres (spec 012).
Decisión: `/luz` abre en el próximo momento (Amanecer, Atardecer o Noche) según la hora, o en el último elegido
si lo hay, en su próxima vez. Lo elegido va en la URL (`/luz/dia/<d>/<m>`) y en una cookie que pone la respuesta
de un `proxy.ts` limitado a `/luz`, sin JavaScript (0014). La ficha se abre en el momento por el que se llega.
Niebla, luna y «Todo» salen del selector, pero se conservan sus URLs y se enlazan en una línea secundaria bajo
él; la tabla de días queda en una fila, la del momento activo (spec 027, «Encargo de diseño»).
Consecuencias: un proxy de Next en Vercel no es un backend propio (0001): no guarda nada y solo elige y redirige.
La cookie es el único estado del usuario fuera de `localStorage` y no lleva datos personales.
