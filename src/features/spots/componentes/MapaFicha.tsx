// «Mapa» de la ficha (spec 030h): el punto con las líneas del sol, la Vía Láctea y la vista, y su leyenda.
import LeyendaMapa from "@/ui/mapa/LeyendaMapa";
import MapaSpot from "@/features/spots/componentes/MapaSpot";
import type { LineaMapa } from "@/features/spots/componentes/MapaSpots";
import { type Dia, rumbo, type Spot } from "@/features/spots/datos";

export default function MapaFicha({ spot, hoy, vista }: { spot: Spot; hoy?: Dia; vista: number | null }) {
  const lineas: LineaMapa[] = [];
  if (hoy?.sol.az_amanecer != null)
    lineas.push({
      azimut: hoy.sol.az_amanecer,
      km: 6,
      color: "var(--sol)",
      trazo: "continua",
      etiqueta: `Salida del sol (${rumbo(hoy.sol.az_amanecer)})`,
    });
  if (hoy?.sol.az_atardecer != null)
    lineas.push({
      azimut: hoy.sol.az_atardecer,
      km: 6,
      color: "var(--sol)",
      trazo: "larga",
      etiqueta: `Puesta del sol (${rumbo(hoy.sol.az_atardecer)})`,
    });
  if (hoy?.noche.via_lactea.azimut_max != null)
    lineas.push({
      azimut: hoy.noche.via_lactea.azimut_max,
      km: 4,
      color: "var(--vl)",
      etiqueta: "Núcleo de la Vía Láctea en su punto más alto",
      trazo: "punteada",
    });
  if (vista !== null)
    lineas.push({
      azimut: vista,
      km: 3,
      color: "var(--texto-2)",
      etiqueta: "Orientación de la vista (OSM)",
      trazo: "corta",
    });
  return (
    <section className="ficha-bloque" aria-labelledby="f-mapa">
      <h2 className="rotulo" id="f-mapa">
        Mapa
      </h2>
      <MapaSpot punto={{ id: spot.id, nombre: spot.nombre, lat: spot.lat, lon: spot.lon }} lineas={lineas} />
      <LeyendaMapa
        entradas={[
          { trazo: "continua", color: "var(--sol)", texto: `Salida del sol ${rumbo(hoy?.sol.az_amanecer)}` },
          { trazo: "larga", color: "var(--sol)", texto: `Puesta ${rumbo(hoy?.sol.az_atardecer)}` },
          ...(hoy?.noche.via_lactea.azimut_max != null
            ? [{ trazo: "punteada" as const, color: "var(--vl)", texto: "Vía Láctea" }]
            : []),
          ...(vista !== null ? [{ trazo: "corta" as const, color: "var(--texto-2)", texto: "Vista (OSM)" }] : []),
        ]}
      />
    </section>
  );
}
