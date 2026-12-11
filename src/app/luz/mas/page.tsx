// «Más» de Luz (spec 030c): lo que no cabe en la barra. Estática; en escritorio lo mismo sale en el menú «Más».
import type { Metadata } from "next";
import TarjetaSeccion from "@/ui/TarjetaSeccion";
import { IconoAmanecer, IconoCalendario, IconoInfo, IconoMarcador, IconoRuta } from "@/ui/Iconos";

export const metadata: Metadata = { title: "Más · Luz y cielo" };

export default function MasLuz() {
  return (
    <main className="prosa" data-seccion="luz">
      <h1>Más</h1>
      <div className="lista-tarjetas">
        <TarjetaSeccion href="/luz/alertas" icono={<IconoMarcador />} titulo="Avisos en tu calendario">
          Suscríbete y te avisamos de los buenos días de tu zona.
        </TarjetaSeccion>
        <TarjetaSeccion href="/luz/habitual" icono={<IconoCalendario />} titulo="Lo habitual de cada mes">
          Cómo suele salir la luz en cada spot según el mes.
        </TarjetaSeccion>
        <TarjetaSeccion href="/plan" icono={<IconoRuta />} titulo="Plan de varios días">
          Una ruta de varios días con los mejores momentos.
        </TarjetaSeccion>
        <TarjetaSeccion href="/luz/metodo" icono={<IconoAmanecer />} titulo="Cómo se puntúa">
          Qué suma y qué resta en la nota de cada spot.
        </TarjetaSeccion>
        <TarjetaSeccion href="/fuentes" icono={<IconoInfo />} titulo="Fuentes y licencias">
          De dónde salen los datos y con qué licencia.
        </TarjetaSeccion>
      </div>
    </main>
  );
}
