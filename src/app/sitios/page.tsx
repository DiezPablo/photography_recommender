// «Ir a un sitio» (spec 031a): /sitios?q=nombre. Un resultado lleva directo a su ficha (307); varios, a una lista de 20
// con modo y provincia; ninguno, al aviso y la portada. Dinámica y sin estado: funciona sin JavaScript.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buscarSitios, MAX_SITIOS } from "@/features/sitios/buscar";
import IrASitio from "@/ui/IrASitio";
import { mayuscula } from "@/lib/formato";

export const metadata: Metadata = { title: "Ir a un sitio", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Sitios({ searchParams }: Props) {
  const crudo = (await searchParams).q;
  const q = ((Array.isArray(crudo) ? crudo[0] : crudo) ?? "").slice(0, 80);
  const { total, sitios } = buscarSitios(q);
  if (sitios.length === 1) redirect(sitios[0].href);
  return (
    <main className="prosa sitios">
      <h1>Ir a un sitio</h1>
      <IrASitio id="ir-sitio-pagina" />
      {sitios.length === 0 ? (
        <p role="status">
          {q.trim().length < 2 ? "Escribe al menos dos letras del nombre." : "No hay ningún sitio con ese nombre."}{" "}
          <Link href="/">Ir a la portada</Link>
        </p>
      ) : (
        <>
          <p className="nota-pie" role="status">
            {total > MAX_SITIOS ? `${total} sitios; te enseñamos los ${MAX_SITIOS} primeros.` : `${total} sitios.`}
          </p>
          <ul className="lista-sitios">
            {sitios.map((s) => (
              <li key={`${s.modo}-${s.id}`}>
                <Link href={s.href}>
                  <b>{mayuscula(s.nombre)}</b>
                  <small>
                    {s.modo}
                    {s.donde ? ` · ${s.donde}` : ""}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
