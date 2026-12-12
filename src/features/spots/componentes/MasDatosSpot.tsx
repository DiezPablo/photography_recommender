// «Más datos del sitio» (spec 030h), plegado: vista, Commons, fuente y lo habitual de cada mes.
import ClimaSpot from "@/features/clima/componentes/ClimaSpot";
import { rumbo, type Spot } from "@/features/spots/datos";

export default function MasDatosSpot({ spot, vista }: { spot: Spot; vista: number | null }) {
  const desc = spot.descubierto;
  return (
    <details className="plegable mas-datos">
      <summary className="rotulo">Más datos del sitio</summary>
      <dl className="ficha-datos">
        {vista !== null && (
          <div>
            <dt>Vista</dt>
            <dd>{rumbo(vista)}</dd>
          </div>
        )}
        {desc && desc.fotografos > 0 && (
          <div>
            <dt>En Commons</dt>
            <dd>
              {desc.fotos} fotos · {desc.fotografos} autores
            </dd>
          </div>
        )}
        {spot.origen === "osm" && (
          <div>
            <dt>Fuente</dt>
            <dd>Mirador de OpenStreetMap</dd>
          </div>
        )}
        {spot.origen === "propio" && (
          <div>
            <dt>Fuente</dt>
            <dd>Spot propio</dd>
          </div>
        )}
      </dl>
      <ClimaSpot lat={spot.lat} lon={spot.lon} mes={Number(spot.dias[0]?.fecha.slice(5, 7) ?? 1) - 1} />
    </details>
  );
}
