// «Cómo se llega» (spec 030h): aparcamiento, dron y enlaces de ruta; lo comparten la ficha de spot y la de sitio.
import LineaAcceso from "@/features/acceso/LineaAcceso";
import { SelloDron } from "@/features/dron/Dron";
import GuardarSinConexion from "@/ui/GuardarSinConexion";

export default function AccesoSpot({
  id,
  nombre,
  lat,
  lon,
  elevacion,
  fotosGoogle = false,
}: {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  elevacion?: number | null;
  /** enlace a la ficha de Google Maps (sus fotos no se pueden usar ni guardar) */
  fotosGoogle?: boolean;
}) {
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  const gmapsVer = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nombre)}%20${lat},${lon}`;
  const osmRuta = `https://www.openstreetmap.org/directions?to=${lat}%2C${lon}#map=13/${lat}/${lon}`;
  return (
    <section className="ficha-bloque acceso-ficha" aria-labelledby="f-acceso">
      <h2 className="rotulo" id="f-acceso">
        Cómo se llega
      </h2>
      <dl className="ficha-datos">
        {elevacion != null && (
          <div>
            <dt>Altitud</dt>
            <dd>{elevacion} m</dd>
          </div>
        )}
        <LineaAcceso catalogo="luz" id={id} enlace={false} />
        <SelloDron id={id} />
      </dl>
      <p className="enlaces">
        <a href={gmaps} target="_blank" rel="noopener">
          Cómo llegar ↗
        </a>
        <a href={osmRuta} target="_blank" rel="noopener">
          o en OpenStreetMap ↗
        </a>
        {fotosGoogle && (
          <a href={gmapsVer} target="_blank" rel="noopener">
            Fotos en Google Maps ↗
          </a>
        )}
        <GuardarSinConexion />
      </p>
    </section>
  );
}
