// Las piezas de /luz/via-lactea (spec 029b), en servidor: titular con motivos, ventanas, calendario y detalle de noche.
import Link from "next/link";
import type { OscuroCerca } from "@/features/vialactea/oscuro";
import type { Valoracion } from "@/features/vialactea/cielo";
import { urlVia } from "@/features/vialactea/consulta";
import type { DetalleNoche } from "@/features/vialactea/noches";
import { rumboPalabras, type Resumen } from "@/features/vialactea/respuesta";
import { type MesCalendario, bloquesSinNoches, fraseNubes, hora10 } from "@/features/vialactea/resumen";
import { MESES } from "@/lib/fechas";
import { escalaCielo } from "@/features/escala";
import type { Estado, FilaPorQue } from "@/features/spots/ficha";
import { TEXTO_ESTADO } from "@/features/spots/ficha";
import ListaPorQue from "@/features/spots/componentes/PorQue";
import CalendarioNoches, { type MesNoches } from "@/ui/CalendarioNoches";
import Escala from "@/ui/Escala";
import { IconoLuna } from "@/ui/Iconos";

type Punto = { lat: number; lon: number; spot?: string };
const hhmm = (t: Date, tz: string) =>
  t.toLocaleTimeString("es-ES", { hour: "numeric", minute: "2-digit", timeZone: tz });
const SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
/** «dom 7 mar» */
const diaCorto = (f: string) =>
  `${SEMANA[new Date(`${f}T12:00:00Z`).getUTCDay()]} ${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1].slice(0, 3)}`;

export function OscuroCercaLinea({ o }: { o: OscuroCerca }) {
  return (
    <p className="nota-pie">
      Cielo más oscuro cerca:{" "}
      <Link href={urlVia({ lat: o.spot.lat, lon: o.spot.lon, spot: o.spot.id })}>{o.spot.nombre}</Link> (≈ Bortle{" "}
      {o.spot.bortle}, a {Math.round(o.km)} km hacia el {o.hacia}).
    </p>
  );
}

const ESTADO_SIGNO: Record<"✓" | "~" | "✗", Estado> = { "✓": "bien", "~": "regular", "✗": "mal" };
const ORDEN: Estado[] = ["mal", "regular", "bien"];
const RECUENTO: Record<Estado, string> = { mal: "en contra", regular: "regular", bien: "a favor" };
const NIVEL = { "muy bien": 4, bien: 3, regular: 2, mal: 1 } as const;

/** Los motivos del cielo (cielo, cúpula, relieve) como filas de «Por qué» ordenadas de peor a mejor. */
function filasMotivos(v: Valoracion): { filas: FilaPorQue[]; resumen: string } {
  const filas = v.motivos
    .map((m) => ({
      estado: ESTADO_SIGNO[m.signo],
      textoEstado: TEXTO_ESTADO[ESTADO_SIGNO[m.signo]],
      nombre: m.texto,
      valor: null,
    }))
    .sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  const resumen = ORDEN.map((e) => [filas.filter((f) => f.estado === e).length, RECUENTO[e]] as const)
    .filter(([n]) => n > 0)
    .map(([n, t]) => `${n} ${t}`)
    .join(" · ");
  return { filas, resumen };
}

export function Titular({ v, oscuro, nivelTexto }: { v: Valoracion; oscuro: OscuroCerca | null; nivelTexto: string }) {
  const { filas, resumen } = filasMotivos(v);
  return (
    <section className="dia-plan" aria-labelledby="via-aqui">
      <h2 id="via-aqui">Cómo se ve aquí</h2>
      <p className={`via-nivel via-nivel-${(v.nivel ?? "sin").replace(" ", "-")}`}>
        {v.nivel && <Escala peldano={escalaCielo(NIVEL[v.nivel])} palabra={false} />}
        <span>{nivelTexto}</span>
      </p>
      <ListaPorQue filas={filas} resumen={resumen} titulo="Por qué" />
      {oscuro && <OscuroCercaLinea o={oscuro} />}
    </section>
  );
}

const TEXTO_CLASE = { buena: "noche buena", corta: "noche corta", nada: "sin noche útil" } as const;
const ESTADO = { verde: "buena", amarillo: "corta", gris: "nada" } as const;

export function Calendario({
  meses,
  nubes,
  p,
  hoy,
  marcada,
}: {
  meses: MesCalendario[];
  nubes: (number | null)[] | null;
  p: Punto;
  hoy: string;
  marcada?: string;
}) {
  const datos: MesNoches[] = meses.map((m) => ({
    mes: m.mes,
    anio: m.anio,
    vacio: m.sinNoches,
    nube: fraseNubes(nubes?.[m.mes], m.mes),
    dias: m.dias.map((d) => ({
      fecha: d.noche.fecha,
      estado: ESTADO[d.color],
      texto: `${TEXTO_CLASE[d.noche.clase]}${d.noche.minutos ? `, ${d.noche.minutos} minutos útiles` : ""}`,
      href: urlVia({ ...p, noche: d.noche.fecha }),
    })),
  }));
  return <CalendarioNoches meses={datos} hoy={hoy} marcada={marcada} avisos={bloquesSinNoches(meses)} />;
}

/** El pie de la respuesta: la luna y la noche cerrada de la noche mostrada, y las nubes del mes. */
export function PieRespuesta({ d, tz, nube }: { d: DetalleNoche; tz: string; nube: string | null }) {
  return (
    <ul className="via-motivos via-pie">
      <li>
        <IconoLuna size={16} /> Luna: {d.luna}.
      </li>
      <li>
        {d.cerrada
          ? `Noche cerrada de ${hhmm(d.cerrada.ini, tz)} a ${hhmm(d.cerrada.fin, tz)}.`
          : "Esa noche no llega a cerrarse del todo (el sol no baja de 18° bajo el horizonte)."}
      </li>
      {nube && <li>{nube}.</li>}
    </ul>
  );
}

/** Elegir otra noche: fecha con «Ver esa noche» (formulario GET, sin JavaScript) y la anterior y la siguiente. */
export function SelectorNoche({
  p,
  fecha,
  anterior,
  siguiente,
  pedida,
  hoy,
}: {
  p: Punto;
  fecha: string;
  anterior: string;
  siguiente: string;
  pedida: boolean;
  /** la noche en curso: no se ofrece «anterior» más atrás */
  hoy: string;
}) {
  return (
    <div className="via-selector-noche">
      <form action="/luz/via-lactea" method="get" className="via-fecha">
        <input type="hidden" name="punto" value={`${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`} />
        {p.spot && <input type="hidden" name="spot" value={p.spot} />}
        <label>
          <span>Otra noche</span>
          <input type="date" name="noche" defaultValue={fecha} required />
        </label>
        <button type="submit" className="boton">
          Ver esa noche
        </button>
      </form>
      <p className="via-navegacion">
        {anterior >= hoy && (
          <Link href={urlVia({ ...p, noche: anterior })} rel="prev">
            ‹ Noche anterior
          </Link>
        )}
        {pedida && <Link href={urlVia(p)}>La próxima noche buena</Link>}
        <Link href={urlVia({ ...p, noche: siguiente })} rel="next">
          Noche siguiente ›
        </Link>
      </p>
    </div>
  );
}

/** Las siguientes noches buenas: día, ventana, rumbo y altura de lo mejor, y enlace a esa noche. */
export function OtrasNoches({
  filas,
  tz,
  p,
  mas,
  conMas,
  noche,
  corta,
}: {
  filas: Resumen[];
  tz: string;
  p: Punto;
  mas: number;
  conMas: boolean;
  /** la noche pedida en la URL, para que «Ver más» no la pierda */
  noche?: string;
  corta: boolean;
}) {
  if (!filas.length) return null;
  return (
    <section className="dia-plan" aria-labelledby="via-otras">
      <h2 id="via-otras">{corta ? "Otras noches con núcleo" : "Otras noches buenas"}</h2>
      <ol className="via-otras">
        {filas.map((r) => (
          <li key={r.fecha}>
            <Link href={urlVia({ ...p, noche: r.fecha })} className="via-fila">
              <b>{diaCorto(r.fecha)}</b>
              <span>
                {hora10(r.tramo.ini, tz)}–{hora10(r.tramo.fin, tz)}
              </span>
              <span>
                {rumboPalabras(r.mejor.az)} {Math.round(r.mejor.az)}°
              </span>
              <span>{Math.round(r.mejor.alt)}°</span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ol>
      {conMas && (
        <p className="via-mas">
          <Link href={urlVia({ ...p, noche, mas: mas + 8 })}>Ver más noches</Link>
        </p>
      )}
    </section>
  );
}
