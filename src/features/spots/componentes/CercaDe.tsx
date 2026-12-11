// «Cerca» (spec 030h), plegado: fauna y eventos cerca del punto.
import EventosCerca from "@/features/eventos/componentes/EventosCerca";
import FaunaCerca from "@/features/lugares/componentes/FaunaCerca";

export default function CercaDe({ id, lat, lon }: { id: string; lat: number; lon: number }) {
  return (
    <details className="plegable ficha-cerca">
      <summary className="rotulo">Cerca de aquí</summary>
      <FaunaCerca id={id} lat={lat} lon={lon} />
      <EventosCerca lat={lat} lon={lon} ambito="fauna" max={3} />
      <EventosCerca lat={lat} lon={lon} />
    </details>
  );
}
