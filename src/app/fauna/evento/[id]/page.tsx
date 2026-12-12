import type { Metadata } from "next";
import Link from "next/link";
import Migas from "@/ui/Migas";
import { notFound } from "next/navigation";
import FichaEvento from "@/features/eventos/componentes/FichaEvento";
import { activoEn, cargarEventos, fechaCorta, getEvento } from "@/features/eventos/datos";
import { claveDe } from "@/features/fauna/datos";
import { fenomenosFauna, getFenomeno, lugaresDelFenomeno } from "@/features/fauna/eventoFauna";
import VeredictoFauna from "@/features/fauna/VeredictoFauna";
import { fechaLocal } from "@/lib/sol";
import MapaEventos from "@/ui/mapa/MapaEventos";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
// una vez al día: «en marcha» depende de la fecha
export const revalidate = 86400;

export function generateStaticParams() {
  // un fenómeno con sus lugares («berrea») o la ficha de uno de ellos («berrea-monfrague»)
  const ids = [
    ...fenomenosFauna().map((f) => f.id),
    ...(cargarEventos()?.naturaleza ?? []).filter((e) => e.categoria === "fauna").map((e) => e.id),
  ];
  // sin datos publicados, Next necesita al menos un parámetro
  return (ids.length ? ids : ["berrea"]).map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const f = getFenomeno(id);
  if (f) return { title: `${f.nombre}: dónde y cuándo`, description: f.descripcion };
  const e = getEvento(id);
  if (!e) return {};
  return {
    title: e.nombre,
    description: `${e.descripcion} Habitualmente del ${fechaCorta(e.desde)} al ${fechaCorta(e.hasta)}.`,
  };
}

/** La comunidad solo si añade algo: «Zamora (Castilla y León)», pero «Navarra» o «Asturias» a secas. */
function conComunidad(provincia: string | null, ccaa: string | null): boolean {
  return !!ccaa && !!provincia && ccaa !== provincia && !ccaa.endsWith(` de ${provincia}`);
}

export default async function PaginaFenomeno({ params }: Props) {
  const { id } = await params;
  const f = getFenomeno(id);
  if (!f) {
    const e = getEvento(id);
    if (!e || e.categoria !== "fauna") notFound();
    return <FichaEvento e={e} />;
  }
  const lugares = lugaresDelFenomeno(f);
  const comunidades = new Set(lugares.map((l) => l.evento.ccaa).filter(Boolean));
  const desde = lugares.map((l) => l.evento.desde).sort()[0];
  const hasta = lugares
    .map((l) => l.evento.hasta)
    .sort()
    .at(-1)!;
  const clave = claveDe(f.especie);
  const hoy = fechaLocal(new Date());
  const activos = lugares.filter((l) => activoEn(l.evento, hoy));
  return (
    <main className="ficha evento cat-fauna fenomeno-fauna">
      <Migas
        items={[
          { texto: "Fauna", href: "/fauna" },
          { texto: "Calendario", href: "/fauna/calendario" },
          { texto: f.nombre },
        ]}
      />
      <VeredictoFauna
        rotulo={
          <>
            Fauna · {lugares.length} lugares en {comunidades.size} comunidades
          </>
        }
        nombre={f.nombre}
        kicker="Ahora"
        titulo={
          activos.length
            ? `En marcha en ${activos.length} de ${lugares.length} lugares`
            : `Fuera de temporada: habitualmente del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`
        }
        detalle={activos.length ? `Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}, según el lugar` : null}
      >
        <p className="entradilla">{f.descripcion}</p>
        <div className="temporada">
          <p>
            <b>Cuándo:</b> del {fechaCorta(desde)} al {fechaCorta(hasta)}, según el lugar. <b>A qué hora:</b> {f.franja}
            .
          </p>
          <p>{f.consejo}</p>
          <p className="nota-pie">
            <a href={f.fuente} target="_blank" rel="noopener">
              Fuente ↗
            </a>
            {clave && (
              <>
                {" · "}
                <Link href={`/fauna/especie/${clave}`}>
                  Ficha de la especie (<i>{f.especie}</i>) →
                </Link>
              </>
            )}
          </p>
        </div>
      </VeredictoFauna>

      <section className="seccion">
        <h2 className="rotulo">Dónde</h2>
        <MapaEventos
          eventos={lugares.map(({ evento: e }) => ({
            id: e.id,
            nombre: e.nombre,
            lat: e.lat,
            lon: e.lon,
            radio_km: e.radio_km,
            categoria: e.categoria,
          }))}
          spots={[]}
          etiqueta={`Mapa de ${f.nombre}`}
        />
        <ol className="lugares-fenomeno">
          {lugares.map(({ evento: e, fiabilidad }) => (
            <li key={e.id}>
              <h3>
                <Link href={`/fauna/evento/${e.id}`}>{e.lugar}</Link>
              </h3>
              <p className="meta">
                <span>
                  {e.provincia}
                  {conComunidad(e.provincia, e.ccaa) ? ` (${e.ccaa})` : ""}
                </span>
                <span>
                  del {fechaCorta(e.desde)} al {fechaCorta(e.hasta)} · mejor hacia el {fechaCorta(e.pico)}
                </span>
              </p>
              <p>
                {e.descripcion} {e.consejo}
              </p>
              <p className="fiabilidad">
                <b>Fiabilidad:</b> {fiabilidad}.
              </p>
            </li>
          ))}
        </ol>
        <p className="nota-pie">
          Los lugares están escogidos a mano; el orden y la fiabilidad salen de lo que se registra de la especie en las
          cuadrículas de 10 km de cada lugar en esas fechas (GBIF): mide dónde hay más registros, no la probabilidad de
          verla. Las fechas son las habituales y cambian cada año con el tiempo.
        </p>
      </section>
    </main>
  );
}
