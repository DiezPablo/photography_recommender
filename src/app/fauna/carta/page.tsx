// La carta de España (rediseño B; spec 030j: vive en /fauna/carta): mapa con la fauna por cuadrícula, mes, día, capas y
// ficha de cuadrícula; todo en la URL. Los enlaces antiguos del explorador (?k=especie, ?mes=0-11) pasan a los
// parámetros de la carta.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CartaEspana from "@/features/carta/CartaEspana";
import { especiesPorMes } from "@/features/fauna/datos";
import { MESES } from "@/lib/fechas";
import { fechaLocal } from "@/lib/sol";

export const metadata: Metadata = {
  title: "Mapa de fauna en España: dónde y cuándo",
  description:
    "Mapa de España por cuadrícula de 10 km: cuánto se registra cada especie cada mes (GBIF y eBird), con la muestra detrás, la luz del día y el tiempo.",
};

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ k?: string; mes?: string }> };

export default async function PaginaMapa({ searchParams }: Props) {
  const q = await searchParams;
  // ?k= (especie) y ?mes=0-11 eran del explorador antiguo; la carta usa ?especie= y el nombre del mes
  if (q.k !== undefined || (q.mes !== undefined && /^\d+$/.test(q.mes))) {
    const p = new URLSearchParams();
    if (q.k && /^\d+$/.test(q.k)) p.set("especie", q.k);
    const mes = Number(q.mes);
    if (q.mes && /^\d+$/.test(q.mes) && mes >= 0 && mes < 12) p.set("mes", MESES[mes]);
    redirect(p.size ? `/fauna/carta?${p}` : "/fauna/carta");
  }
  return (
    <main className="carta-pagina" data-seccion="fauna">
      <CartaEspana hoy={fechaLocal(new Date())} delMes={especiesPorMes()} />
    </main>
  );
}
