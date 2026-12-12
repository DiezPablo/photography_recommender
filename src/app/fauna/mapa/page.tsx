// /fauna/mapa fue la carta durante unas horas (030j) y antes una redirección permanente a /fauna, que los navegadores
// cachean: la carta vive en /fauna/carta y esta ruta redirige (307, temporal) conservando los parámetros.
import { redirect } from "next/navigation";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function MapaAntiguo({ searchParams }: Props) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) for (const x of [v ?? []].flat()) p.append(k, x);
  redirect(p.size ? `/fauna/carta?${p}` : "/fauna/carta");
}
