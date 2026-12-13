// «Dónde ir» en fauna (spec 030j): una lista del servidor con los lugares de tu comunidad (o de toda España, o cerca
// de un punto) para hoy, este finde o este mes, y los fenómenos de fauna en marcha. Funciona sin JavaScript (decisión
// 0014); la comunidad se recuerda en la cookie `rasante_ccaa` (la escribe el proxy). Sin previsión del tiempo: es lo
// que suele verse en el mes (la herramienta con tiempo está en /fauna/aqui). Las URLs antiguas (?modo=, ?especie=…) se
// redirigen: la carta vive en /fauna/carta.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { comunidades } from "@/features/consulta/resultados";
import { resolverZona } from "@/features/consulta/portada";
import { activoEn, activoEnMes, cargarEventos, fechaCorta, rutaEvento } from "@/features/eventos/datos";
import FiltroFauna from "@/features/fauna/FiltroFauna";
import FilaLugar from "@/features/fauna/FilaLugar";
import MapaLugares from "@/features/fauna/MapaLugares";
import MapaPlegable from "@/ui/mapa/MapaPlegable";
import { redireccion } from "@/features/fauna/redirecciones";
import { diasFinde } from "@/features/fauna/finde";
import { listaCerca, listaLugares } from "@/features/fauna/lista";
import { MESES } from "@/lib/fechas";
import { fechaLocal } from "@/lib/sol";
import { COOKIE_CCAA, COOKIE_CERCA, leerCerca } from "@/lib/zona";

export const metadata: Metadata = {
  title: "Dónde ir a ver fauna en España: hoy, este finde, este mes",
  description:
    "Los lugares de tu comunidad con más fauna ahora, y los fenómenos en marcha (berrea, grullas, celo…): sin previsión, lo que suele verse cada mes.",
};

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const CUANDO = ["hoy", "finde", "mes"] as const;
type Cuando = (typeof CUANDO)[number];
const TEXTO: Record<Cuando, string> = { hoy: "Hoy", finde: "Este finde", mes: "Este mes" };
const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function DondeIrFauna({ searchParams }: Props) {
  const q = await searchParams;
  const aOtra = redireccion(q);
  if (aOtra) redirect(aOtra);
  const cuando: Cuando = CUANDO.find((c) => c === un(q.cuando)) ?? "hoy";
  const todas = comunidades();
  // ?ccaa= manda sobre la cookie (vacío = toda España); sin él, la comunidad recordada
  const pedida = un(q.ccaa);
  const galletas = await cookies();
  const zonaPedida = resolverZona(pedida !== undefined ? pedida : galletas.get(COOKIE_CCAA)?.value, todas);
  // ?cerca= (1 decimal, ~11 km) manda; sin él y sin ?ccaa=, la cookie `rasante_cerca` (spec 031a)
  const cerca = leerCerca(un(q.cerca)) ?? (pedida === undefined ? leerCerca(galletas.get(COOKIE_CERCA)?.value) : null);
  const zona = cerca ? null : zonaPedida;
  const hoy = fechaLocal(new Date());
  const dias = cuando === "finde" ? diasFinde(hoy) : [hoy];
  const mes = Number(dias[0].slice(5, 7)) - 1;
  const lugares = cerca ? listaCerca(cerca.lat, cerca.lon, mes, 100) : listaLugares(zona, mes);
  const fenomenos = (cargarEventos()?.naturaleza ?? [])
    .filter((e) => e.categoria === "fauna" && (!zona || e.ccaa === zona))
    .filter((e) => (cuando === "mes" ? activoEnMes(e, mes) : dias.some((d) => activoEn(e, d))));
  const donde = cerca ? "cerca de ti" : zona ? `en ${zona}` : "en toda España";
  const cuandoTexto = cuando === "finde" ? "este finde" : cuando === "mes" ? `en ${MESES[mes]}` : "hoy";
  const enlace = (c: Cuando) => `/fauna${c === "hoy" ? "" : `?cuando=${c}`}`;
  return (
    <main className="dondeir-fauna pagina-mapa" data-seccion="fauna">
      <div className="columna">
        <header className="portada-cabecera">
          <h1>Fauna en {MESES[mes]}</h1>
          <nav className="cuando desliza" aria-label="¿Cuándo?">
            {CUANDO.map((c) => (
              <Link key={c} href={enlace(c)} aria-current={c === cuando ? "page" : undefined}>
                {TEXTO[c]}
              </Link>
            ))}
          </nav>
        </header>
        <FiltroFauna comunidades={todas} cuando={cuando} cerca={!!cerca} zona={zona} />
        <p className="entradilla">
          Lugares con más fauna {cuandoTexto}, según lo que se registra cada {MESES[mes]} (GBIF y eBird).
          {cuando === "finde" && (
            <>
              {" "}
              <Link href="/fauna/aqui?modo=finde">Con la previsión del tiempo →</Link>
            </>
          )}
        </p>

        {fenomenos.length > 0 && (
          <section aria-labelledby="fauna-marcha">
            <h2 className="rotulo" id="fauna-marcha">
              En marcha {cuandoTexto}
            </h2>
            <ul className="lista-fenomenos">
              {fenomenos.slice(0, 6).map((e) => (
                <li key={e.id}>
                  <Link href={rutaEvento(e)}>{e.nombre}</Link>{" "}
                  <small>
                    hasta el {fechaCorta(e.hasta)}
                    {e.ccaa && !zona ? `\u00a0· ${e.ccaa}` : ""}
                  </small>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="fauna-lugares">
          <h2 className="rotulo" id="fauna-lugares">
            Lugares
          </h2>
          {lugares.length ? (
            <ol className="lista-lugares-fauna">
              {lugares.map((f, i) => (
                <FilaLugar key={f.l.id} fila={f} n={i + 1} mostrarZona={!zona && !cerca} />
              ))}
            </ol>
          ) : (
            <p className="nota-pie">
              No hay lugares con datos {donde}. <Link href="/fauna">Prueba con toda España</Link>.
            </p>
          )}
        </section>

        <p className="nota-pie">
          <Link href="/fauna/carta">Por especie →</Link> ·{" "}
          <Link href="/fauna/aqui">Qué veo en un lugar y un día →</Link>
        </p>
      </div>
      <MapaPlegable>
        <MapaLugares
          lugares={lugares.map((f) => ({
            id: f.l.id,
            nombre: f.l.n,
            tipo: f.l.t,
            lat: f.l.lat,
            lon: f.l.lon,
            nivel: f.nivel,
          }))}
        />
      </MapaPlegable>
    </main>
  );
}
