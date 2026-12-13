// «Fotos» (spec 030h): lo que fotografía la gente en Wikimedia Commons y en qué meses.
import { MESES_LARGOS, type Spot } from "@/features/spots/datos";
import Sep from "@/ui/Sep";

export default function GaleriaSpot({ spot }: { spot: Spot }) {
  const desc = spot.descubierto;
  const maxMes = Math.max(...(desc?.meses ?? [0]), 1);
  return (
    <section className="ficha-bloque" aria-labelledby="f-fotos">
      <h2 className="rotulo" id="f-fotos">
        Fotos · lo que fotografía la gente
      </h2>
      {desc && desc.galeria.length > 0 ? (
        <div className="galeria">
          {desc.galeria.map((f) => (
            <figure key={f.url}>
              <a href={f.enlace} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.titulo || `Foto de ${spot.nombre}`} loading="lazy" width={320} height={240} />
              </a>
              <figcaption>
                ©{" "}
                <a href={f.enlace} target="_blank" rel="noopener">
                  {f.autor}
                </a>{" "}
                <Sep />
                {f.licencia || "ver licencia"}
                {f.fecha ? `\u00a0· ${f.fecha.slice(0, 4)}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="ficha-vacio">No hay fotos de este punto en Wikimedia Commons.</p>
      )}
      {desc && desc.meses.some((m) => m > 0) && (
        <div className="ficha-meses">
          <h3>Meses más fotografiados: {desc.meses_top.map((m) => MESES_LARGOS[m - 1]).join(", ")}</h3>
          <div className="meses" aria-hidden="true">
            {desc.meses.map((v, i) => (
              <div key={i} style={{ height: `${(v / maxMes) * 100}%` }} title={`${MESES_LARGOS[i]}: ${v}`} />
            ))}
          </div>
          <div className="meses-et" aria-hidden="true">
            {"EFMAMJJASOND".split("").map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
          {(desc.pct_amanecer > 0 || desc.pct_atardecer > 0 || desc.pct_noche > 0) && (
            <p className="nota-pie">
              Fotos con hora conocida: {desc.pct_amanecer} % al amanecer, {desc.pct_atardecer} % al atardecer,{" "}
              {desc.pct_noche} % de noche.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
