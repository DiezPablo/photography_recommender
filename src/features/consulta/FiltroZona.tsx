"use client";
// Filtro de zona de las listas (spec 030d): «En toda España ▾». Sin JavaScript, un formulario GET por comunidad
// hacia /buscar (el proxy recuerda la elección en la cookie `rasante_ccaa`); con JavaScript, la comunidad se aplica
// al cambiarla y aparece «Cerca de mí» con distancia (25 · 50 · 100 km) y orden.
import { RADIOS_CERCA, useFiltroCerca, type Orden } from "@/features/spots/filtro";
import { useHidratado } from "@/lib/almacen";
import { COOKIE_CCAA } from "@/lib/zona";
import { guardarUbicacion, pedirUbicacion, useUbicacion } from "@/lib/ubicacion";
import { useState } from "react";

export default function FiltroZona({
  comunidades,
  fecha,
  momento,
  onCambiaZona,
  accion = "/buscar",
  sinCerca = false,
}: {
  comunidades: string[];
  /** fecha (AAAA-MM-DD) y momento (amanecer, atardecer, noche, todos) de la página, para el formulario sin JS */
  fecha?: string;
  momento?: string;
  /** al cambiar de comunidad (la lista vuelve a su primera página) */
  onCambiaZona?: (comunidad: string) => void;
  /** a dónde va el formulario sin JavaScript: /buscar (Luz) o /fauna (030j, el proxy recuerda la comunidad en los dos) */
  accion?: "/buscar" | "/fauna";
  /** sin la parte de «Cerca de mí» con JavaScript (la página trae la suya) */
  sinCerca?: boolean;
}) {
  const js = useHidratado();
  const ubic = useUbicacion();
  const { radio, cambiarRadio, ccaa, guardarCcaa, orden, guardarOrden } = useFiltroCerca();
  const [estado, setEstado] = useState("");

  async function buscarUbicacion() {
    setEstado("Buscando tu ubicación…");
    const r = await pedirUbicacion();
    if (!r.ok) return setEstado(r.error);
    cambiarRadio(100); // lo que se espera de «cerca de mí»: lo bueno a una distancia razonable
    setEstado("");
  }

  function cambiarCcaa(c: string) {
    guardarCcaa(c);
    document.cookie = `${COOKIE_CCAA}=${encodeURIComponent(c)}; max-age=${60 * 24 * 3600}; path=/; samesite=lax`;
    onCambiaZona?.(c);
  }

  const resumen = js && ubic ? `A menos de ${radio} km de ti` : js && ccaa ? `En ${ccaa}` : "En toda España";
  if (comunidades.length < 2 && !js) return null;

  return (
    <details className="filtro-zona">
      <summary>{resumen}</summary>
      <div className="filtro-zona-cuerpo">
        <form
          action={accion}
          method="get"
          aria-label={accion === "/fauna" ? "Lugares por comunidad" : "Spots por comunidad"}
          onSubmit={(e) => js && e.preventDefault()}
        >
          {accion === "/buscar" && <input type="hidden" name="que" value="luz" />}
          {fecha && <input type="hidden" name="cuando" value={fecha} />}
          {momento && <input type="hidden" name="momento" value={momento} />}
          {comunidades.length > 1 && (
            <label>
              <span className="sr">Comunidad autónoma</span>
              <select name="ccaa" className="boton" value={ccaa} onChange={(e) => cambiarCcaa(e.target.value)}>
                <option value="">Toda España</option>
                {comunidades.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!js && (
            <button type="submit" className="boton">
              Ver mi comunidad
            </button>
          )}
        </form>
        {js && !sinCerca && (
          <div className="filtro-zona-cerca">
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
                  <select className="boton" value={orden} onChange={(e) => guardarOrden(e.target.value as Orden)}>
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
      </div>
    </details>
  );
}
