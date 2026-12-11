// «Cerca de mí» sin JavaScript (spec 027b, decisión 0014): sin ubicación, la comunidad. Un GET a /buscar con la
// fecha y el momento de la página; /buscar ya funciona sin JS (spec 012). Va dentro de `<noscript>`.
import type { Filtro } from "@/features/spots/modelo";

const MOMENTO: Partial<Record<Filtro, string>> = { amanecer: "amanecer", atardecer: "atardecer", astro: "noche" };

export default function FormularioComunidad({
  fecha,
  filtro,
  comunidades,
}: {
  fecha: string;
  filtro: Filtro;
  comunidades: string[];
}) {
  if (comunidades.length < 2) return null;
  return (
    <form action="/buscar" method="get" className="herramientas" aria-label="Spots por comunidad">
      <input type="hidden" name="que" value="luz" />
      <input type="hidden" name="cuando" value={fecha} />
      <input type="hidden" name="momento" value={MOMENTO[filtro] ?? "todos"} />
      <label>
        <span className="sr">Comunidad autónoma</span>
        <select name="ccaa" className="boton" defaultValue="">
          <option value="">Toda España</option>
          {comunidades.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="boton">
        Ver mi comunidad
      </button>
    </form>
  );
}
