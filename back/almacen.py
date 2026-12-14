"""Acceso a PostgreSQL. Se guarda `json` y no `jsonb` para conservar el orden de las claves tal y como sale del pipeline."""

import os

import psycopg

ESQUEMA = """
create table if not exists documentos (
    id bigint generated always as identity primary key,
    nombre text not null,
    sha256 text not null,
    contenido json not null,
    cargado timestamptz not null default now()
);
create index if not exists documentos_nombre on documentos (nombre, id desc);
"""

#: versiones que se conservan de cada documento
HISTORICO = 30


class AlmacenPostgres:
    def __init__(self, dsn: str | None = None):
        # sin DSN, libpq usa PGHOST, PGUSER, PGPASSWORD y PGDATABASE
        self.dsn = dsn or os.environ.get("DATABASE_URL", "")

    def _conectar(self) -> psycopg.Connection:
        return psycopg.connect(self.dsn, connect_timeout=5)

    def preparar(self) -> None:
        with self._conectar() as c:
            c.execute(ESQUEMA)

    def versiones(self) -> dict[str, str]:
        """Nombre → sha256 de la última versión de cada documento."""
        with self._conectar() as c:
            filas = c.execute("select distinct on (nombre) nombre, sha256 from documentos order by nombre, id desc")
            return dict(filas.fetchall())

    def leer(self, nombre: str) -> tuple[str, str] | None:
        """(sha256, texto JSON) de la última versión."""
        with self._conectar() as c:
            return c.execute(
                "select sha256, contenido::text from documentos where nombre = %s order by id desc limit 1", (nombre,)
            ).fetchone()

    def guardar(self, nombre: str, sha256: str, texto: str) -> None:
        with self._conectar() as c:
            c.execute("insert into documentos (nombre, sha256, contenido) values (%s, %s, %s)", (nombre, sha256, texto))
            c.execute(
                "delete from documentos where nombre = %s and id not in "
                "(select id from documentos where nombre = %s order by id desc limit %s)",
                (nombre, nombre, HISTORICO),
            )
