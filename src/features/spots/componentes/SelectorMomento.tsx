// Selector de momento de /luz (spec 027a, decisión 0029): tres enlaces, sin JavaScript. Niebla, luna y «Todos»
// quedan en una línea secundaria. El conjunto va en un solo `<nav>` con la fila de días (`Almanaque`).
import Link from "next/link";
import { type Filtro, NOMBRE_CORTO, NOMBRE_MOMENTO } from "@/features/spots/modelo";
import { IconoMomento } from "@/ui/Iconos";

export const MOMENTOS_SELECTOR = ["amanecer", "atardecer", "astro"] as const;
const MAS: Filtro[] = ["niebla", "luna", "todos"];
const TEXTO_MAS: Record<string, string> = {
  niebla: NOMBRE_MOMENTO.niebla,
  luna: NOMBRE_MOMENTO.luna,
  todos: "Todos los momentos",
};

export default function SelectorMomento({
  d,
  filtro,
  ruta,
}: {
  d: number;
  filtro: Filtro;
  ruta: (d: number, f: Filtro) => string;
}) {
  return (
    <>
      <ul className="selector-momento">
        {MOMENTOS_SELECTOR.map((m) => (
          <li key={m}>
            <Link
              href={m === "astro" ? "/luz/via-lactea" : ruta(d, m)}
              aria-current={m === filtro && m !== "astro" ? "page" : undefined}
            >
              <IconoMomento momento={m} size={18} />
              {NOMBRE_CORTO[m]}
            </Link>
          </li>
        ))}
      </ul>
      <p className="momentos-mas">
        Más:{" "}
        {MAS.map((m, i) => (
          <span key={m}>
            {i > 0 && " · "}
            <Link href={ruta(d, m)} aria-current={m === filtro ? "page" : undefined}>
              {TEXTO_MAS[m]}
            </Link>
          </span>
        ))}
      </p>
    </>
  );
}
