// Las piezas de /luz/via-lactea (spec 029b), en servidor: titular con motivos, ventanas, calendario y detalle de noche.
import Link from "next/link";
import { rumboTexto } from "@/features/alinear/calculo";
import type { OscuroCerca } from "@/features/vialactea/oscuro";
import type { Nivel, Valoracion } from "@/features/vialactea/cielo";
import { urlVia } from "@/features/vialactea/consulta";
import type { DetalleNoche, Hito } from "@/features/vialactea/noches";
import {
  type MesCalendario,
  bloquesSinNoches,
  fraseNubes,
  fraseVentana,
  type Ventana,
} from "@/features/vialactea/resumen";
import { escalaCielo } from "@/features/escala";
import type { Estado, FilaPorQue } from "@/features/spots/ficha";
import { TEXTO_ESTADO } from "@/features/spots/ficha";
import ListaPorQue from "@/features/spots/componentes/PorQue";
import CalendarioNoches, { type MesNoches } from "@/ui/CalendarioNoches";
import Escala from "@/ui/Escala";
import { IconoAmanecer, IconoAtardecer, IconoLuna, IconoTodo } from "@/ui/Iconos";

type Punto = { lat: number; lon: number; spot?: string };
const hhmm = (t: Date, tz: string) =>
  t.toLocaleTimeString("es-ES", { hour: "numeric", minute: "2-digit", timeZone: tz });
const fechaLarga = (f: string) =>
  new Date(`${f}T12:00:00Z`).toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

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

export function Ventanas({
  ventanas,
  nivel,
  tz,
  p,
  oscuro,
}: {
  ventanas: Ventana[];
  nivel: Nivel | null;
  tz: string;
  p: Punto;
  oscuro: OscuroCerca | null;
}) {
  return (
    <section className="dia-plan" aria-labelledby="via-ventanas">
      <h2 id="via-ventanas">Mejores ventanas</h2>
      {ventanas.length ? (
        <ol className="lista-cerca-catalogo resultados">
          {ventanas.map((v) => (
            <li key={v.inicio} className="item-plan">
              <b className="que-plan">{v.noches} noches</b>
              <span>
                <Link href={urlVia({ ...p, noche: v.centro.fecha })}>{fraseVentana(v, nivel, tz)}</Link>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <p className="vacio">En los próximos doce meses no hay noches buenas desde aquí.</p>
          {oscuro && <OscuroCercaLinea o={oscuro} />}
        </>
      )}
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
}: {
  meses: MesCalendario[];
  nubes: (number | null)[] | null;
  p: Punto;
  hoy: string;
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
  return <CalendarioNoches meses={datos} hoy={hoy} avisos={bloquesSinNoches(meses)} />;
}

const grados = (h: Hito) => `${Math.round(h.alt)}° de altura, mirando al ${rumboTexto(h.az)}, ${Math.round(h.az)}°`;

export function Detalle({
  d,
  tz,
  p,
  anterior,
  siguiente,
  nube,
}: {
  d: DetalleNoche;
  tz: string;
  p: Punto;
  anterior: string;
  siguiente: string;
  nube: string | null;
}) {
  return (
    <section className="dia-plan" aria-labelledby="via-noche">
      <h2 id="via-noche">Noche del {fechaLarga(d.fecha)}</h2>
      <ul className="via-motivos">
        <li>
          {d.cerrada
            ? `Noche cerrada de ${hhmm(d.cerrada.ini, tz)} a ${hhmm(d.cerrada.fin, tz)}.`
            : "Esta noche no llega a cerrarse del todo (el sol no baja de 18° bajo el horizonte)."}
        </li>
        {d.aparece && d.maximo && d.deja ? (
          <>
            <li>
              <IconoAmanecer size={16} /> Aparece el núcleo a las {hhmm(d.aparece.t, tz)}: {grados(d.aparece)}.
            </li>
            <li>
              <IconoTodo size={16} /> Más alto a las {hhmm(d.maximo.t, tz)}: {grados(d.maximo)}.
            </li>
            <li>
              <IconoAtardecer size={16} /> Deja de servir a las {hhmm(d.deja.t, tz)} (
              {d.deja.motivo === "amanece" ? "amanece" : "se oculta"}): {grados(d.deja)}.
            </li>
          </>
        ) : (
          <li>El núcleo no sale por encima de 10° (o del relieve) esa noche.</li>
        )}
        <li>
          <IconoLuna size={16} /> La luna {d.luna}.
        </li>
        <li>
          {d.noche.tramos.length
            ? `Horas útiles: ${d.noche.tramos.map((t) => `de ${hhmm(t.ini, tz)} a ${hhmm(t.fin, tz)}`).join(" y ")} (${d.noche.minutos} min).`
            : "No hay horas útiles: o hay luna, o el núcleo está bajo."}
        </li>
        {nube && <li>{nube}.</li>}
      </ul>
      <p className="via-navegacion">
        <Link href={urlVia({ ...p, noche: anterior })} rel="prev">
          ← Noche anterior
        </Link>
        <Link href={urlVia(p)}>Todo el año</Link>
        <Link href={urlVia({ ...p, noche: siguiente })} rel="next">
          Noche siguiente →
        </Link>
      </p>
    </section>
  );
}
