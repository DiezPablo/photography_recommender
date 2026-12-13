// Ficha de un sitio sin previsión (specs 028a y 030h), con el orden de la ficha de spot: veredicto (sin cifra), cómo se
// llega, el cielo y el mapa. Sin «Otros días», sin «Previsión día a día» y ningún enlace a otro spot para ver las nubes.
// Un sitio con marca de noche (028c) lleva «Noche en este sitio» y ni meteo ni climatología; uno de paisaje (028e)
// lleva «El cielo aquí» y «Lo habitual» por mes.
import Migas from "@/ui/Migas";
import AccesoSpot from "@/features/spots/componentes/AccesoSpot";
import NocheEnSitio from "@/features/spots/componentes/NocheEnSitio";
import { notaNocheDe } from "@/features/lugares/datos";
import NocheAqui from "@/features/spots/componentes/NocheAqui";
import LoHabitualSitio from "@/features/spots/componentes/LoHabitualSitio";
import Veredicto from "@/ui/Veredicto";
import { cargarEventos, starlightDe } from "@/features/eventos/datos";
import MapaSpot from "@/features/spots/componentes/MapaSpot";
import type { SitioSinPrevision } from "@/features/spots/modelo";
import { mayuscula } from "@/lib/formato";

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
  const notaNoche = sitio.noche ? notaNocheDe(sitio.id) : null;
  const tipo = sitio.tipo_osm ? TIPO[sitio.tipo_osm] : null;
  return (
    <main className="ficha">
      <Migas
        items={
          sitio.noche
            ? [
                { texto: "Noche", href: "/luz/via-lactea" },
                { texto: "Esta noche", href: "/luz/noche" },
                { texto: mayuscula(sitio.nombre) },
              ]
            : [{ texto: "Luz", href: "/luz" }, { texto: "Hoy", href: "/luz" }, { texto: mayuscula(sitio.nombre) }]
        }
      />
      <Veredicto
        rotulo={[tipo, sitio.provincia].filter(Boolean).join(" · ")}
        nombre={sitio.nombre}
        vacio="Sin previsión del tiempo para este sitio."
      />
      <div className="ficha-cols">
        <div className="ficha-principal">
          <AccesoSpot id={sitio.id} nombre={sitio.nombre} lat={sitio.lat} lon={sitio.lon} />
          {notaNoche ? (
            <NocheEnSitio
              id={sitio.id}
              nombre={sitio.nombre}
              lat={sitio.lat}
              lon={sitio.lon}
              nota={notaNoche}
              sinPrevision
              starlight={starlight}
            />
          ) : (
            <>
              <NocheAqui titulo="El cielo aquí" cielo={sitio.contaminacion} starlight={starlight} />
              <LoHabitualSitio id={sitio.id} lat={sitio.lat} lon={sitio.lon} />
            </>
          )}
        </div>
        <aside className="ficha-lateral" aria-label="Mapa">
          <section className="ficha-bloque" aria-labelledby="f-mapa">
            <h2 className="rotulo" id="f-mapa">
              Mapa
            </h2>
            <MapaSpot
              punto={{ id: sitio.id, nombre: sitio.nombre, lat: sitio.lat, lon: sitio.lon }}
              lineas={[]}
              satelite={false}
            />
          </section>
        </aside>
      </div>
    </main>
  );
}
