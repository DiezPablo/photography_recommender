// Nota 0-10 como cifra estrecha teñida con la escala de luz.
import { calificacion } from "@/features/spots/modelo";

/** Nota con una decimal y coma española («7,8»). */
export function notaTexto(nota: number): string {
  return nota.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export default function Cifra({ nota, className = "" }: { nota: number; className?: string }) {
  const cal = calificacion(nota);
  return (
    <span className={`cifra ${cal.clase} ${className}`} title={`${cal.texto}: ${notaTexto(nota)} sobre 10`}>
      {notaTexto(nota)}
    </span>
  );
}
