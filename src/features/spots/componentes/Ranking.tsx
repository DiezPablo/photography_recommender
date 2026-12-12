"use client";
// Ranking del día. El top nacional llega renderizado desde el servidor (funciona sin JavaScript); con
// JavaScript se descarga la lista completa (JSON estático) para filtrar por distancia a tu ubicación
// y por comunidad autónoma y ordenar por cercanía.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { NOMBRE_CORTO } from "@/features/spots/modelo";
import FiltroZona from "@/features/consulta/FiltroZona";
import { filtrar, ordenar, POR_PAGINA, useFiltroCerca } from "@/features/spots/filtro";
import { useHidratado } from "@/lib/almacen";
import { useUbicacion } from "@/lib/ubicacion";
import Cifra from "@/ui/Cifra";
import { IconoAviso } from "@/ui/Iconos";
import type { FilaRanking } from "@/features/spots/tipos";
import type { Foto } from "@/features/spots/modelo";

/** Foto a ancho completo de la fila 01 (030f): solo se enseña mientras esa fila siga la primera de la lista. */
export interface FotoPortada {
  id: string;
  url: string;
  credito: Foto;
}

export default function Ranking({
  filas,
  d,
  total,
  urlTodos,
  comunidades,
  mostrarMomento,
  fecha,
  momento,
  portada,
}: {
  filas: FilaRanking[];
  /** día del informe: la ficha se abre en la tarjeta de ese día y momento (`#d<d>-<m>`) */
  d?: number;
  total: number;
  urlTodos: string;
  comunidades: string[];
  mostrarMomento: boolean;
  /** para el formulario de comunidad sin JavaScript */
  fecha?: string;
  momento?: string;
  portada?: FotoPortada | null;
}) {
  const js = useHidratado();
  const ubic = useUbicacion();
  const { radio, ccaa, orden } = useFiltroCerca();
  const [todas, setTodas] = useState<FilaRanking[] | null>(null);
  const [limite, setLimite] = useState(POR_PAGINA);

  // La lista completa solo hace falta al filtrar: se pide entonces (es un JSON estático y pequeño)
  const necesitaTodas = !!ubic || !!ccaa || limite > POR_PAGINA;
  useEffect(() => {
    if (!necesitaTodas || todas) return;
    fetch(urlTodos)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setTodas(d))
      .catch(() => {});
  }, [necesitaTodas, todas, urlTodos]);

  const { visibles, coinciden } = useMemo(() => {
    const base = todas ?? filas;
    const filtradas = ordenar(filtrar(base, ubic, radio, ccaa), ubic ? orden : "nota");
    return { visibles: filtradas.slice(0, limite), coinciden: filtradas.length };
  }, [filas, todas, ubic, radio, ccaa, orden, limite]);

  return (
    <>
      <FiltroZona
        comunidades={comunidades}
        fecha={fecha}
        momento={momento}
        onCambiaZona={() => setLimite(POR_PAGINA)}
      />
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
        <ol className="ranking" aria-label="Spots">
          {visibles.map((f, i) => {
            const enlace = d === undefined ? `/luz/spot/${f.id}` : `/luz/spot/${f.id}#d${d}-${f.momento}`;
            const hero = i === 0 && portada && portada.id === f.id ? portada : null;
            return (
              <li key={f.id} className={hero ? "con-portada" : undefined}>
                {hero && (
                  <figure className="foto-portada">
                    <Link href={enlace} tabIndex={-1} aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={hero.url} alt="" fetchPriority="high" width={960} height={540} />
                    </Link>
                    <figcaption>
                      Foto:{" "}
                      <a href={hero.credito.enlace} target="_blank" rel="noopener">
                        {hero.credito.autor}
                      </a>{" "}
                      · {hero.credito.licencia || "Wikimedia Commons"}
                    </figcaption>
                  </figure>
                )}
                <Link href={enlace} className="fila" data-spot={f.id}>
                  <span className="pos">{String(i + 1).padStart(2, "0")}</span>
                  {f.cifra ? <Cifra habitual={Math.round(f.nota * 10)} /> : <Cifra nota={f.nota} />}
                  <div className="fila-txt">
                    <h3>{f.nombre}</h3>
                    <p className="meta">
                      {mostrarMomento && <span>{NOMBRE_CORTO[f.momento]}</span>}
                      {f.hora && <span>{f.hora}</span>}
                      {f.km !== null && (
                        <span className="dist">{f.km < 10 ? f.km.toFixed(1) : Math.round(f.km)} km</span>
                      )}
                      {f.provincia && <span className="prov">{f.provincia}</span>}
                      {f.dudosa && (
                        <span className="dudosa" title="Los modelos meteorológicos no coinciden">
                          <IconoAviso size={14} /> previsión dudosa
                        </span>
                      )}
                    </p>
                    {f.motivos.length > 0 && (
                      <p className="por-que" title={f.motivos.join(". ")}>
                        {f.motivos[0]}
                      </p>
                    )}
                  </div>
                  {f.foto && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="fila-foto" src={f.foto} alt="" loading="lazy" width={56} height={56} />
                  )}
                </Link>
              </li>
            );
          })}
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
