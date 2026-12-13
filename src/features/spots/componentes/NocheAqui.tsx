// «La noche aquí» (spec 030h): el cielo del sitio (Bortle, Starlight) y, si hay previsión, la Vía Láctea y la luna
// de esta noche. En un sitio sin previsión sale solo el cielo.
// Hueco de 028c: «Noche en este sitio» (nota fija de noche) sustituirá a esta sección en los sitios nocturnos.
import Link from "next/link";
import { type Dia, rumbo, type Spot, tramoTexto } from "@/features/spots/modelo";
import { dec } from "@/lib/formato";
import type { ZonaStarlight } from "@/features/eventos/modelo";

type Cielo = Spot["contaminacion"];

export default function NocheAqui({
  titulo = "La noche aquí",
  cielo,
  starlight,
  hoy,
  enlaceVia,
}: {
  titulo?: string;
  cielo?: Cielo;
  starlight: Pick<ZonaStarlight, "tipo" | "nombre"> | null | undefined;
  hoy?: Dia;
  enlaceVia?: string;
}) {
  if (!cielo && !starlight && !hoy) return null;
  const vl = hoy?.noche.via_lactea;
  const luna = hoy?.noche.luna;
  return (
    <section className="ficha-bloque" aria-labelledby="f-noche">
      <h2 className="rotulo" id="f-noche">
        {titulo}
      </h2>
      <dl className="ficha-datos">
        {cielo && (
          <div>
            <dt>Cielo</dt>
            <dd>
              Bortle ≈{cielo.bortle} · {dec(cielo.sqm, 2)} mag/″²
              <small className="nota-dato">
                Zona {cielo.zona} del atlas de D. Lorenz (brillo en el cénit); Bortle es una equivalencia aproximada.
              </small>
            </dd>
          </div>
        )}
        {starlight && (
          <div>
            <dt>Cielo certificado</dt>
            <dd className="sello-starlight">
              {starlight.tipo === "reserva" ? "Reserva" : "Destino"} Starlight · {starlight.nombre}
              <small className="nota-dato">
                Zona aproximada: la Fundación Starlight publica el nombre, no los límites.
              </small>
            </dd>
          </div>
        )}
        {vl && (
          <div>
            <dt>Vía Láctea esta noche</dt>
            <dd>
              {vl.tramos.length
                ? `${vl.tramos.map((t) => tramoTexto(t)).join(", ")}${
                    vl.altura_max !== null ? ` · hasta ${vl.altura_max}° hacia ${rumbo(vl.azimut_max)}` : ""
                  }`
                : "no sale de noche"}
            </dd>
          </div>
        )}
        {luna && (
          <div>
            <dt>Luna</dt>
            <dd>
              {luna.fase} · {luna.iluminacion} %
            </dd>
          </div>
        )}
      </dl>
      {enlaceVia && (
        <p className="enlaces">
          <Link href={enlaceVia}>Vía Láctea desde aquí</Link>
        </p>
      )}
    </section>
  );
}
