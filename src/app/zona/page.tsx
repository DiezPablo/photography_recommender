// «Tu zona» (spec 031a): provincia (su capital) o comunidad, para quien no da la ubicación. El mismo formulario con y sin
// JavaScript; sin él, `proxy.ts` pone la cookie y redirige a `volver` (solo rutas internas).
import type { Metadata } from "next";
import { comunidades } from "@/features/consulta/resultados";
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
      <p className="entradilla">
        Sin darnos tu ubicación: elige tu provincia (te ponemos en su capital) o tu comunidad. Se guarda solo en este
        navegador.
      </p>
      <FormularioZona comunidades={comunidades()} volver={volver} />
    </main>
  );
}
