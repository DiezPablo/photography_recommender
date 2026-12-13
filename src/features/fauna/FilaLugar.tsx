// Una fila de «Dónde ir» en fauna (spec 030j): nivel de la escala por cuartiles del mes, nombre, tipo, comunidad y
// distancia, y las especies que más se ven. Servidor; sin JavaScript.
import Link from "next/link";
import { mayuscula } from "@/lib/formato";
import { escalaCuartil } from "@/features/escala";
import type { FilaLugarFauna } from "@/features/fauna/lista";
import Escala from "@/ui/Escala";

export default function FilaLugar({ fila, n, mostrarZona }: { fila: FilaLugarFauna; n: number; mostrarZona: boolean }) {
  const { l, nivel, ccaa } = fila;
  const donde = [l.t, mostrarZona ? ccaa : null, l.km > 0 ? `a ${Math.round(l.km)} km` : null]
    .filter(Boolean)
    .join("\u00a0· ");
  return (
    <li className="fila-lugar" data-lugar={l.id}>
      <span className="fila-lugar-n" aria-hidden="true">
        {String(n).padStart(2, "0")}
      </span>
      <Escala peldano={escalaCuartil(nivel)} />
      <Link href={`/fauna/lugar/${encodeURIComponent(l.id)}`} className="fila-lugar-enlace">
        <b>{mayuscula(l.n).replace(/(\p{L})-(\p{L})/gu, "$1\u2011$2")}</b>
        <small>{donde}</small>
        <small>
          {l.especies} {l.especies === 1 ? "especie" : "especies"} este mes
          {l.destacadas.length ? `\u00a0· ${l.destacadas.slice(0, 3).join(", ")}` : ""}
        </small>
      </Link>
    </li>
  );
}
