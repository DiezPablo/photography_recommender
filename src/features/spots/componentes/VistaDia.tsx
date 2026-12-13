// Portada: titular del día, tabla de los próximos días (que hace de filtro), ranking y mapa.
import Link from "next/link";
import { NOMBRE_HABITUAL, rutaHabitual, type TipoHabitual } from "@/features/clima/habitual";
import AvisoAurora from "@/features/eventos/componentes/AvisoAurora";
import { avisoAurora, cargarEventos } from "@/features/eventos/datos";
import {
  avisoPrevisionVieja,
  cargar,
  etiquetaDia,
  type Filtro,
  miniatura,
  NOMBRE_MOMENTO,
  notaDe,
} from "@/features/spots/datos";
import { filasRanking, TOP_HTML, urlRanking } from "@/features/spots/ranking";
import Almanaque, { type Mejor } from "@/features/spots/componentes/Almanaque";
import SelectorMomento from "@/features/spots/componentes/SelectorMomento";
import SitiosNoche from "@/features/spots/componentes/SitiosNoche";
import { MAX_SITIOS_NOCHE } from "@/features/spots/noche";
import { sitiosNoche } from "@/features/lugares/datos";
import Mapa from "@/features/spots/componentes/MapaSpots";
import Ranking from "@/features/spots/componentes/Ranking";
import Aviso from "@/ui/Aviso";
import MapaPlegable from "@/ui/mapa/MapaPlegable";
import { MESES } from "@/lib/fechas";

export function rutaDia(d: number, f: Filtro) {
  return `/luz/dia/${d}/${f}`;
}

const MOMENTO_BUSCAR: Partial<Record<Filtro, string>> = {
  amanecer: "amanecer",
  atardecer: "atardecer",
  astro: "noche",
};

/** Solo se avisa cuando la previsión no es fiable (a 4-5 días); hoy y mañana no hace falta decirlo. */
const AVISO_FIABILIDAD = {
  media: "Previsión dudosa: revísalo la víspera.",
  baja: "Previsión dudosa: a más de 3 días las nubes cambian.",
};

/** Momento de «lo habitual» que corresponde al de la pantalla (niebla, luna y todos van al atardecer). */
const HABITUAL: Partial<Record<Filtro, TipoHabitual>> = {
  amanecer: "amanecer",
  atardecer: "atardecer",
  astro: "noche",
};

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export default function VistaDia({ d, filtro }: { d: number; filtro: Filtro }) {
  const { informe, spots } = cargar();
  if (!informe || spots.length === 0) {
    return (
      <main className="portada">
        <p className="vacio">Aún no hay datos publicados. El primer cálculo se hace en GitHub Actions.</p>
      </main>
    );
  }
  const filas = filasRanking(d, filtro);
  const top = filas.slice(0, TOP_HTML);
  const fiab = spots[0].dias[d]?.fiabilidad ?? "alta";
  const et = etiquetaDia(informe.fechas[d]);
  const excelentes = filas.filter((f) => f.nota >= 8).length;
  const mejores: Mejor[] = informe.fechas.map((_, i) => {
    let b: Mejor = null;
    let excelentes = 0;
    for (const s of spots) {
      const n = notaDe(s.dias[i], filtro)?.nota.nota;
      if (n === undefined) continue;
      if (n >= 8) excelentes++;
      if (!b || n > b.nota) b = { nota: n, nombre: s.nombre, excelentes: 0 };
    }
    return b && { ...b, excelentes };
  });
  const sitiosDeNoche = filtro === "astro" ? sitiosNoche() : [];
  const primero = top[0];
  const credito = primero ? (spots.find((s) => s.id === primero.id)?.descubierto?.galeria?.[0] ?? null) : null;
  const mesHabitual = Number(informe.fechas[d].slice(5, 7)) - 1;
  const tipoHabitual = HABITUAL[filtro] ?? "atardecer";
  const cuando = et.corto === "Hoy" ? "hoy" : et.corto === "Mañana" ? "mañana" : `el ${et.largo}`;
  const vieja = avisoPrevisionVieja(informe.generado);

  return (
    <main className="portada">
      <div className="columna">
        <nav className="momentos" aria-label="Momento y día">
          <SelectorMomento d={d} filtro={filtro} ruta={rutaDia} />
          <Almanaque fechas={informe.fechas} mejores={mejores} d={d} filtro={filtro} ruta={rutaDia} />
        </nav>
        <header className="titular">
          <h1>{filtro === "todos" ? `Lo mejor de ${cuando}` : `${NOMBRE_MOMENTO[filtro]}, ${cuando}`}</h1>
          <p className="subtitular">
            {cap(et.largo)} ·{" "}
            {excelentes === 0
              ? "ningún spot excelente"
              : `${excelentes} ${excelentes === 1 ? "spot excelente" : "spots excelentes"}`}
          </p>
          {vieja && <Aviso tipo="atencion">{vieja}</Aviso>}
          {fiab !== "alta" && <Aviso tipo="atencion">{AVISO_FIABILIDAD[fiab]}</Aviso>}
        </header>
        <AvisoAurora aurora={avisoAurora(cargarEventos()?.aurora, informe.fechas[0])} />
        <section aria-labelledby="donde-ir" className="bloque-ranking">
          <h2 id="donde-ir" className="sr">
            Dónde ir
          </h2>
          {filas.length === 0 ? (
            <p className="vacio">
              Sin previsión de {NOMBRE_MOMENTO[filtro].toLowerCase()} para el {et.largo}. Prueba otro día.
            </p>
          ) : (
            <Ranking
              filas={top}
              d={d}
              total={filas.length}
              urlTodos={urlRanking(d, filtro)}
              mostrarMomento={filtro === "todos"}
              fecha={informe.fechas[d]}
              momento={MOMENTO_BUSCAR[filtro] ?? "todos"}
              portada={
                primero && credito?.url
                  ? { id: primero.id, url: miniatura(credito.url, 960) ?? credito.url, credito }
                  : null
              }
              comunidades={[...new Set(filas.map((f) => f.ccaa).filter((c): c is string => !!c))].sort()}
            />
          )}
        </section>
        {sitiosDeNoche.length > 0 && <SitiosNoche sitios={sitiosDeNoche} />}
        <p className="enlace-habitual">
          ¿Otro mes?{" "}
          <Link href={rutaHabitual(mesHabitual, tipoHabitual)}>
            Lo habitual de {MESES[mesHabitual]} · {NOMBRE_HABITUAL[tipoHabitual].toLowerCase()} →
          </Link>
        </p>
      </div>
      <MapaPlegable>
        <Mapa
          puntos={[
            ...top.map((f) => ({
              id: f.id,
              nombre: f.nombre,
              lat: f.lat,
              lon: f.lon,
              nota: f.nota,
              texto: `${NOMBRE_MOMENTO[f.momento]} · ${f.hora}`,
            })),
            // sitios de noche sin previsión: marcador hueco, distinto del de los spots con nota del día
            ...sitiosDeNoche.slice(0, MAX_SITIOS_NOCHE).map((f) => ({
              id: f.id,
              nombre: f.nombre,
              lat: f.lat,
              lon: f.lon,
              sinPrevision: true,
              texto: `Sitio de noche · nota fija ${f.nota.toFixed(1).replace(".", ",")}, sin previsión`,
            })),
          ]}
          urlTodos={urlRanking(d, filtro)}
        />
      </MapaPlegable>
    </main>
  );
}
