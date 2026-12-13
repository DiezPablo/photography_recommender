// Una línea de acceso (spec 023) para los datos de una ficha: el aparcamiento más cercano y los minutos andando,
// con el enlace para llegar en coche. Sin datos, no sale.
import { accesoDe, rutaAparcamiento, textoAcceso } from "@/features/acceso/datos";

export default function LineaAcceso({
  catalogo,
  id,
  enlace = true,
}: {
  catalogo: "luz" | "fauna";
  id: string;
  /** false: la ficha ya trae su propio «Cómo llegar» */
  enlace?: boolean;
}) {
  const a = accesoDe(catalogo, id);
  if (!a) return null;
  return (
    <div title="Aparcamiento de OpenStreetMap; minutos estimados en línea recta por las vueltas del camino">
      <dt>Acceso</dt>
      <dd className="acceso">
        {textoAcceso(a)}
        {enlace && (
          <>
            {" · "}
            <a href={rutaAparcamiento(a)} target="_blank" rel="noopener">
              Cómo llegar ↗
            </a>
          </>
        )}
      </dd>
    </div>
  );
}
