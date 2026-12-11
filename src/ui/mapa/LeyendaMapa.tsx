// Leyenda del mapa: cada entrada dibuja su trazo (spec 030d). Servidor, sin JavaScript.
import { TRAZO_DASH, type Trazo } from "@/ui/mapa/trazos";

export interface EntradaLeyenda {
  trazo: Trazo;
  /** variable CSS, p. ej. "var(--sol)" */
  color: string;
  texto: string;
}

export default function LeyendaMapa({ entradas }: { entradas: EntradaLeyenda[] }) {
  return (
    <ul className="leyenda-trazos" aria-label="Leyenda del mapa">
      {entradas.map((e) => (
        <li key={e.texto}>
          <svg width="34" height="8" viewBox="0 0 34 8" aria-hidden="true" focusable="false">
            <line
              x1="2"
              y1="4"
              x2="32"
              y2="4"
              stroke={e.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={TRAZO_DASH[e.trazo]}
            />
          </svg>
          {e.texto}
        </li>
      ))}
    </ul>
  );
}
