// Noche (spec 030c, página mínima; se completa en 030g): lo nocturno en un sitio. «Esta noche» lleva a la lista del
// momento «Noche» de Hoy (0029); las dos herramientas, a sus páginas.
import type { Metadata } from "next";
import TarjetaSeccion from "@/ui/TarjetaSeccion";
import { IconoLunaLlena, IconoNocheSeccion } from "@/ui/Iconos";

export const metadata: Metadata = {
  title: "Noche · Luz y cielo",
  description:
    "Qué hacer esta noche o en una noche sin luna: los mejores sitios, la Vía Láctea y la luna sobre un objeto.",
};

export default function Noche() {
  return (
    <main className="prosa" data-seccion="luz">
      <h1>Noche</h1>
      <div className="lista-tarjetas">
        <TarjetaSeccion href="/luz/dia/0/astro" icono={<IconoNocheSeccion />} titulo="Esta noche">
          Los mejores spots para el cielo estrellado de esta noche.
        </TarjetaSeccion>
        <TarjetaSeccion href="/luz/via-lactea" icono={<IconoNocheSeccion />} titulo="La Vía Láctea aquí">
          Qué noches y hacia dónde mirar para ver el núcleo desde un sitio.
        </TarjetaSeccion>
        <TarjetaSeccion href="/luz/alinear" icono={<IconoLunaLlena />} titulo="Sobre un objeto">
          Cuándo y desde dónde la luna o la Vía Láctea quedan encima de un edificio o un pico.
        </TarjetaSeccion>
      </div>
    </main>
  );
}
