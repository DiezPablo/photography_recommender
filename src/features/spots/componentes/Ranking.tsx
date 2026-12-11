"use client";
// Ranking del día. El top nacional llega renderizado desde el servidor (funciona sin JavaScript); con
// JavaScript se descarga la lista completa (JSON estático) para filtrar por distancia a tu ubicación
// y por comunidad autónoma y ordenar por cercanía.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { NOMBRE_CORTO } from "@/features/spots/modelo";
import { filtrar, POR_PAGINA, RADIOS_CERCA, useFiltroCerca } from "@/features/spots/filtro";
import { useHidratado } from "@/lib/almacen";
import { guardarUbicacion, pedirUbicacion, useUbicacion } from "@/lib/ubicacion";
import Cifra from "@/ui/Cifra";
import type { FilaRanking } from "@/features/spots/tipos";

export default function Ranking({
  filas,
  d,
  total,
  urlTodos,
  comunidades,
  mostrarMomento,
}: {
  filas: FilaRanking[];
  /** día del informe: la ficha se abre en la tarjeta de ese día y momento (`#d<d>-<m>`) */
  d?: number;
  total: number;
  urlTodos: string;
  comunidades: string[];
  mostrarMomento: boolean;
}) {
  const js = useHidratado();
  const ubic = useUbicacion();
  const { radio, cambiarRadio, ccaa, guardarCcaa } = useFiltroCerca();
  const [todas, setTodas] = useState<FilaRanking[] | null>(null);
  const [limite, setLimite] = useState(POR_PAGINA);
  const [orden, setOrden] = useState<"nota" | "distancia">("nota");
  const [estado, setEstado] = useState<string>("");

  async function buscarUbicacion() {
    setEstado("Buscando tu ubicación…");
    const r = await pedirUbicacion();
    if (!r.ok) return setEstado(r.error);
    cambiarRadio(100); // lo que se espera de «cerca de mí»: lo bueno a una distancia razonable (por defecto, 100 km)
    setEstado("");
  }

  // La lista completa solo hace falta al filtrar: se pide entonces (es un JSON estático y pequeño)
  const necesitaTodas = !!ubic || !!ccaa || limite > POR_PAGINA;
  useEffect(() => {
    if (!necesitaTodas || todas) return;
    fetch(urlTodos)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setTodas(d))
      .catch(() => {});
  }, [necesitaTodas, todas, urlTodos]);

  function cambiarCcaa(c: string) {
    guardarCcaa(c);
    setLimite(POR_PAGINA);
  }

  const { visibles, coinciden } = useMemo(() => {
    const base = todas ?? filas;
    const filtradas = filtrar(base, ubic, radio, ccaa);
    if (orden === "distancia" && ubic) filtradas.sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
    return { visibles: filtradas.slice(0, limite), coinciden: filtradas.length };
  }, [filas, todas, ubic, radio, ccaa, orden, limite]);

  return (
    <>
      {js && (
        <div className="herramientas">
          {comunidades.length > 1 && (
            <label>
              <span className="sr">Comunidad autónoma</span>
              <select className="boton" value={ccaa} onChange={(e) => cambiarCcaa(e.target.value)}>
                <option value="">Toda España</option>
                {comunidades.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          )}
          {ubic ? (
            <>
              <label>
                <span className="sr">Distancia máxima</span>
                <select className="boton" value={radio} onChange={(e) => cambiarRadio(Number(e.target.value))}>
                  {RADIOS_CERCA.map((r) => (
                    <option key={r} value={r}>
                      A menos de {r} km
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr">Ordenar por</span>
                <select
                  className="boton"
                  value={orden}
                  onChange={(e) => setOrden(e.target.value as "nota" | "distancia")}
                >
                  <option value="nota">Por nota</option>
                  <option value="distancia">Por cercanía</option>
                </select>
              </label>
              <button type="button" className="boton" onClick={() => guardarUbicacion(null)}>
                Olvidar ubicación
              </button>
            </>
          ) : (
            <button type="button" className="boton" onClick={buscarUbicacion}>
              Cerca de mí
            </button>
          )}
          {estado && (
            <span role="status" className="estado-ubic">
              {estado}
            </span>
          )}
        </div>
      )}
      {js && ubic && (
        <p className="resumen-cerca" aria-live="polite">
          {!todas
            ? "Buscando spots cerca de ti…"
            : `${coinciden} ${coinciden === 1 ? "spot" : "spots"} a menos de ${radio} km de ti${ccaa ? ` en ${ccaa}` : ""}, ${orden === "distancia" ? "del más cercano al más lejano" : "de mejor a peor nota"}`}
        </p>
      )}
      {visibles.length === 0 ? (
        <p className="vacio">
          {todas || !necesitaTodas
            ? "Ningún spot con esos filtros. Amplía la distancia o cambia de comunidad."
            : "Cargando…"}
        </p>
      ) : (
        <ol className="ranking" aria-label="Ranking de spots">
          {visibles.map((f, i) => (
            <li key={f.id}>
              <Link
                href={d === undefined ? `/luz/spot/${f.id}` : `/luz/spot/${f.id}#d${d}-${f.momento}`}
                className="fila"
                data-spot={f.id}
              >
                <span className="pos">{String(i + 1).padStart(2, "0")}</span>
                {f.cifra ? (
                  <span className={`cifra cifra-habitual ${f.clase}`} title="Días buenos aquí en un mes como este">
                    {f.cifra}
                  </span>
                ) : (
                  <Cifra nota={f.nota} />
                )}
                <div className="fila-txt">
                  <h3>{f.nombre}</h3>
                  <p className="meta">
                    {mostrarMomento && <span>{NOMBRE_CORTO[f.momento]}</span>}
                    {f.hora && <span>{f.hora}</span>}
                    {f.provincia && <span>{f.provincia}</span>}
                    {f.km !== null && <span className="dist">{f.km < 10 ? f.km.toFixed(1) : Math.round(f.km)} km</span>}
                    {f.dudosa && (
                      <span className="dudosa" title="Los modelos meteorológicos no coinciden">
                        dudosa
                      </span>
                    )}
                  </p>
                  {f.motivos.length > 0 && <p className="por-que">{f.motivos.join(". ")}.</p>}
                </div>
                {f.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="fila-foto" src={f.foto} alt="" loading="lazy" width={60} height={60} />
                )}
              </Link>
            </li>
          ))}
        </ol>
      )}
      {js && coinciden > visibles.length && (
        <button type="button" className="boton" onClick={() => setLimite((l) => l + POR_PAGINA)}>
          Ver más ({coinciden - visibles.length} de {todas ? coinciden : total})
        </button>
      )}
    </>
  );
}
