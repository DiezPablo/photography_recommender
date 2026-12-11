// Portada: titular del día, tabla de los próximos días (que hace de filtro), ranking y mapa.
import Link from "next/link";
import { rutaHabitual } from "@/features/clima/habitual";
import AvisoAurora from "@/features/eventos/componentes/AvisoAurora";
import Temporada from "@/features/eventos/componentes/Temporada";
import { avisoAurora, cargarEventos } from "@/features/eventos/datos";
import { cargar, etiquetaDia, type Filtro, miniatura, NOMBRE_MOMENTO, notaDe } from "@/features/spots/datos";
import { filasRanking, TOP_HTML, urlRanking } from "@/features/spots/ranking";
import Almanaque, { type Mejor } from "@/features/spots/componentes/Almanaque";
import Destacado from "@/features/spots/componentes/Destacado";
import SelectorMomento from "@/features/spots/componentes/SelectorMomento";
import FormularioComunidad from "@/features/spots/componentes/FormularioComunidad";
import Mapa from "@/features/spots/componentes/MapaSpots";
import SitiosNoche, { MAX_SITIOS_NOCHE } from "@/features/spots/componentes/SitiosNoche";
import { sitiosNoche } from "@/features/lugares/datos";
import Ranking from "@/features/spots/componentes/Ranking";

export function rutaDia(d: number, f: Filtro) {
  return `/luz/dia/${d}/${f}`;
}

const TEXTO_FIABILIDAD = {
  alta: "previsión fiable",
  media: "fiabilidad media: revísalo la víspera",
  baja: "fiabilidad baja: a más de 3 días las nubes cambian",
};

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
  const et = etiquetaDia(informe.fechas[d], d);
  const buenos = filas.filter((f) => f.nota >= 6.5).length;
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
  const cuando = d === 0 ? "hoy" : d === 1 ? "mañana" : `el ${et.largo}`;

  return (
    <main className="portada">
      <div className="columna">
        <nav className="momentos" aria-label="Momento y día">
          <SelectorMomento d={d} filtro={filtro} ruta={rutaDia} />
          <Almanaque fechas={informe.fechas} mejores={mejores} d={d} filtro={filtro} ruta={rutaDia} />
        </nav>
        {filtro === "astro" && (
          <p className="enlace-habitual">
            <Link href="/luz/via-lactea">La Vía Láctea aquí →</Link>
          </p>
        )}
        <header className="titular">
          <p className="rotulo">
            {et.largo} · {buenos} de {filas.length} spots con buena nota · {TEXTO_FIABILIDAD[fiab]}
          </p>
          <h1>{filtro === "todos" ? `Lo mejor de ${cuando}` : `${NOMBRE_MOMENTO[filtro]}, ${cuando}`}</h1>
        </header>
        <AvisoAurora aurora={avisoAurora(cargarEventos()?.aurora, informe.fechas[0])} />
        {primero && <Destacado f={primero} foto={miniatura(credito?.url, 960)} credito={credito} />}
        <p className="enlace-habitual">
          ¿Otra fecha?{" "}
          <Link href={rutaHabitual(Number(informe.fechas[0].slice(5, 7)) - 1, "atardecer")}>
            Lo habitual de cada mes →
          </Link>
        </p>
        <Temporada hoy={informe.fechas[0]} />
        <section aria-label="Ranking" className="bloque-ranking">
          <h2 className="rotulo">
            Ranking · {NOMBRE_MOMENTO[filtro].toLowerCase()} · {cuando}
          </h2>
          <noscript>
            <FormularioComunidad
              fecha={informe.fechas[d]}
              filtro={filtro}
              comunidades={[...new Set(filas.map((f) => f.ccaa).filter((c): c is string => !!c))].sort()}
            />
          </noscript>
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
              comunidades={[...new Set(filas.map((f) => f.ccaa).filter((c): c is string => !!c))].sort()}
            />
          )}
        </section>
        {sitiosDeNoche.length > 0 && <SitiosNoche sitios={sitiosDeNoche} />}
      </div>
      <Mapa
        puntos={[
          ...top.map((f) => ({
            id: f.id,
            nombre: f.nombre,
            lat: f.lat,
            lon: f.lon,
            nota: f.nota,
            clase: f.clase,
            texto: `${NOMBRE_MOMENTO[f.momento]} · ${f.hora}`,
          })),
          // sitios de noche sin previsión: marcador hueco, distinto del de los spots con nota del día
          ...sitiosDeNoche.slice(0, MAX_SITIOS_NOCHE).map((f) => ({
            id: f.id,
            nombre: f.nombre,
            lat: f.lat,
            lon: f.lon,
            clase: "hueco",
            texto: `Sitio de noche · nota fija ${f.nota.toFixed(1)}, sin previsión`,
          })),
        ]}
        urlTodos={urlRanking(d, filtro)}
      />
    </main>
  );
}
