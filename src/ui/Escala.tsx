import { type Peldano, textoEscala } from "@/features/escala";

/** Cuatro barras de altura creciente (las del nivel, rellenas) y, al lado, la palabra. Forma + palabra + color. */
export default function Escala({
  peldano,
  palabra = true,
  pequena = false,
}: {
  peldano: Peldano;
  /** false: solo las barras (la fila de días) */
  palabra?: boolean;
  pequena?: boolean;
}) {
  return (
    <span
      className={`escala n-${peldano.nivel}${pequena ? " escala-s" : ""}`}
      role="img"
      aria-label={textoEscala(peldano)}
    >
      <span className="escala-barras" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <i key={i} className={i <= peldano.nivel ? "on" : undefined} />
        ))}
      </span>
      {palabra && (
        <span className="escala-palabra" aria-hidden="true">
          {peldano.palabra}
        </span>
      )}
    </span>
  );
}
