# 033 — Front, back y PostgreSQL en k3s (fase 1)
Decisión 0042. Solo en la rama `k3s`.

## Alcance
- `back/`: API (`/salud`, `/documentos`, `/documentos/{nombre}` con ETag) y cargador con histórico de 30 versiones.
- Front: lee del back si hay `BACK_URL`; sin ella, igual que hoy.
- `deploy/`: imágenes y manifiestos de k3s.

## Se da por hecha cuando
- La carga deja en PostgreSQL los mismos ficheros que descarga el prebuild.
- La web muestra los datos del back y los actualiza sin reconstruirse.
- `npm run check` y `pytest` pasan.

## Fuera
Tablas relacionales, el pipeline dentro del clúster y copias de la base de datos.
