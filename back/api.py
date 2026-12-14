"""API de solo lectura: `uvicorn back.api:app`."""

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.gzip import GZipMiddleware

from back.almacen import AlmacenPostgres


def crear_app(almacen) -> FastAPI:
    app = FastAPI(title="Rasante", version="1")
    app.add_middleware(GZipMiddleware, minimum_size=1024, compresslevel=5)

    @app.get("/salud")
    def salud() -> dict:
        return {"documentos": len(almacen.versiones())}

    @app.get("/documentos")
    def documentos() -> dict[str, str]:
        return almacen.versiones()

    @app.get("/documentos/{nombre}")
    def documento(nombre: str, peticion: Request) -> Response:
        fila = almacen.leer(nombre)
        if fila is None:
            raise HTTPException(404, "no existe")
        sha, texto = fila
        etiqueta = f'"{sha}"'
        if peticion.headers.get("if-none-match") == etiqueta:
            return Response(status_code=304, headers={"ETag": etiqueta})
        return Response(texto, media_type="application/json", headers={"ETag": etiqueta})

    return app


app = crear_app(AlmacenPostgres())
