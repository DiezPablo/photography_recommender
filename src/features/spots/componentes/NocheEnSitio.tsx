// «Noche en este sitio» (spec 028c, sobre el diseño de la 030): la nota fija del sitio con la lista «Por qué esta
// nota» y los enlaces a «Vía Láctea desde aquí» y «Sobre un objeto». Sin meteo de ningún tipo (ni previsión ni
// climatología) ni enlaces a otro spot para ver las nubes. `sinPrevision`: el sitio no tiene previsión del tiempo.
import Link from "next/link";
import type { NotaNoche } from "@/features/lugares/datos";
import type { ZonaStarlight } from "@/features/eventos/modelo";
import { type FactorLista, type FilaPorQue, TEXTO_ESTADO } from "@/features/spots/ficha";
import { dronDe } from "@/features/dron/datos";
import { avisoProtegido } from "@/features/dron/aviso";
import ListaPorQue from "@/features/spots/componentes/PorQue";
import { urlVia } from "@/features/vialactea/consulta";
import Cifra from "@/ui/Cifra";

const ORDEN = ["mal", "regular", "bien"];

export default function NocheEnSitio({
  id,
  nombre,
  lat,
  lon,
  nota,
  sinPrevision,
  starlight,
}: {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  nota: NotaNoche;
  sinPrevision: boolean;
  starlight?: Pick<ZonaStarlight, "tipo" | "nombre"> | null;
}) {
  const factores = [...nota.factores].sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  const filas: FilaPorQue[] = factores.map((f) => ({
    estado: f.estado,
    textoEstado: TEXTO_ESTADO[f.estado],
    nombre: f.nombre,
    valor: f.valor,
  }));
  const lista: FactorLista[] = factores.map((f) => ({ factor: { texto: f.nombre, puntos: 0 }, estado: f.estado }));
  const aviso = avisoProtegido(dronDe(id)?.zonas ?? []);
  const alinear = new URLSearchParams({ astro: "via", punto: `${lat.toFixed(5)}, ${lon.toFixed(5)}`, nombre });
  return (
    <section className="ficha-bloque noche-sitio" aria-labelledby="f-noche-sitio">
      <h2 className="rotulo" id="f-noche-sitio">
        Noche en este sitio
      </h2>
      <div className="noche-sitio-nota">
        <Cifra nota={nota.nota} variante="tarjeta" />
        <p>
          <b>Nota fija de la noche</b>
          <small>
            {sinPrevision ? "Sin previsión del tiempo: es lo que da de sí el sitio" : "Lo que da de sí el sitio"}
          </small>
        </p>
      </div>
      <ListaPorQue filas={filas} lista={lista} />
      {starlight && (
        <p className="nota-dato sello-starlight">
          {starlight.tipo === "reserva" ? "Reserva" : "Destino"} Starlight · {starlight.nombre}
        </p>
      )}
      {aviso && (
        <p className="nota-dato aviso-protegido">
          Está en {aviso.nombre} ({aviso.figura}): consulta las normas de acceso nocturno
        </p>
      )}
      <p className="enlaces">
        <Link href={urlVia({ lat, lon, spot: id })}>Vía Láctea desde aquí</Link>
        <Link href={`/luz/alinear?${alinear.toString()}`}>Sobre un objeto</Link>
      </p>
    </section>
  );
}
