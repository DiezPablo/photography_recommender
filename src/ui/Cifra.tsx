// Valoración como cifra en la tinta de su peldaño + Escala (spec 030b). Variantes: fila, tarjeta, veredicto.
import { escalaHabitual, escalaNota } from "@/features/escala";
import Escala from "@/ui/Escala";

/** Nota con una decimal y coma española («7,8»). */
export function notaTexto(nota: number): string {
  return nota.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export type VarianteCifra = "fila" | "tarjeta" | "veredicto";

export default function Cifra({
  nota,
  habitual,
  variante = "fila",
  className = "",
}: {
  /** nota de luz 0-10 */
  nota?: number;
  /** «lo habitual»: porcentaje de días buenos (0-100); lleva «%» y «días buenos» */
  habitual?: number;
  variante?: VarianteCifra;
  className?: string;
}) {
  const esHabitual = habitual !== undefined;
  const valor = esHabitual ? habitual : (nota ?? 0);
  const p = esHabitual ? escalaHabitual(valor) : escalaNota(valor);
  const etiqueta = esHabitual
    ? `${Math.round(valor)} % de días buenos, ${p.palabra.toLowerCase()}`
    : `Nota ${notaTexto(valor)} de 10, ${p.palabra.toLowerCase()}`;
  return (
    <span
      className={`cifra cifra-${variante} n-${p.nivel}${esHabitual ? " cifra-habitual" : ""} ${className}`.trim()}
      role="img"
      aria-label={etiqueta}
      title={etiqueta}
    >
      <span className="cifra-num" aria-hidden="true">
        {esHabitual ? (
          <>
            {Math.round(valor)}
            <small>%</small>
          </>
        ) : (
          notaTexto(valor)
        )}
      </span>
      {esHabitual && (
        <span className="cifra-sub" aria-hidden="true">
          días buenos
        </span>
      )}
      <Escala peldano={p} pequena={variante === "fila"} />
    </span>
  );
}
