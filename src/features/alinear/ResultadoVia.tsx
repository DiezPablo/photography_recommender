// El resultado de «La Vía Láctea sobre…» (spec 026): el cielo de la zona, dónde ponerse según hacia dónde se mire y
// las ventanas de noches sin luna en las que el núcleo pasa por encima del objeto.
import Link from "next/link";
import { rumboTexto } from "@/features/alinear/calculo";
import type { CieloCerca } from "@/features/alinear/datos";
import Aviso from "@/ui/Aviso";
import CalendarioNoches, { type MesNoches } from "@/ui/CalendarioNoches";
import { MESES } from "@/lib/fechas";
import type { DireccionVia, VentanaVia } from "@/features/alinear/via";

const coord = (x: number) => x.toFixed(5);
const mapa = (lat: number, lon: number) =>
  `https://www.openstreetmap.org/?mlat=${coord(lat)}&mlon=${coord(lon)}#map=16/${coord(lat)}/${coord(lon)}`;
const metros = (m: number) =>
  m >= 1000 ? `${(m / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} km` : `${Math.round(m)} m`;
const diaLargo = (f: string) =>
  new Date(`${f}T12:00:00Z`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
const momento = (t: Date, tz: string) =>
  t.toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: tz });

function Cielo({ cielo }: { cielo: CieloCerca | null }) {
  if (!cielo)
    return (
      <p className="nota-pie">
        No conocemos el cielo de esa zona. El núcleo solo se ve bien lejos de las ciudades: mira un mapa de
        contaminación lumínica antes de ir.
      </p>
    );
  const donde = `${cielo.nombre}, a ${cielo.km.toLocaleString("es-ES", { maximumFractionDigits: 0 })} km`;
  return cielo.bortle >= 5 ? (
    <Aviso tipo="atencion">
      Cielo de la zona ≈ Bortle {cielo.bortle} ({cielo.descripcion}), según el spot más cercano ({donde}): con tanta luz
      el núcleo apenas se verá. Busca un objeto en un sitio más oscuro.
    </Aviso>
  ) : (
    <p className="nota-pie">
      Cielo de la zona ≈ Bortle {cielo.bortle} ({cielo.descripcion}), según el spot más cercano ({donde}).
    </p>
  );
}

function Direccion({ d }: { d: DireccionVia }) {
  return (
    <li className={`item-plan${d.destacada ? " destacada" : ""}`}>
      <b className="que-plan">{Math.round(d.altura)}°</b>
      <span>
        Al {rumboTexto((d.rumbo + 180) % 360)} del objeto, mirando al {rumboTexto(d.rumbo)} ({d.rumbo}°): a unos{" "}
        {metros(d.dPropuesta)},{" "}
        <a href={mapa(d.lat, d.lon)} rel="noopener">
          {coord(d.lat)}, {coord(d.lon)}
        </a>
        <small>
          El núcleo pasa a {d.altura.toFixed(0)}° sobre el horizonte
          {d.destacada ? ", de lo más alto que llega aquí" : ""}. Más cerca de {metros(d.dMinima)}, el objeto lo tapa.
        </small>
      </span>
    </li>
  );
}

/** Los doce meses desde `desde`, con las noches de las ventanas como buenas y el resto sin noche útil. */
function mesesDeVentanas(ventanas: VentanaVia[], desde: string): { meses: MesNoches[]; avisos: string[] } {
  const buenas = new Set<string>();
  for (const v of ventanas)
    for (let t = Date.parse(`${v.inicio}T12:00:00Z`); t <= Date.parse(`${v.fin}T12:00:00Z`); t += 864e5)
      buenas.add(new Date(t).toISOString().slice(0, 10));
  const [a0, m0] = desde.split("-").map(Number);
  const meses: MesNoches[] = [];
  for (let k = 0; k < 12; k++) {
    const mes = (m0 - 1 + k) % 12;
    const anio = a0 + Math.floor((m0 - 1 + k) / 12);
    const n = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
    const dias = Array.from({ length: n }, (_, i) => {
      const fecha = `${anio}-${String(mes + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
      const ok = buenas.has(fecha);
      return {
        fecha,
        estado: ok ? ("buena" as const) : ("nada" as const),
        texto: ok ? "el núcleo pasa sobre el objeto" : "sin noche útil",
      };
    });
    meses.push({ mes, anio, dias, vacio: !dias.some((d) => d.estado === "buena") });
  }
  const sin = meses.filter((m) => m.vacio).map((m) => MESES[m.mes]);
  return { meses, avisos: sin.length ? [`Sin noches con el núcleo sobre el objeto en ${sin.join(", ")}`] : [] };
}

function Noches({ ventanas, desde }: { ventanas: VentanaVia[]; desde: string }) {
  const { meses, avisos } = mesesDeVentanas(ventanas, desde);
  return (
    <CalendarioNoches
      meses={meses}
      avisos={avisos}
      titulo="Las noches del año"
      leyenda={[
        ["buena", "el núcleo pasa sobre el objeto"],
        ["nada", "sin noche útil"],
      ]}
    />
  );
}

export default function ResultadoVia({
  direcciones,
  ventanas,
  cielo,
  tz,
  desde,
}: {
  desde: string;
  direcciones: DireccionVia[];
  ventanas: VentanaVia[];
  cielo: CieloCerca | null;
  tz: string;
}) {
  if (!direcciones.length)
    return <p className="vacio">Desde esta latitud el núcleo no sube lo bastante sobre el horizonte.</p>;
  return (
    <>
      <Cielo cielo={cielo} />
      <section className="dia-plan" aria-labelledby="via-donde">
        <h2 id="via-donde">Dónde ponerte</h2>
        <p className="nota-pie">
          El núcleo pasa cada noche por las mismas direcciones a la misma altura, unos cuatro minutos antes que la
          anterior. Elige hacia dónde mirar; la distancia solo cambia lo grande que sale el objeto (la propuesta lo deja
          a un tercio de la altura del núcleo).
        </p>
        <ol className="lista-cerca-catalogo resultados">
          {direcciones.map((d) => (
            <Direccion key={d.rumbo} d={d} />
          ))}
        </ol>
      </section>
      {ventanas.length > 0 && <Noches ventanas={ventanas} desde={desde} />}
      {ventanas.length ? (
        ventanas.map((v) => (
          <article key={v.inicio} className="dia-plan" aria-labelledby={`via-${v.inicio}`}>
            <h2 id={`via-${v.inicio}`}>
              Noches del {diaLargo(v.inicio)} al {diaLargo(v.fin)}
            </h2>
            <ol className="lista-cerca-catalogo resultados">
              {v.tramos.map((x) => (
                <li key={x.direccion.rumbo} className={`item-plan${x.direccion.destacada ? " destacada" : ""}`}>
                  <b className="que-plan">{x.direccion.rumbo}°</b>
                  <span>
                    Mirando al {rumboTexto(x.direccion.rumbo)}: {momento(x.primera, tz)}
                    {x.noches > 1 ? ` … ${momento(x.ultima, tz)}` : ""}
                    <small>
                      {x.noches} {x.noches === 1 ? "noche" : "noches"} sin luna y de noche cerrada · núcleo a{" "}
                      {x.direccion.altura.toFixed(0)}°
                    </small>
                  </span>
                </li>
              ))}
            </ol>
          </article>
        ))
      ) : (
        <p className="vacio">
          Ninguna noche sin luna con el núcleo sobre el objeto en estos doce meses. Prueba con otra fecha de inicio.
        </p>
      )}
      <p className="nota-pie">
        Noche cerrada es el sol a más de 18° bajo el horizonte; sin luna, que esté bajo el horizonte o casi nueva. Solo
        es geometría: no sabe si hay algo en medio ni si el sitio es accesible, y el núcleo necesita cielo despejado y
        oscuro. Cinco días antes, mira la nota de noche en <Link href="/luz">Hoy</Link>.
      </p>
    </>
  );
}
