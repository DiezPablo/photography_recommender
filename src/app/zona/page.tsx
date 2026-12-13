// «Tu zona» (spec 031a): provincia (su capital), para quien no da la ubicación. El mismo formulario con y sin
// JavaScript; sin él, `proxy.ts` pone la cookie y redirige a `volver` (solo rutas internas).
import type { Metadata } from "next";
import { rutaSegura } from "@/lib/zona";
import { FormularioZona } from "@/ui/CercaDeMi";

export const metadata: Metadata = { title: "Tu zona", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Zona({ searchParams }: Props) {
  const v = (await searchParams).volver;
  const volver = rutaSegura(Array.isArray(v) ? v[0] : v);
  return (
    <main className="prosa">
      <h1>Tu zona</h1>
      <p className="entradilla">Sin darnos tu ubicación: elige tu provincia. Se guarda solo en este navegador.</p>
      <FormularioZona volver={volver} />
    </main>
  );
}
