// Bloque «Noche en este sitio» (spec 028c): la nota fija del sitio con «Por qué esta nota» (027d) y los enlaces a
// «La Vía Láctea aquí» y a «Sobre un objeto». Sin meteo de ningún tipo (ni previsión ni climatología) ni enlaces a
// otro spot para ver las nubes. `sinPrevision`: el sitio no tiene previsión del tiempo.
import Link from "next/link";
import { urlVia } from "@/features/vialactea/consulta";
import { estadoDe, recuento, TEXTO_ESTADO, type Estado } from "@/features/spots/ficha";
import type { NotaNoche } from "@/features/lugares/datos";
import Cifra from "@/ui/Cifra";
import { IconoBien, IconoMal, IconoRegular } from "@/ui/Iconos";

const ICONO: Record<Estado, () => React.ReactNode> = {
  bien: () => <IconoBien />,
  regular: () => <IconoRegular />,
  mal: () => <IconoMal />,
};
const ORDEN: Estado[] = ["mal", "regular", "bien"];

export default function NocheEnSitio({
  id,
  nombre,
  lat,
  lon,
  nota,
  sinPrevision,
}: {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  nota: NotaNoche;
  sinPrevision: boolean;
}) {
  const factores = nota.factores
    .map((f) => ({ ...f, estado: estadoDe({ texto: f.nombre, puntos: 0, estado: f.estado }) }))
    .sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  const lista = factores.map((f) => ({ factor: { texto: f.nombre, puntos: 0 }, estado: f.estado }));
  const alinear = new URLSearchParams({ astro: "via", punto: `${lat.toFixed(5)}, ${lon.toFixed(5)}`, nombre });
  return (
    <section className="noche-sitio panel" aria-label="Noche en este sitio" id="noche-sitio">
      <h2 className="rotulo">Noche en este sitio</h2>
      <p className="ficha-veredicto">
        <Cifra nota={nota.nota} className="grande" />
        <span>
          <b>Nota fija de la noche</b>
          <small>
            {sinPrevision ? "Sin previsión del tiempo: es lo que da de sí el sitio" : "Lo que da de sí el sitio"}
          </small>
        </span>
      </p>
      <section className="porque-bloque" aria-label="Por qué esta nota">
        <div className="porque-cab">
          <h3 className="rotulo">Por qué esta nota</h3>
          <span className="porque-recuento">{recuento(lista)}</span>
        </div>
        <ul className="porque">
          {factores.map((f) => (
            <li key={f.nombre} data-estado={f.estado}>
              <span className="porque-icono" aria-hidden="true">
                {ICONO[f.estado]()}
              </span>
              <span className="porque-nombre">
                <span className="sr">{TEXTO_ESTADO[f.estado]}: </span>
                {f.nombre}
              </span>
              <span className="porque-valor">{f.valor}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="enlaces">
        <Link href={urlVia({ lat, lon, spot: id })}>La Vía Láctea aquí</Link>
        <Link href={`/luz/alinear?${alinear.toString()}`}>Sobre un objeto</Link>
      </p>
    </section>
  );
}
