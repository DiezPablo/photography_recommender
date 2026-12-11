// La Vía Láctea aquí (spec 029b): /luz/via-lactea?punto=lat,lon[&spot=<id>][&noche=AAAA-MM-DD]. Cómo se ve el núcleo en
// un punto (cielo, cúpula de luz, relieve) y en qué noches de los próximos doce meses. Dinámica, sin previsión por
// punto: las nubes, solo como estadística del mes. Sin JavaScript se ve igual (el mapa es un añadido).
import type { Metadata } from "next";
import Link from "next/link";
import { cargarClima, climaDe } from "@/features/clima/datos";
import { type Nivel, valorar } from "@/features/vialactea/cielo";
import { EJEMPLOS, leerVia } from "@/features/vialactea/consulta";
import { cargarRejilla, cieloDeSpotCercano, oscuroCerca, spotDe } from "@/features/vialactea/datos";
import { detalle } from "@/features/vialactea/noches";
import PuntoSelector from "@/features/vialactea/PuntoSelector";
import { calendario, fraseNubes, mejoresVentanas } from "@/features/vialactea/resumen";
import { bortleDe } from "@/features/vialactea/rejilla";
import { Calendario, Detalle, Titular, Ventanas } from "@/features/vialactea/Vistas";
import { fechaLocal, zonaHoraria } from "@/lib/sol";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "La Vía Láctea aquí",
  description:
    "Cómo se ve el núcleo de la Vía Láctea en un punto de España y en qué noches de los próximos doce meses.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TEXTO_NIVEL: Record<Nivel, string> = {
  "muy bien": "✓ Se ve muy bien",
  bien: "✓ Se ve bien",
  regular: "~ Se ve regular",
  mal: "✗ Se ve mal",
};

const dia = (f: string, d: number) => new Date(Date.parse(`${f}T12:00:00Z`) + d * 864e5).toISOString().slice(0, 10);

export default async function PaginaVia({ searchParams }: Props) {
  const c = leerVia(await searchParams);
  const listo = c.lat !== null && c.lon !== null;
  return (
    <main className="buscar plan alinear via-lactea">
      <header className="titular">
        <p className="rotulo">Núcleo de la Vía Láctea · los próximos doce meses</p>
        <h1>La Vía Láctea aquí</h1>
        <p className="entradilla">
          Elige un punto del mapa y te decimos cómo se ve el núcleo desde allí y qué noches del año son buenas, con la
          luna, la oscuridad del cielo y el relieve.
        </p>
      </header>
      <PuntoSelector punto={c.punto} spot={c.spot || undefined} />
      {c.error && (
        <p className="vacio" role="alert">
          {c.error}
        </p>
      )}
      {!listo && !c.error && (
        <p className="nota-pie">
          Ejemplos:{" "}
          {EJEMPLOS.map((e, i) => (
            <span key={e.punto}>
              {i > 0 && "; "}
              <Link href={`/luz/via-lactea?punto=${encodeURIComponent(e.punto)}`}>{e.nombre}</Link>
            </span>
          ))}
          . Las coordenadas también se pegan de cualquier mapa.
        </p>
      )}
      {listo && <Resultado lat={c.lat!} lon={c.lon!} spotId={c.spot} noche={c.noche} />}
    </main>
  );
}

function Resultado({ lat, lon, spotId, noche }: { lat: number; lon: number; spotId: string; noche: string | null }) {
  const tz = zonaHoraria(lon);
  const rejilla = cargarRejilla();
  const spot = spotDe(lat, lon, spotId);
  const cercano = cieloDeSpotCercano(lat, lon);
  const deRejilla = bortleDe(rejilla, lat, lon);
  const bortle = deRejilla || cercano?.spot.bortle || null;
  const origen = deRejilla
    ? "(rejilla de contaminación lumínica)"
    : cercano
      ? `(del spot ${cercano.spot.nombre}, a ${cercano.km.toLocaleString("es-ES", { maximumFractionDigits: 0 })} km)`
      : "";
  const hz = spot?.horizonte ?? null;
  const v = valorar({ bortle, origen, lat, lon, rejilla, horizonte: hz, conSpot: !!spot });
  const oscuro = !v.nivel || v.nivel === "regular" || v.nivel === "mal" ? oscuroCerca(lat, lon) : null;
  const punto = { lat, lon, spot: spot?.id };
  const clima = climaDe(cargarClima(), lat, lon);
  const enlaceObjeto = `/luz/alinear?astro=via&punto=${encodeURIComponent(`${lat.toFixed(4)}, ${lon.toFixed(4)}`)}`;
  const hoy = fechaLocal(new Date(), 0, lon);

  if (noche) {
    const d = detalle(lat, lon, noche, tz, hz);
    const nube = fraseNubes(clima?.noche[Number(noche.slice(5, 7)) - 1], Number(noche.slice(5, 7)) - 1);
    return (
      <>
        <Detalle d={d} tz={tz} p={punto} anterior={dia(noche, -1)} siguiente={dia(noche, 1)} nube={nube} />
        <p className="nota-pie">
          <Link href={enlaceObjeto}>Sobre un objeto</Link>: la Vía Láctea justo encima de un edificio o un pico.
        </p>
      </>
    );
  }

  const meses = calendario(lat, lon, hoy, v.nivel, hz);
  return (
    <>
      <Titular
        v={v}
        oscuro={oscuro}
        nivelTexto={v.nivel ? TEXTO_NIVEL[v.nivel] : "~ No sabemos cómo es el cielo aquí"}
      />
      {!v.nivel && (
        <p className="nota-pie">
          Mira el{" "}
          <a href="https://djlorenz.github.io/astronomy/lp/" rel="noopener">
            atlas de contaminación lumínica
          </a>{" "}
          antes de ir.
        </p>
      )}
      <Ventanas ventanas={mejoresVentanas(meses)} nivel={v.nivel} tz={tz} p={punto} oscuro={oscuro} />
      <Calendario meses={meses} nubes={clima?.noche ?? null} p={punto} />
      <p className="nota-pie">
        <Link href={enlaceObjeto}>Sobre un objeto</Link>: la Vía Láctea justo encima de un edificio o un pico. Noche
        cerrada es el sol a más de 18° bajo el horizonte; el núcleo cuenta a partir de 10° (o del relieve) y la luna, si
        está sobre el horizonte con más del 15 % iluminado, estropea la noche. Las nubes son solo la estadística del mes
        (2021-2025): para una noche concreta, mira la previsión unos días antes.
        {rejilla?.atribucion ? ` ${rejilla.atribucion}.` : ""}
      </p>
    </>
  );
}
