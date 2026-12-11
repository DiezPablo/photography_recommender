// Las piezas de /luz/via-lactea (spec 029b), en servidor: titular con motivos, ventanas, calendario y detalle de noche.
import Link from "next/link";
import { rumboTexto } from "@/features/alinear/calculo";
import type { OscuroCerca } from "@/features/vialactea/oscuro";
import type { Nivel, Valoracion } from "@/features/vialactea/cielo";
import { urlVia } from "@/features/vialactea/consulta";
import type { ColorNoche, DetalleNoche, Hito } from "@/features/vialactea/noches";
import {
  type MesCalendario,
  bloquesSinNoches,
  fraseNubes,
  fraseVentana,
  type Ventana,
} from "@/features/vialactea/resumen";
import { MESES } from "@/lib/fechas";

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

export function Titular({ v, oscuro, nivelTexto }: { v: Valoracion; oscuro: OscuroCerca | null; nivelTexto: string }) {
  return (
    <section className="dia-plan" aria-labelledby="via-aqui">
      <h2 id="via-aqui">Cómo se ve aquí</h2>
      <p className={`via-nivel via-nivel-${(v.nivel ?? "sin").replace(" ", "-")}`}>{nivelTexto}</p>
      <ul className="via-motivos">
        {v.motivos.map((m) => (
          <li key={m.texto}>
            <b aria-hidden="true">{m.signo}</b> {m.texto}
          </li>
        ))}
      </ul>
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

const SIMBOLO: Record<ColorNoche, string> = { verde: "✓", amarillo: "~", gris: "–" };
const TEXTO_CLASE = { buena: "noche buena", corta: "noche corta", nada: "sin noche útil" } as const;

export function Calendario({ meses, nubes, p }: { meses: MesCalendario[]; nubes: (number | null)[] | null; p: Punto }) {
  const bloques = bloquesSinNoches(meses);
  return (
    <section className="dia-plan" aria-labelledby="via-calendario">
      <h2 id="via-calendario">Los próximos doce meses</h2>
      <p className="nota-pie via-leyenda">
        <span className="via-celda via-verde" aria-hidden="true">
          ✓
        </span>{" "}
        buena ·{" "}
        <span className="via-celda via-amarillo" aria-hidden="true">
          ~
        </span>{" "}
        corta o regular ·{" "}
        <span className="via-celda via-gris" aria-hidden="true">
          –
        </span>{" "}
        sin noche útil o cielo malo. Cada casilla es la noche que empieza esa tarde.
      </p>
      {bloques.map((b) => (
        <p key={b} className="via-sin-noches">
          {b}.
        </p>
      ))}
      {meses
        .filter((m) => !m.sinNoches)
        .map((m) => {
          const primero = (new Date(Date.UTC(m.anio, m.mes, 1)).getUTCDay() + 6) % 7;
          const nube = fraseNubes(nubes?.[m.mes], m.mes);
          return (
            <div key={`${m.anio}-${m.mes}`} className="via-mes">
              <h3>
                {MESES[m.mes]} {m.anio}
              </h3>
              {nube && <p className="via-nubes">{nube}.</p>}
              <div className="via-rejilla" role="list">
                {m.dias.map((d, i) => {
                  const dia = i + 1;
                  return (
                    <Link
                      key={d.noche.fecha}
                      role="listitem"
                      href={urlVia({ ...p, noche: d.noche.fecha })}
                      className={`via-celda via-${d.color}`}
                      style={i === 0 ? { gridColumnStart: primero + 1 } : undefined}
                      aria-label={`${dia} de ${MESES[m.mes]}: ${TEXTO_CLASE[d.noche.clase]}${d.noche.minutos ? `, ${d.noche.minutos} minutos útiles` : ""}`}
                      title={`${TEXTO_CLASE[d.noche.clase]}${d.noche.minutos ? ` · ${d.noche.minutos} min` : ""}`}
                    >
                      <span className="via-dia">{dia}</span>
                      <span className="via-simbolo" aria-hidden="true">
                        {SIMBOLO[d.color]}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
    </section>
  );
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
              Aparece el núcleo a las {hhmm(d.aparece.t, tz)}: {grados(d.aparece)}.
            </li>
            <li>
              Más alto a las {hhmm(d.maximo.t, tz)}: {grados(d.maximo)}.
            </li>
            <li>
              Deja de servir a las {hhmm(d.deja.t, tz)} ({d.deja.motivo === "amanece" ? "amanece" : "se oculta"}):{" "}
              {grados(d.deja)}.
            </li>
          </>
        ) : (
          <li>El núcleo no sale por encima de 10° (o del relieve) esa noche.</li>
        )}
        <li>La luna {d.luna}.</li>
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
