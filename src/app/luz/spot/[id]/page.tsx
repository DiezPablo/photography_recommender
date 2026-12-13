import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Veredicto from "@/ui/Veredicto";
import AbrirFragmento from "@/features/spots/componentes/AbrirFragmento";
import CercaDe from "@/features/spots/componentes/CercaDe";
import AccesoSpot from "@/features/spots/componentes/AccesoSpot";
import DiaPrevision from "@/features/spots/componentes/DiaPrevision";
import GaleriaSpot from "@/features/spots/componentes/GaleriaSpot";
import MapaFicha from "@/features/spots/componentes/MapaFicha";
import MasDatosSpot from "@/features/spots/componentes/MasDatosSpot";
import NocheEnSitio from "@/features/spots/componentes/NocheEnSitio";
import { notaNocheDe } from "@/features/lugares/datos";
import NocheAqui from "@/features/spots/componentes/NocheAqui";
import PlanDelDia from "@/features/spots/componentes/PlanDelDia";
import TiraDias from "@/features/spots/componentes/TiraDias";
import { mejorMomento, textoPrevision } from "@/features/spots/ficha";
import { azimutVista } from "@/features/spots/vista";
import { filasRanking, TOP_HTML } from "@/features/spots/ranking";
import { cargarEventos, starlightDe } from "@/features/eventos/datos";
import FichaSitio from "@/features/spots/componentes/FichaSitio";
import { comaTexto, mayuscula } from "@/lib/formato";
import Migas from "@/ui/Migas";
import { cargar, getSitio, getSpot, horaDe, miniatura, motivos, notaDe, NOMBRE_CORTO } from "@/features/spots/datos";

// 1500 fichas prerenderizadas ocupaban ~800 MB, cerca del límite de 1 GB de Vercel: se prerenderizan solo
// las más vistas (las del ranking de hoy) y el resto se genera al visitarlas (ISR) y queda en caché hasta
// el siguiente despliegue, que llega con cada actualización de datos.
export const dynamicParams = true;
export const revalidate = false;

export function generateStaticParams() {
  return filasRanking(0, "todos")
    .slice(0, TOP_HTML)
    .map((f) => ({ id: f.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const s = getSpot(id);
  const sitio = s ? undefined : getSitio(id);
  if (sitio) return { title: sitio.nombre, description: `${sitio.nombre}: cielo, acceso y mapa del sitio.` };
  return s
    ? {
        title: s.nombre,
        description: `Condiciones para fotografía en ${s.nombre}: luz, nubes, luna, Vía Láctea y niebla.`,
      }
    : {};
}

export default async function PaginaSpot({ params }: Props) {
  const id = (await params).id;
  const spot = getSpot(id);
  if (!spot) {
    const sitio = getSitio(id);
    if (!sitio) notFound();
    return <FichaSitio sitio={sitio} />;
  }
  const desc = spot.descubierto;
  const hoy = spot.dias[0];
  const vista = azimutVista(desc?.direccion_vista);
  const starlight = starlightDe(cargarEventos()?.starlight?.zonas ?? [], spot);
  const portada = desc?.galeria?.[0] ?? null;
  // el veredicto de la cabecera: el mejor momento de hoy, con su hora y tres motivos (con JavaScript, AbrirFragmento
  // lo cambia al momento del fragmento; sin él, manda el fragmento y el veredicto sigue en lo mejor de hoy)
  const mejorHoy = notaDe(hoy, "todos");
  const mejor = mejorHoy ? mejorMomento(hoy, mejorHoy.momento, mejorHoy.nota, spot.lat, spot.lon) : null;
  const provincia = spot.provincia ?? desc?.provincia;
  const notaNoche = desc?.noche ? notaNocheDe(spot.id) : null;
  const prevision = textoPrevision(cargar().informe?.generado, hoy?.fecha, spot.lon);

  return (
    <main className="ficha">
      <Migas
        items={
          desc?.noche
            ? [
                { texto: "Noche", href: "/luz/via-lactea" },
                { texto: "Esta noche", href: "/luz/noche" },
                { texto: mayuscula(spot.nombre) },
              ]
            : [{ texto: "Luz", href: "/luz" }, { texto: "Hoy", href: "/luz" }, { texto: mayuscula(spot.nombre) }]
        }
      />
      <Veredicto
        rotulo={[spot.tipo, provincia].filter(Boolean).join(" · ")}
        nombre={spot.nombre}
        miniatura={
          portada
            ? {
                src: miniatura(portada.url, 120) ?? portada.url,
                credito: { autor: portada.autor, licencia: portada.licencia, enlace: portada.enlace },
              }
            : null
        }
        nota={mejorHoy?.nota.nota}
        titulo={mejorHoy ? NOMBRE_CORTO[mejorHoy.momento] : undefined}
        hora={mejor ? `${mejor.ini}–${mejor.fin}` : mejorHoy ? horaDe(hoy, mejorHoy.momento) : null}
        etiquetaHora={mejor ? "Mejor momento" : "Hora"}
        prevision={prevision}
        motivos={mejorHoy ? motivos(mejorHoy.nota, 3).map((f) => comaTexto(f.texto)) : []}
        vacio={
          <>
            Sin previsión para hoy: mira <a href="#f-fotos">las fotos</a> y los meses más fotografiados más abajo.
          </>
        }
      />

      <div className="ficha-cols">
        <div className="ficha-principal">
          {hoy && <TiraDias dias={spot.dias} />}
          <AccesoSpot
            id={spot.id}
            nombre={spot.nombre}
            lat={spot.lat}
            lon={spot.lon}
            elevacion={spot.elevacion}
            fotosGoogle
          />
          <NocheAqui
            cielo={spot.contaminacion}
            starlight={starlight}
            hoy={hoy}
            enlaceVia={`/luz/via-lactea?punto=${spot.lat},${spot.lon}&spot=${encodeURIComponent(spot.id)}`}
          />
          {notaNoche && (
            <NocheEnSitio
              id={spot.id}
              nombre={spot.nombre}
              lat={spot.lat}
              lon={spot.lon}
              nota={notaNoche}
              sinPrevision={false}
            />
          )}
          {hoy && <PlanDelDia dia={hoy} />}
          <section className="ficha-bloque dias" aria-labelledby="f-prevision">
            <h2 className="rotulo" id="f-prevision">
              Previsión día a día
            </h2>
            {spot.dias.map((d, i) => (
              <DiaPrevision key={d.fecha} dia={d} indice={i} spot={spot} />
            ))}
          </section>
          <AbrirFragmento />
        </div>
        <aside className="ficha-lateral" aria-label="Mapa, fotos y datos del sitio">
          <MapaFicha spot={spot} hoy={hoy} vista={vista} />
          <GaleriaSpot spot={spot} />
          <MasDatosSpot spot={spot} vista={vista} />
        </aside>
      </div>
      <CercaDe lat={spot.lat} lon={spot.lon} id={spot.id} />
    </main>
  );
}
