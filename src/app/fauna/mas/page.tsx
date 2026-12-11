// «Más» de Fauna (spec 030c): lo que no cabe en la barra. Estática; en escritorio lo mismo sale en el menú «Más».
import type { Metadata } from "next";
import TarjetaSeccion from "@/ui/TarjetaSeccion";
import { IconoHuella, IconoInfo, IconoLibro, IconoPrismaticos, IconoUbicacion } from "@/ui/Iconos";

export const metadata: Metadata = { title: "Más · Fauna" };

export default function MasFauna() {
  return (
    <main className="prosa" data-seccion="fauna">
      <h1>Más</h1>
      <div className="lista-tarjetas">
        <TarjetaSeccion href="/fauna/hides" icono={<IconoHuella />} titulo="Hides">
          Casetas de observación y fotografía de fauna.
        </TarjetaSeccion>
        <TarjetaSeccion href="/fauna/rarezas" icono={<IconoPrismaticos />} titulo="Rarezas de la semana">
          Las aves raras que se han citado esta semana.
        </TarjetaSeccion>
        <TarjetaSeccion href="/fauna/normas" icono={<IconoLibro />} titulo="Normas">
          Código ético y normas para fotografiar sin molestar.
        </TarjetaSeccion>
        <TarjetaSeccion href="/fauna?modo=aqui" icono={<IconoUbicacion />} titulo="Qué veo aquí un día">
          Las especies de un lugar y un día, con la luz y el tiempo.
        </TarjetaSeccion>
        <TarjetaSeccion href="/fuentes" icono={<IconoInfo />} titulo="Fuentes y licencias">
          De dónde salen los datos y con qué licencia.
        </TarjetaSeccion>
      </div>
    </main>
  );
}
