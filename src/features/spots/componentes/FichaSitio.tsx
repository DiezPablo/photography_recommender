// Ficha de un sitio sin previsión (specs 028a y 030h), con el orden de la ficha de spot: veredicto (sin cifra), cómo se
// llega, el cielo y el mapa. Sin «Otros días», sin «Previsión día a día» y sin «Lo habitual»: ni meteo ni
// climatología, y ningún enlace a otro spot para ver las nubes.
// Hueco de 028c: «Noche en este sitio» sustituirá a «El cielo aquí» cuando esa spec llegue a main.
import Link from "next/link";
import AccesoSpot from "@/features/spots/componentes/AccesoSpot";
import NocheAqui from "@/features/spots/componentes/NocheAqui";
import Veredicto from "@/ui/Veredicto";
import { cargarEventos, starlightDe } from "@/features/eventos/datos";
import MapaSpot from "@/features/spots/componentes/MapaSpot";
import type { SitioSinPrevision } from "@/features/spots/modelo";

const TIPO: Record<string, string> = {
  monumento: "Monumento",
  ermita: "Ermita",
  castillo: "Castillo",
  ruina: "Ruinas",
  dolmen: "Dolmen",
  menhir: "Menhir",
  molino: "Molino",
  faro: "Faro",
  arbol: "Árbol",
  arco: "Arco de roca",
  abandonado: "Pueblo abandonado",
  mirador: "Mirador",
  cumbre: "Cumbre",
  costa: "Costa",
  cascada: "Cascada",
  agua: "Agua",
  bosque: "Bosque",
};

export default function FichaSitio({ sitio }: { sitio: SitioSinPrevision }) {
  const starlight = starlightDe(cargarEventos()?.starlight?.zonas ?? [], sitio);
  const tipo = sitio.tipo_osm ? TIPO[sitio.tipo_osm] : null;
  return (
    <main className="ficha">
      <nav className="migas rotulo" aria-label="Migas">
        <Link href="/luz">← Hoy</Link>
        {sitio.provincia && <span>{sitio.provincia}</span>}
        {sitio.ccaa && <span>{sitio.ccaa}</span>}
      </nav>
      <Veredicto
        rotulo={[tipo, sitio.provincia].filter(Boolean).join(" · ")}
        nombre={sitio.nombre}
        vacio="Sin previsión del tiempo para este sitio."
      />
      <div className="ficha-cols">
        <div className="ficha-principal">
          <AccesoSpot id={sitio.id} nombre={sitio.nombre} lat={sitio.lat} lon={sitio.lon} />
          <NocheAqui titulo="El cielo aquí" cielo={sitio.contaminacion} starlight={starlight} />
        </div>
        <aside className="ficha-lateral" aria-label="Mapa">
          <section className="ficha-bloque" aria-labelledby="f-mapa">
            <h2 className="rotulo" id="f-mapa">
              Mapa
            </h2>
            <MapaSpot punto={{ id: sitio.id, nombre: sitio.nombre, lat: sitio.lat, lon: sitio.lon }} lineas={[]} />
          </section>
        </aside>
      </div>
    </main>
  );
}
