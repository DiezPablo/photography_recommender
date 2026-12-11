import { type FilaPorQue, type Estado, type FactorLista, recuento } from "@/features/spots/ficha";
import { IconoBien, IconoMal, IconoRegular } from "@/ui/Iconos";

const ICONO: Record<Estado, () => React.ReactNode> = {
  bien: () => <IconoBien />,
  regular: () => <IconoRegular />,
  mal: () => <IconoMal />,
};

/** «Por qué esta nota» (027d): ✗, ~, ✓ como iconos; nombre; valor en mono a la derecha; recuento visible.
 * La usan la tarjeta de luz, la nota fija de noche y el cielo de la Vía Láctea. */
export default function ListaPorQue({
  filas,
  lista,
  resumen,
  titulo = "Por qué esta nota",
}: {
  filas: FilaPorQue[];
  /** para el recuento («2 en contra · 5 a favor») */
  lista?: FactorLista[];
  /** el recuento ya hecho, para quien no tiene factores de nota (el cielo de la Vía Láctea) */
  resumen?: string;
  titulo?: string;
}) {
  if (filas.length === 0) return null;
  return (
    <section className="porque-bloque" aria-label={titulo}>
      <div className="porque-cab">
        <h4 className="rotulo">{titulo}</h4>
        <span className="porque-recuento">{resumen ?? (lista ? recuento(lista) : "")}</span>
      </div>
      <ul className="porque">
        {filas.map((f, i) => (
          <li key={i} data-estado={f.estado}>
            <span className="porque-icono" aria-hidden="true">
              {ICONO[f.estado]()}
            </span>
            <span className="porque-nombre">
              <span className="sr">{f.textoEstado}: </span>
              {f.nombre}
            </span>
            {f.valor && <span className="porque-valor">{f.valor}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
