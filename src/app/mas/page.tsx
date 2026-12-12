// «Más» común (spec 031a): lo que no cabe en la barra, en tres grupos. Sustituye a /luz/mas y /fauna/mas (redirigen aquí).
// En escritorio, lo mismo sale en el menú «Más».
import type { Metadata } from "next";
import Link from "next/link";
import GuardarSinConexion from "@/ui/GuardarSinConexion";
import IrASitio from "@/ui/IrASitio";
import OlvidarZona from "@/ui/OlvidarZona";
import { GRUPOS_MAS } from "@/ui/grupos-mas";
import TarjetaSeccion from "@/ui/TarjetaSeccion";
import {
  IconoAmanecer,
  IconoInfo,
  IconoLibro,
  IconoMarcador,
  IconoPrismaticos,
  IconoRuta,
  IconoUbicacion,
  IconoHuella,
} from "@/ui/Iconos";

export const metadata: Metadata = { title: "Más" };

const ICONOS: Record<string, React.ReactNode> = {
  "/luz/alertas": <IconoMarcador />,
  "/plan": <IconoRuta />,
  "/luz/metodo": <IconoAmanecer />,
  "/fauna/hides": <IconoHuella />,
  "/fauna/rarezas": <IconoPrismaticos />,
  "/fauna/normas": <IconoLibro />,
  "/fauna/aqui": <IconoUbicacion />,
  "/fuentes": <IconoInfo />,
};
const LINEA: Record<string, string> = {
  "/luz/alertas": "Suscríbete y te avisamos de los buenos días de tu zona.",
  "/plan": "Una ruta de varios días con los mejores momentos.",
  "/luz/metodo": "Qué suma y qué resta en la nota de cada spot.",
  "/fauna/hides": "Casetas de observación y fotografía de fauna.",
  "/fauna/rarezas": "Las aves raras que se han citado esta semana.",
  "/fauna/normas": "Código ético y normas para fotografiar sin molestar.",
  "/fauna/aqui": "Las especies de un lugar y un día, con la luz y el tiempo.",
  "/fuentes": "De dónde salen los datos y con qué licencia.",
};

export default function Mas() {
  return (
    <main className="prosa mas">
      <h1>Más</h1>
      <div className="ir-sitio-movil">
        <IrASitio id="ir-sitio-mas" />
      </div>
      {GRUPOS_MAS.map((g) => (
        <section
          key={g.id}
          id={g.id}
          aria-labelledby={`mas-${g.id}`}
          data-seccion={g.id === "general" ? undefined : g.id}
        >
          <h2 className="rotulo" id={`mas-${g.id}`}>
            {g.titulo}
          </h2>
          <div className="lista-tarjetas">
            {g.enlaces.map((e) => (
              <TarjetaSeccion key={e.href} href={e.href} icono={ICONOS[e.href]} titulo={e.texto}>
                {LINEA[e.href]}
              </TarjetaSeccion>
            ))}
            {g.id === "general" && (
              <>
                <TarjetaSeccion href="/zona" icono={<IconoUbicacion />} titulo="Tu zona">
                  Provincia o comunidad, sin darnos tu ubicación.
                </TarjetaSeccion>
              </>
            )}
          </div>
          {g.id === "general" && (
            <>
              <OlvidarZona />
              <p>
                <GuardarSinConexion />
              </p>
              <p className="nota-pie">
                El tema (claro, oscuro, rojo) se elige con el icono de la cabecera.{" "}
                <Link href="/zona">Cambiar mi zona</Link>
              </p>
            </>
          )}
        </section>
      ))}
    </main>
  );
}
