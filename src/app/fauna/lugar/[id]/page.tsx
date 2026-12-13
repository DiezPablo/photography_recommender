// Ficha de un lugar de fauna en España (punto de eBird, espacio protegido u observatorio): qué se ve cada mes en
// sus cuadrículas, fenómenos, aves vistas estos días, cómo llegar y lugares cercanos. Se genera al visitarla (ISR).
import LuzCerca from "@/features/lugares/componentes/LuzCerca";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import VeredictoFauna from "@/features/fauna/VeredictoFauna";
import { ccaaDeLugar, nivelDe } from "@/features/fauna/lista";
import { escalaCuartil } from "@/features/escala";
import MapaEventos from "@/ui/mapa/MapaEventos";
import CalendarioPorGrupo from "@/features/fauna/CalendarioPorGrupo";
import FenomenosEspana from "@/features/fauna/FenomenosEspana";
import ListaRarezas from "@/features/fauna/ListaRarezas";
import GuardarSinConexion from "@/ui/GuardarSinConexion";
import Migas from "@/ui/Migas";
import TarjetaHide from "@/features/fauna/TarjetaHide";
import { hidesCerca } from "@/features/fauna/hides";
import MareasFauna from "@/features/fauna/MareasFauna";
import { accesoDe, rutaAparcamiento, textoAcceso } from "@/features/acceso/datos";
import { fenomenosCerca } from "@/features/fauna/fenomenos";
import { listaFenomenos } from "@/features/fauna/eventoFauna";
import {
  actividadPunto,
  actividadRegion,
  especiesPunto,
  calendarioLugar,
  cargarEspana,
  contornoDe,
  lugarPorId,
  lugaresCerca,
  esperadasLugar,
  rarezasCerca,
  claveDe,
  recientesLugar,
} from "@/features/fauna/datos";
import { MESES } from "@/lib/fechas";
import { fechaLocal } from "@/lib/sol";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = true;
// una vez al día: «hoy» (luz, mareas, mes actual) y lo visto estos días cambian
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

const GRUPOS: [string, string][] = [
  ["Aves", "Aves"],
  ["Mammalia", "Mamíferos"],
  ["Reptilia", "Reptiles"],
  ["Amphibia", "Anfibios"],
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = lugarPorId(decodeURIComponent((await params).id));
  if (!l) return {};
  return {
    title: `Fauna en ${l.n}: qué ver y cuándo`,
    description: `${l.n} (${l.t.toLowerCase()}): qué especies se ven cada mes, fenómenos, aves vistas estos días y lugares cercanos para ver fauna.`,
  };
}

const fechaCorta = (f: string) => `${Number(f.slice(8, 10))} ${MESES[Number(f.slice(5, 7)) - 1].slice(0, 3)}`;

export default async function PaginaLugar({ params }: Props) {
  const id = decodeURIComponent((await params).id);
  const l = lugarPorId(id);
  if (!l) notFound();
  const hoy = fechaLocal(new Date());
  const mesHoy = Number(hoy.slice(5, 7)) - 1;
  const { filas } = calendarioLugar(l);
  const recientes = recientesLugar(l).slice(0, 25);
  const fenomenos = fenomenosCerca(listaFenomenos(), l.lat, l.lon, l.r);
  const cerca = lugaresCerca(l.lat, l.lon, mesHoy, 9)
    .filter((x) => x.id !== l.id)
    .slice(0, 8);
  const acceso = accesoDe("fauna", l.id);
  // el nivel de la escala: especies esperadas del lugar entre las de los lugares de España en el mes (cuartiles)
  const esperadas = esperadasLugar(l, mesHoy);
  const peldano = esperadas > 0 ? escalaCuartil(nivelDe(esperadas, mesHoy)) : undefined;
  const hides = hidesCerca(l.lat, l.lon, 60).slice(0, 6);
  const actividad = actividadPunto(l.id);
  const region = actividadRegion(actividad?.r);
  const especiesEbird = especiesPunto(l.id);
  const rarezas = rarezasCerca(l.lat, l.lon, 30).slice(0, 12);
  const espana = cargarEspana();
  const cita = espana?.fuente?.cita;
  const probables = filas.filter((f) => (f.meses[mesHoy] ?? 0) >= 5).length;
  const nombreEs = new Map(Object.values(espana?.especies ?? {}).map((x) => [x.c, x.n]));
  const enlace = l.id.startsWith("eb-")
    ? { href: `https://ebird.org/hotspot/${l.id.slice(3)}`, texto: "Ficha en eBird" }
    : l.id.startsWith("wd-")
      ? { href: `https://www.wikidata.org/wiki/${l.id.slice(3)}`, texto: "Wikidata" }
      : null;
  return (
    <main className="calendario espana">
      <Migas items={[{ texto: "Fauna", href: "/fauna" }, { texto: "Dónde ir", href: "/fauna" }, { texto: l.n }]} />
      <VeredictoFauna
        rotulo={<>{[l.t, ccaaDeLugar(l)].filter(Boolean).join(" · ")}</>}
        nombre={l.n}
        peldano={peldano}
        kicker={`Ahora · ${MESES[mesHoy]}`}
        titulo={`${probables} ${probables === 1 ? "especie frecuente" : "especies frecuentes"} en ${MESES[mesHoy]}`}
        detalle={[
          peldano ? "Nivel entre los lugares de España este mes" : null,
          l.e ? `${l.e} aves vistas en eBird` : null,
          fenomenos.some((f) => f.meses.includes(mesHoy + 1)) ? "hay un fenómeno de temporada ahora" : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      >
        {(actividad || region || acceso) && (
          <dl className="ficha-datos">
            {actividad && (
              <div>
                <dt>eBird aquí</dt>
                <dd className="actividad-ebird">
                  {actividad.l7 > 0
                    ? `${actividad.l7} ${actividad.l7 === 1 ? "lista" : "listas"} de eBird en los últimos 7 días (${actividad.l30} en 30)`
                    : `${actividad.l30} ${actividad.l30 === 1 ? "lista" : "listas"} de eBird en los últimos 30 días`}
                  {" · la última, el "}
                  {fechaCorta(actividad.u)}
                  {actividad.e > 0 ? `, con ${actividad.e} especies` : ""}
                </dd>
              </div>
            )}
            {region && (
              <div>
                <dt>En {region.nombre}</dt>
                <dd className="actividad-region">
                  {region.listas.toLocaleString("es-ES")} listas en {region.dias} días · hasta {region.especiesMax}{" "}
                  especies en un día
                </dd>
              </div>
            )}
            {acceso && (
              <div>
                <dt>Acceso</dt>
                <dd className="acceso">{textoAcceso(acceso)}</dd>
              </div>
            )}
          </dl>
        )}
        <p className="enlaces-lugar">
          <Link
            className="boton"
            href={`/fauna/aqui?lat=${l.lat.toFixed(3)}&lon=${l.lon.toFixed(3)}&radio=${l.r <= 5 ? 5 : l.r <= 10 ? 10 : 20}&lugar=${encodeURIComponent(l.n)}`}
          >
            Qué veo aquí un día →
          </Link>{" "}
          <span className="enlaces-secundarios">
            <a
              href={
                acceso ? rutaAparcamiento(acceso) : `https://www.openstreetmap.org/directions?to=${l.lat}%2C${l.lon}`
              }
              target="_blank"
              rel="noopener"
            >
              Cómo llegar ↗
            </a>
            {enlace && (
              <a href={enlace.href} target="_blank" rel="noopener">
                {enlace.texto} ↗
              </a>
            )}
            <GuardarSinConexion />
          </span>
        </p>
      </VeredictoFauna>

      <MapaEventos
        etiqueta={l.n}
        eventos={[
          {
            id: l.id,
            nombre: l.n,
            lat: l.lat,
            lon: l.lon,
            radio_km: l.r,
            categoria: "fauna",
            href: null,
            forma: contornoDe(l),
          },
        ]}
      />
      {contornoDe(l) && (
        <p className="nota-pie credito-contorno">
          Contorno: Red Natura 2000, <a href="https://www.eea.europa.eu/">Agencia Europea de Medio Ambiente</a> (CC BY
          4.0).
        </p>
      )}

      <FenomenosEspana fenomenos={fenomenos} mesHoy={mesHoy} />

      <CalendarioPorGrupo
        mesHoy={mesHoy}
        grupos={GRUPOS.map(([clase, titulo]) => ({
          clase,
          titulo,
          filas: filas
            .filter((f) => f.clase === clase)
            .map((f) => ({ nombre: f.nombre, href: `/fauna/especie/${f.clave}`, meses: f.meses, muestra: f.muestra })),
        })).filter((g) => g.filas.length)}
      />
      {!filas.length && <p className="nota-pie">Aún no hay datos de especies para este lugar.</p>}

      {recientes.length > 0 && (
        <details className="seccion plegable">
          <summary className="rotulo">Visto estos días cerca ({recientes.length})</summary>
          <ul className="lista-recientes">
            {recientes.map((o) => (
              <li key={`${o.c}-${o.f}`}>
                {nombreEs.get(o.c) ? (
                  <>
                    <b>{nombreEs.get(o.c)}</b> <i>{o.c}</i>
                  </>
                ) : (
                  <i>{o.c}</i>
                )}{" "}
                · {fechaCorta(o.f)}
                {o.l ? ` en ${o.l.replace(/--/g, " · ")}` : ""}
              </li>
            ))}
          </ul>
          <p className="nota-pie">
            A menos de {l.r + 5} km: aves de <a href="https://ebird.org">eBird</a> (Cornell Lab of Ornithology, la
            última de cada especie en la provincia) y mamíferos, reptiles y anfibios de{" "}
            <a href="https://www.inaturalist.org">iNaturalist</a> (sin especies sensibles).
          </p>
        </details>
      )}

      {especiesEbird && especiesEbird.length > 0 && (
        <details className="seccion plegable especies-punto">
          <summary className="rotulo">Especies registradas aquí en eBird ({especiesEbird.length})</summary>
          <ul className="lista-especies-punto">
            {especiesEbird.map((e) => (
              <li key={e.c}>
                {e.clave ? <Link href={`/fauna/especie/${e.clave}`}>{e.n}</Link> : e.n} <i>{e.c}</i>
              </li>
            ))}
          </ul>
          <p className="nota-pie">
            Todas las especies que alguien ha anotado alguna vez en este punto, en cualquier época: dice qué puede
            aparecer, no qué hay ahora. Fuente: <a href="https://ebird.org">eBird</a> (Cornell Lab of Ornithology); sin
            especies sensibles.
          </p>
        </details>
      )}

      <LuzCerca id={l.id} lat={l.lat} lon={l.lon} />

      {hides.length > 0 && (
        <section className="seccion">
          <h2 className="rotulo">Hides y salidas guiadas cerca</h2>
          <ul className="lista-hides">
            {hides.map((h) => (
              <TarjetaHide key={h.id} h={h} km={h.km} />
            ))}
          </ul>
          <p className="nota-pie">
            <Link href="/fauna/hides">Todos los hides y salidas →</Link>
          </p>
        </section>
      )}

      <MareasFauna lat={l.lat} lon={l.lon} fecha={hoy} />

      {rarezas.length > 0 && (
        <details className="seccion plegable">
          <summary className="rotulo">Rarezas a menos de 30 km esta semana ({rarezas.length})</summary>
          <ListaRarezas
            obs={rarezas}
            claves={Object.fromEntries(rarezas.map((o) => [o.c, claveDe(o.c)]))}
            conDistancia
          />
          <p className="nota-pie">
            Observaciones notables de <a href="https://ebird.org">eBird</a>.{" "}
            <Link href="/fauna/rarezas">Todas las de España →</Link>
          </p>
        </details>
      )}

      {cerca.length > 0 && (
        <details className="seccion plegable">
          <summary className="rotulo">Otros lugares cerca ({cerca.length})</summary>
          <ul className="lista-lugares">
            {cerca.map((c) => (
              <li key={c.id}>
                <Link href={`/fauna/lugar/${encodeURIComponent(c.id)}`}>{c.n}</Link>{" "}
                <small>
                  {c.t} · a {c.km.toLocaleString("es-ES")} km
                  {c.especies ? ` · ${c.especies} especies este mes` : ""}
                </small>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="nota-pie">
        Frecuencia relativa: qué parte de las observaciones de su grupo en esas cuadrículas y ese mes son de cada
        especie (refleja también dónde y cuándo va la gente). {cita}. Lugares: eBird, Wikidata (CC0) y OpenStreetMap
        (ODbL).
      </p>
    </main>
  );
}
