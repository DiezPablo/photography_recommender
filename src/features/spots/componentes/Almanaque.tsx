// Fila de días de /luz (spec 027a): los 7 días del momento activo, cada uno con cuántos spots tienen nota
// excelente (≥ 8) esa jornada; a escala nacional la mejor nota casi siempre es un 10 y no dice nada. Todo son
// enlaces, sin JavaScript. El momento lo cambia `SelectorMomento`.
import Link from "next/link";
import { etiquetaDia, type Filtro, NOMBRE_CORTO } from "@/features/spots/modelo";

export type Mejor = { nota: number; nombre: string; excelentes: number } | null;

/** Tinte de la casilla según cuántos spots excelentes hay, relativo al máximo de la fila. */
function nivel(n: number, max: number): string {
  if (n === 0) return "n-floja";
  const r = n / Math.max(max, 1);
  return r > 0.6 ? "n-top" : r > 0.25 ? "n-buena" : "n-regular";
}

export default function Almanaque({
  fechas,
  mejores,
  d,
  filtro,
  ruta,
}: {
  fechas: string[];
  /** mejores[día], del momento activo */
  mejores: Mejor[];
  d: number;
  filtro: Filtro;
  ruta: (d: number, f: Filtro) => string;
}) {
  const max = Math.max(...mejores.map((x) => x?.excelentes ?? 0));
  return (
    <div className="almanaque">
      <p className="alm-rotulo">Spots con 8 o más</p>
      <ol className="alm-fila" style={{ gridTemplateColumns: `repeat(${fechas.length}, minmax(0, 1fr))` }}>
        {fechas.map((f, i) => {
          const b = mejores[i];
          const e = etiquetaDia(f, i);
          const actual = i === d;
          return (
            <li key={f}>
              {b ? (
                <Link
                  href={ruta(i, filtro)}
                  className={`alm-celda ${nivel(b.excelentes, max)}${actual ? " actual" : ""}`}
                  aria-current={actual ? "page" : undefined}
                  title={`${NOMBRE_CORTO[filtro]}, ${e.largo}: ${b.excelentes} spots con 8 o más; el mejor, ${b.nombre} (${b.nota.toFixed(1)})`}
                  aria-label={`${NOMBRE_CORTO[filtro]}, ${e.largo}: ${b.excelentes} spots excelentes`}
                >
                  <DiaCorto i={i} corto={e.corto} />
                  <span className="alm-cifra">
                    {b.excelentes > 0 ? b.excelentes : <span className="alm-mejor">{b.nota.toFixed(1)}</span>}
                  </span>
                </Link>
              ) : (
                <span className="alm-celda vacia" aria-label="sin previsión">
                  <DiaCorto i={i} corto={e.corto} />
                  <span className="alm-cifra">·</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DiaCorto({ i, corto }: { i: number; corto: string }) {
  if (i === 1) {
    return (
      <small className="alm-dia">
        Mañ<span className="largo">ana</span>
      </small>
    );
  }
  return <small className="alm-dia">{i < 2 ? corto : corto.charAt(0).toUpperCase() + corto.slice(1)}</small>;
}
