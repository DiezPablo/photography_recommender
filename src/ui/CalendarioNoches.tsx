// Calendario de noches (spec 030g): meses en 7 columnas (lunes primero), casillas con número e icono de estado
// (✓ buena, ~ corta, – nada, siempre iconos SVG), hoy con anillo, leyenda arriba, línea de nubes por mes y tres meses a
// la vista con «Ver los 12 meses». Servidor y sin JavaScript. Lo usan /luz/via-lactea y /luz/alinear.
import Link from "next/link";
import { MESES } from "@/lib/fechas";
import { IconoBien, IconoNada, IconoRegular } from "@/ui/Iconos";

export type EstadoNoche = "buena" | "corta" | "nada";

export interface DiaNoche {
  /** la noche que empieza esa tarde, AAAA-MM-DD */
  fecha: string;
  estado: EstadoNoche;
  /** lo que lee un lector de pantalla además de la fecha: «noche buena, 240 minutos útiles» */
  texto: string;
  href?: string;
}

export interface MesNoches {
  /** 0-11 */
  mes: number;
  anio: number;
  dias: DiaNoche[];
  /** sin ninguna noche que contar: no se pinta, entra en los avisos */
  vacio: boolean;
  nube?: string | null;
}

const ICONO = { buena: IconoBien, corta: IconoRegular, nada: IconoNada };
const VISIBLES = 3;

function Mes({ m, hoy, marcada }: { m: MesNoches; hoy?: string; marcada?: string }) {
  const primero = (new Date(Date.UTC(m.anio, m.mes, 1)).getUTCDay() + 6) % 7;
  return (
    <div className="noches-mes">
      <h3>
        {MESES[m.mes]} {m.anio}
      </h3>
      {m.nube && <p className="noches-nubes">{m.nube}.</p>}
      <div className="noches-rejilla" role="list">
        {m.dias.map((d, i) => {
          const Icono = ICONO[d.estado];
          const dia = Number(d.fecha.slice(8, 10));
          const etiqueta = `${dia} de ${MESES[m.mes]}${d.fecha === hoy ? " (hoy)" : ""}${d.fecha === marcada ? " (la noche mostrada)" : ""}: ${d.texto}`;
          const clase = `noche-celda noche-${d.estado}${d.fecha === hoy ? " noche-hoy" : ""}${d.fecha === marcada ? " noche-marcada" : ""}`;
          const estilo = i === 0 ? { gridColumnStart: primero + 1 } : undefined;
          const dentro = (
            <>
              <span className="noche-dia">{dia}</span>
              <span className="noche-icono" aria-hidden="true">
                <Icono size={14} />
              </span>
            </>
          );
          return d.href ? (
            <Link key={d.fecha} role="listitem" href={d.href} className={clase} style={estilo} aria-label={etiqueta}>
              {dentro}
            </Link>
          ) : (
            <div key={d.fecha} role="listitem" className={clase} style={estilo} aria-label={etiqueta}>
              {dentro}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CalendarioNoches({
  meses,
  hoy,
  marcada,
  avisos = [],
  titulo = "Los próximos doce meses",
  leyenda = [
    ["buena", "buena"],
    ["corta", "corta o regular"],
    ["nada", "sin noche útil"],
  ],
}: {
  meses: MesNoches[];
  hoy?: string;
  /** la noche que se está mirando, señalada */
  marcada?: string;
  /** líneas sobre los meses sin noches («De noviembre a febrero el núcleo no sale de noche») */
  avisos?: string[];
  titulo?: string;
  leyenda?: [EstadoNoche, string][];
}) {
  const con = meses.filter((m) => !m.vacio);
  const primeros = con.slice(0, VISIBLES);
  const resto = con.slice(VISIBLES);
  return (
    <section className="dia-plan calendario-noches" aria-labelledby="noches-calendario">
      <h2 id="noches-calendario">{titulo}</h2>
      <p className="nota-pie noches-leyenda">
        {leyenda.map(([e, texto], i) => {
          const Icono = ICONO[e];
          return (
            <span key={e}>
              <span className={`noche-celda noche-${e}`} aria-hidden="true">
                <Icono size={14} />
              </span>{" "}
              {texto}
              {i < leyenda.length - 1 ? " · " : ". "}
            </span>
          );
        })}
        Cada casilla es la noche que empieza esa tarde.
      </p>
      {avisos.map((a) => (
        <p key={a} className="noches-sin">
          {a}.
        </p>
      ))}
      {primeros.map((m) => (
        <Mes key={`${m.anio}-${m.mes}`} m={m} hoy={hoy} marcada={marcada} />
      ))}
      {resto.length > 0 && (
        <details className="noches-resto">
          <summary>Ver los 12 meses</summary>
          {resto.map((m) => (
            <Mes key={`${m.anio}-${m.mes}`} m={m} hoy={hoy} marcada={marcada} />
          ))}
        </details>
      )}
    </section>
  );
}
