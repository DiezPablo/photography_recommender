// El dibujo de la respuesta de /luz/via-lactea (spec 031c): el horizonte de un lado a otro con tres puntos, el núcleo al
// empezar la ventana, en lo mejor (relleno) y al acabar, cada uno con su hora. Sin la banda ni encuadres (decisión 0031).
// SVG del servidor, sin JavaScript; el `aria-label` es la frase.
import { type Horizonte, horizonteEn } from "@/features/vialactea/cielo";
import { type Resumen } from "@/features/vialactea/respuesta";
import { hora10 } from "@/features/vialactea/resumen";
import { ALTURA_MINIMA_NUCLEO } from "@/features/alinear/via";

const ANCHO = 320;
const ALTO = 140;
const MARGEN = 12;
const BASE = 106;
const ALT_MAX = 45;
const POR_GRADO = (BASE - 14) / ALT_MAX;
const RUMBO = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];

const mod = (a: number) => ((a % 360) + 360) % 360;

/** El azimut central del dibujo: el sur, salvo que algún punto caiga fuera de 100°-260° (entonces, el centro de los tres). */
export function centroDibujo(azs: number[]): number {
  const min = Math.min(...azs);
  const max = Math.max(...azs);
  return min >= 100 && max <= 260 ? 180 : (min + max) / 2;
}

export default function Dibujo({ r, tz, frase, hz }: { r: Resumen; tz: string; frase: string; hz: Horizonte | null }) {
  const puntos = [
    { h: r.ini, lleno: false },
    { h: r.mejor, lleno: true },
    { h: r.fin, lleno: false },
  ];
  const c = centroDibujo(puntos.map((p) => p.h.az));
  const x = (az: number) => MARGEN + ((az - (c - 90)) / 180) * (ANCHO - 2 * MARGEN);
  const y = (alt: number) => BASE - Math.max(0, Math.min(alt, ALT_MAX)) * POR_GRADO;
  const relieve = hz
    ? Array.from({ length: 61 }, (_, i) => {
        const az = c - 90 + i * 3;
        return `${x(az).toFixed(1)},${y(horizonteEn(hz, mod(az))).toFixed(1)}`;
      })
    : null;
  const marcas = Array.from({ length: 5 }, (_, i) => Math.ceil((c - 90) / 45) * 45 + i * 45).filter(
    (az) => az >= c - 90 && az <= c + 90,
  );
  return (
    <svg className="via-dibujo" viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={frase}>
      {relieve && (
        <polygon className="via-relieve" points={`${x(c - 90)},${BASE} ${relieve.join(" ")} ${x(c + 90)},${BASE}`} />
      )}
      <line
        className="via-umbral"
        x1={MARGEN}
        x2={ANCHO - MARGEN}
        y1={y(ALTURA_MINIMA_NUCLEO)}
        y2={y(ALTURA_MINIMA_NUCLEO)}
      />
      <line className="via-horizonte" x1={MARGEN} x2={ANCHO - MARGEN} y1={BASE} y2={BASE} />
      {marcas.map((az) => (
        <g key={az}>
          <line className="via-marca" x1={x(az)} x2={x(az)} y1={BASE} y2={BASE + 4} />
          <text className="via-rumbo" x={x(az)} y={BASE + 18} textAnchor="middle">
            {RUMBO[(mod(az) / 45) % 8]}
          </text>
        </g>
      ))}
      <polyline
        className="via-trayecto"
        points={puntos.map((p) => `${x(p.h.az).toFixed(1)},${y(p.h.alt).toFixed(1)}`).join(" ")}
      />
      {[puntos[0], puntos[2], puntos[1]].map((p, i) => {
        const px = x(p.h.az);
        const py = y(p.h.alt);
        const xm = x(r.mejor.az);
        // cerca de lo mejor, las horas de empezar y acabar se apartan a su lado; si coinciden en hora y sitio, una sola
        const cerca = p !== puntos[1] && Math.abs(px - xm) < 44;
        const repetida = p !== puntos[1] && Math.abs(px - xm) < 4 && hora10(p.h.t, tz) === hora10(r.mejor.t, tz);
        const ancla = cerca ? (px <= xm ? "end" : "start") : px < 30 ? "start" : px > ANCHO - 30 ? "end" : "middle";
        const dx = cerca ? (px <= xm ? -8 : 8) : 0;
        return (
          <g key={i}>
            <circle
              className={p.lleno ? "via-punto via-punto-lleno" : "via-punto"}
              cx={px}
              cy={py}
              r={p.lleno ? 6 : 5}
            />
            {!repetida && (
              <text className="via-hora" x={px + dx} y={cerca ? py + 4 : py - 11} textAnchor={ancla}>
                {hora10(p.h.t, tz)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
