// La Vía Láctea respondiendo a la pregunta (specs 029b y 031c): /luz/via-lactea?punto=lat,lon[&spot=<id>][&noche=AAAA-MM-DD]
// [&mas=16]. Una frase («el núcleo se ve la noche del…, de 4:10 a 6:00, mirando al sureste…»), el dibujo de tres puntos,
// el veredicto del cielo aparte, otras noches buenas y el calendario plegado. Sin `punto`, la ubicación guardada
// (cookie `rasante_cerca`). Dinámica y sin previsión por punto: las nubes, solo como estadística del mes. Sin
// JavaScript se ve igual (el mapa es un añadido).
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { cargarClima, climaDe } from "@/features/clima/datos";
import { type Nivel, valorar } from "@/features/vialactea/cielo";
import { EJEMPLOS, conUbicacionGuardada, leerVia, urlVia } from "@/features/vialactea/consulta";
import { cargarRejilla, cieloDeSpotCercano, oscuroCerca, spotDe } from "@/features/vialactea/datos";
import { detalle } from "@/features/vialactea/noches";
import PuntoSelector from "@/features/vialactea/PuntoSelector";
import { calendario, fraseNubes } from "@/features/vialactea/resumen";
import { bortleDe } from "@/features/vialactea/rejilla";
import Dibujo from "@/features/vialactea/Dibujo";
import { nocheEnCurso, otrasNoches, respuestaVia } from "@/features/vialactea/respuesta";
import { Calendario, OtrasNoches, PieRespuesta, SelectorNoche, Titular } from "@/features/vialactea/Vistas";
import Aviso from "@/ui/Aviso";
import { fechaLocal, zonaHoraria } from "@/lib/sol";
import { COOKIE_CERCA } from "@/lib/zona";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "La Vía Láctea desde un punto",
  description:
    "Qué noche, de qué hora a qué hora y hacia dónde se ve el núcleo de la Vía Láctea desde un punto de España.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TEXTO_NIVEL: Record<Nivel, string> = {
  "muy bien": "Se ve muy bien",
  bien: "Se ve bien",
  regular: "Se ve regular",
  mal: "Se ve mal",
};

const dia = (f: string, d: number) => new Date(Date.parse(`${f}T12:00:00Z`) + d * 864e5).toISOString().slice(0, 10);

const coordenadas = (lat: number, lon: number) =>
  `${Math.abs(lat).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${lat >= 0 ? "N" : "S"} · ` +
  `${Math.abs(lon).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${lon < 0 ? "O" : "E"}`;

export default async function PaginaVia({ searchParams }: Props) {
  const c = conUbicacionGuardada(leerVia(await searchParams), (await cookies()).get(COOKIE_CERCA)?.value);
  const listo = c.lat !== null && c.lon !== null;
  return (
    <main className="buscar plan alinear via-lactea">
      <header className="titular">
        <p className="rotulo">Noche · la Vía Láctea</p>
        <h1>{listo ? `La Vía Láctea desde ${coordenadas(c.lat!, c.lon!)}` : "¿Desde dónde?"}</h1>
        {listo ? (
          <p className="entradilla via-origen">
            {c.deCookie ? "Desde tu ubicación aproximada. " : ""}
            <Link
              href={
                urlVia({ lat: c.lat!, lon: c.lon!, spot: c.spot || undefined, noche: c.noche ?? undefined }) +
                "&cambiar=1"
              }
            >
              Cambiar
            </Link>
          </p>
        ) : (
          <p className="entradilla">
            Elige un punto y te decimos qué noche, de qué hora a qué hora y hacia dónde se ve el núcleo desde allí.
          </p>
        )}
      </header>
      {(!listo || c.cambiar) && (
        <>
          <p className="ejemplos">
            <span className="rotulo">Ejemplos</span>
            {EJEMPLOS.map((e) => (
              <Link key={e.punto} className="pastilla" href={`/luz/via-lactea?punto=${encodeURIComponent(e.punto)}`}>
                {e.nombre}
              </Link>
            ))}
          </p>
          <PuntoSelector punto={c.deCookie ? "" : c.punto} spot={c.spot || undefined} />
        </>
      )}
      {c.error && (
        <p className="vacio" role="alert">
          {c.error}
        </p>
      )}
      {listo && <Resultado lat={c.lat!} lon={c.lon!} spotId={c.spot} noche={c.noche} mas={c.mas} />}
    </main>
  );
}

function Resultado({
  lat,
  lon,
  spotId,
  noche,
  mas,
}: {
  lat: number;
  lon: number;
  spotId: string;
  noche: string | null;
  mas: number;
}) {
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
  const enCurso = nocheEnCurso(new Date(), lon);
  // la respuesta no depende del cielo (`v`): la luna, la noche cerrada y la altura del núcleo (o del relieve) la deciden
  const r = respuestaVia(lat, lon, noche, tz, hz, enCurso);
  const d = r.fecha ? detalle(lat, lon, r.fecha, tz, hz) : null;
  const mes = r.fecha ? Number(r.fecha.slice(5, 7)) - 1 : null;
  const nube = mes !== null ? fraseNubes(clima?.noche[mes], mes) : null;
  const otras = r.fecha ? otrasNoches(lat, lon, r.fecha, mas, hz) : [];
  const meses = calendario(lat, lon, enCurso, null, hz);
  return (
    <>
      {r.aviso && (
        <p className="via-aviso" role="status">
          {r.aviso}
        </p>
      )}
      <section className="dia-plan via-respuesta" aria-labelledby="via-frase">
        <h2 id="via-frase" className="via-frase">
          {r.frase}
        </h2>
        {r.resumen && <Dibujo r={r.resumen} tz={tz} frase={r.frase} hz={hz} />}
        {d && <PieRespuesta d={d} tz={tz} nube={nube} />}
        {r.fecha && (
          <SelectorNoche
            p={punto}
            fecha={r.fecha}
            anterior={dia(r.fecha, -1)}
            siguiente={dia(r.fecha, 1)}
            pedida={!!noche}
            hoy={enCurso}
          />
        )}
      </section>
      <Titular v={v} oscuro={oscuro} nivelTexto={v.nivel ? TEXTO_NIVEL[v.nivel] : "No sabemos cómo es el cielo aquí"} />
      {!v.nivel && (
        <Aviso tipo="info">
          Mira el{" "}
          <a href="https://djlorenz.github.io/astronomy/lp/" rel="noopener">
            atlas de contaminación lumínica
          </a>{" "}
          antes de ir.
        </Aviso>
      )}
      <OtrasNoches
        filas={otras}
        tz={tz}
        p={punto}
        mas={mas}
        conMas={otras.length >= mas}
        noche={noche ?? undefined}
        corta={otras.some((x) => x.clase !== "buena")}
      />
      <p className="via-objeto">
        <Link className="boton" href={enlaceObjeto}>
          Sobre un objeto desde aquí →
        </Link>
      </p>
      <details className="via-calendario">
        <summary>Calendario de los próximos doce meses</summary>
        <Calendario meses={meses} nubes={clima?.noche ?? null} p={punto} hoy={hoy} marcada={r.fecha ?? undefined} />
      </details>
      <p className="nota-pie">
        La noche cerrada es el sol a más de 18° bajo el horizonte; el núcleo cuenta a partir de 10° (o del relieve) y la
        luna, si está sobre el horizonte con más del 15 % iluminado, estropea la noche. Las nubes son solo la
        estadística del mes (2021-2025): para una noche concreta, mira la previsión unos días antes.
        {rejilla?.atribucion ? ` ${rejilla.atribucion}.` : ""}
      </p>
    </>
  );
}
