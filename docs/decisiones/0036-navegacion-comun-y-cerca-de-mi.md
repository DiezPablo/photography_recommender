# 0036 — Una navegación común para toda la web y «Cerca de mí» con cookie redondeada
Fecha: 2026-12-12 · Estado: vigente, modificada por la 0041 (modifica la 0033; respeta la 0014, la 0015 y la 0032)
Contexto: con un menú por modo y la portada sin menú, las tareas principales costaban 3-4 toques y cambiar de modo
obligaba a empezar de nuevo (spec 031, `docs/diseno/031/antes/mediciones.md`). «Cerca de mí» estaba escondido en un
desplegable de Luz.
Decisión:
- Una sola navegación en todas las páginas: Inicio · Luz · Noche · Fauna · Más (barra inferior en el móvil, menú en
  escritorio), y una segunda capa de pestañas en el path dentro de cada entrada. El menú hace de conmutador: no hay
  control Luz/Fauna aparte. «Noche» abre en la Vía Láctea; «Mapa» de Fauna pasa a «Por especie»; `/mas` es común.
- «Cerca de mí» es un botón de la cabecera. La ubicación se guarda solo en el navegador: `localStorage` (3 decimales)
  y la cookie `rasante_cerca` redondeada a 1 decimal (~11 km) para las páginas dinámicas. En las URL, 1 decimal salvo
  el `punto=` de la Vía Láctea y alinear. Sin JS o sin permiso, provincia (su capital) o comunidad en `/zona`.
Consecuencias: los modos siguen (dos catálogos, colores, `/luz/**` y `/fauna/**`); fuera `.mundos`, `/luz/mas` y
`/fauna/mas` (redirigen a `/mas`). El servidor lee la cookie en cada petición y no la guarda. Sin geocodificación.
