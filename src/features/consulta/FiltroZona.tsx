"use client";
// Filtro de zona de las listas (specs 030d y 031a): «En toda España ▾». Sin JavaScript, un formulario GET por comunidad
// hacia /buscar (el proxy recuerda la elección en la cookie `rasante_ccaa`); con JavaScript, la comunidad se aplica
// al cambiarla. Encima, siempre visible, la línea que dice qué pasa («Cerca de ti · a menos de 100 km · ordenado por
// cercanía») con las pastillas «Por cercanía | Por nota» y la distancia (25 · 50 · 100 km).
import { RADIOS_CERCA, useFiltroCerca } from "@/features/spots/filtro";
import { useHidratado } from "@/lib/almacen";
import { COOKIE_CCAA } from "@/lib/zona";
import { useUbicacion } from "@/lib/ubicacion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Sep from "@/ui/Sep";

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
  const ruta = usePathname();
  const js = useHidratado();
  const ubic = useUbicacion();
  const { radio, cambiarRadio, ccaa, guardarCcaa, orden, guardarOrden } = useFiltroCerca();
  function cambiarCcaa(c: string) {
    guardarCcaa(c);
    document.cookie = `${COOKIE_CCAA}=${encodeURIComponent(c)}; max-age=${60 * 24 * 3600}; path=/; samesite=lax`;
    onCambiaZona?.(c);
  }

  const resumen = js && ubic ? "Distancia y comunidad" : js && ccaa ? `Comunidad: ${ccaa}` : "Filtrar por comunidad";
  if (comunidades.length < 2 && !js) return null;

  return (
    <>
      {js && !sinCerca && (
        <div className="linea-zona linea-zona-luz">
          <div className="linea-zona-texto" aria-live="polite">
            {ubic ? (
              <>
                <b>⌖ Cerca de ti</b>
                <Sep />a menos de {radio} km
                <Sep />
                {orden === "distancia" ? "ordenado por cercanía" : "ordenado por nota"}
              </>
            ) : (
              <>
                <b>{ccaa ? `En ${ccaa}` : "En toda España"}</b>
                <Sep />
                <Link href={`/zona?volver=${encodeURIComponent(ruta)}`}>Cambiar zona</Link>
              </>
            )}
          </div>
          {ubic && (
            <>
              <div className="pastillas" role="group" aria-label="Ordenar">
                <button type="button" aria-pressed={orden === "distancia"} onClick={() => guardarOrden("distancia")}>
                  Por cercanía
                </button>
                <button type="button" aria-pressed={orden === "nota"} onClick={() => guardarOrden("nota")}>
                  Por nota
                </button>
              </div>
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
            </>
          )}
        </div>
      )}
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
        </div>
      </details>
    </>
  );
}
