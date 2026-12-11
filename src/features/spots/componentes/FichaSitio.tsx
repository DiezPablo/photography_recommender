// Ficha mínima de un sitio sin previsión (spec 028a): nombre, cielo, acceso y mapa. Sin «Hoy», sin «Previsión día a
// día» y sin «Lo habitual»: ni meteo ni climatología, y ningún enlace a otro spot para ver las nubes.
import Link from "next/link";
import LineaAcceso from "@/features/acceso/LineaAcceso";
import { SelloDron } from "@/features/dron/Dron";
import { cargarEventos, starlightDe } from "@/features/eventos/datos";
import MapaSpot from "@/features/spots/componentes/MapaSpot";
import NocheEnSitio from "@/features/spots/componentes/NocheEnSitio";
import { notaNocheDe } from "@/features/lugares/datos";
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
  const cielo = sitio.contaminacion;
  const starlight = starlightDe(cargarEventos()?.starlight?.zonas ?? [], sitio);
  const notaNoche = sitio.noche ? notaNocheDe(sitio.id) : null;
  const tipo = sitio.tipo_osm ? TIPO[sitio.tipo_osm] : null;
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${sitio.lat},${sitio.lon}`;
  const osmRuta = `https://www.openstreetmap.org/directions?to=${sitio.lat}%2C${sitio.lon}#map=13/${sitio.lat}/${sitio.lon}`;
  return (
    <main className="ficha">
      <nav className="migas rotulo" aria-label="Migas">
        <Link href="/luz">← Ranking</Link>
        {sitio.provincia && <span>{sitio.provincia}</span>}
        {sitio.ccaa && <span>{sitio.ccaa}</span>}
      </nav>
      <header className="ficha-portada sin-foto">
        <div className="ficha-portada-texto">
          <p className="rotulo">{[tipo, sitio.provincia].filter(Boolean).join(" · ")}</p>
          <h1>{sitio.nombre}</h1>
          <p className="ficha-veredicto">Sin previsión del tiempo para este sitio.</p>
        </div>
      </header>
      <section className="ficha-cab" aria-label="Datos del sitio">
        <dl className="ficha-datos">
          {cielo && (
            <div
              title={`Zona ${cielo.zona} del atlas de D. Lorenz (brillo en el cénit); Bortle es una equivalencia aproximada`}
            >
              <dt>Cielo</dt>
              <dd>
                Bortle ≈{cielo.bortle} · {cielo.sqm.toFixed(2)}
              </dd>
            </div>
          )}
          {starlight && (
            <div title="Zona aproximada: la Fundación Starlight publica el nombre, no los límites">
              <dt>Cielo certificado</dt>
              <dd className="sello-starlight">
                {starlight.tipo === "reserva" ? "Reserva" : "Destino"} Starlight · {starlight.nombre}
              </dd>
            </div>
          )}
          <LineaAcceso catalogo="luz" id={sitio.id} />
          <SelloDron id={sitio.id} />
        </dl>
        <p className="enlaces">
          <a href={gmaps} target="_blank" rel="noopener">
            Cómo llegar ↗
          </a>
          <a href={osmRuta} target="_blank" rel="noopener">
            Ruta en OpenStreetMap ↗
          </a>
        </p>
      </section>
      {notaNoche && (
        <NocheEnSitio
          id={sitio.id}
          nombre={sitio.nombre}
          lat={sitio.lat}
          lon={sitio.lon}
          nota={notaNoche}
          sinPrevision
        />
      )}
      <section>
        <MapaSpot
          punto={{ id: sitio.id, nombre: sitio.nombre, lat: sitio.lat, lon: sitio.lon, clase: "n-top" }}
          lineas={[]}
        />
      </section>
    </main>
  );
}
