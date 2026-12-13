// Previsión de un día en la ficha (spec 030h): la tarjeta de cada momento y, plegados en «Más datos de este día»,
// los paneles de sol, luna y Vía Láctea.
import { coma, dec } from "@/lib/formato";
import Desglose from "@/features/spots/componentes/Desglose";
import { mejorMomento, textoPrevision } from "@/features/spots/ficha";
import { textoMarea } from "@/features/spots/mar";
import {
  cargar,
  type Dia,
  etiquetaDia,
  MOMENTOS,
  rumbo,
  type Spot,
  TEXTO_AVISO,
  tramoTexto,
} from "@/features/spots/datos";

const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${Math.round(v)} %`);

function Nubes({ m }: { m: NonNullable<Dia["meteo"]["amanecer"]> }) {
  const capas: [string, number][] = [
    ["Altas", m.nubes_altas],
    ["Medias", m.nubes_medias],
    ["Bajas", m.nubes_bajas],
    ["Horizonte*", m.nubes_horizonte],
  ];
  return (
    <div className="nubes-capas" aria-label="Nubes por capas">
      {capas.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <span className="pista">
            <i style={{ width: `${v}%` }} />
          </span>
          <span className="num">{v} %</span>
        </div>
      ))}
    </div>
  );
}

function BloqueLuz({ dia, momento }: { dia: Dia; momento: "amanecer" | "atardecer" }) {
  const m = dia.meteo[momento];
  const mar = dia.mar?.[momento];
  const s = dia.sol;
  const am = momento === "amanecer";
  return (
    <div className="panel">
      <h3 className="rotulo">{am ? "Amanecer" : "Atardecer"}</h3>
      <dl className="datos">
        <dt>{am ? "Salida del sol" : "Puesta del sol"}</dt>
        <dd>{am ? s.amanecer : s.atardecer}</dd>
        {(am ? s.amanecer_relieve : s.atardecer_relieve) &&
          (am ? s.amanecer_relieve : s.atardecer_relieve) !== (am ? s.amanecer : s.atardecer) && (
            <>
              <dt>{am ? "Asoma sobre el relieve" : "Se esconde tras el relieve"}</dt>
              <dd>
                {am ? s.amanecer_relieve : s.atardecer_relieve} ({am ? s.relieve_amanecer : s.relieve_atardecer}°)
              </dd>
            </>
          )}
        <dt>Hora azul</dt>
        <dd>{tramoTexto(am ? s.azul_manana : s.azul_tarde)}</dd>
        <dt>Hora dorada</dt>
        <dd>{tramoTexto(am ? s.dorada_manana : s.dorada_tarde)}</dd>
        <dt>Azimut del sol</dt>
        <dd>{rumbo(am ? s.az_amanecer : s.az_atardecer)}</dd>
        {mar && textoMarea(mar) && (
          <>
            <dt>Marea</dt>
            <dd>{textoMarea(mar)}</dd>
          </>
        )}
        {m && (
          <>
            <dt>Visibilidad</dt>
            <dd>{coma(m.visibilidad_km)} km</dd>
            <dt>Prob. de lluvia</dt>
            <dd>{m.lluvia} %</dd>
            <dt>Viento · temperatura</dt>
            <dd>
              {m.viento} km/h · {m.temperatura} °C
            </dd>
          </>
        )}
      </dl>
      {m && <Nubes m={m} />}
    </div>
  );
}

function BloqueNoche({ dia, spot }: { dia: Dia; spot: Spot }) {
  const n = dia.noche;
  const vl = n.via_lactea;
  const mn = dia.meteo.noche;
  const lp = spot.contaminacion;
  return (
    <>
      <div className="panel">
        <h3 className="rotulo">Luna y oscuridad</h3>
        <dl className="datos">
          <dt>Noche astronómica</dt>
          <dd>{n.ini ? `${n.ini}–${n.fin}` : "no hay"}</dd>
          <dt>Fase</dt>
          <dd>
            {n.luna.fase} · {n.luna.iluminacion} %
          </dd>
          <dt>Salida · puesta</dt>
          <dd>
            {n.luna.salida ?? "—"} · {n.luna.puesta ?? "—"}
          </dd>
          {n.luna.evento && (
            <>
              <dt>{n.luna.evento.tipo === "salida" ? "Asoma sobre el paisaje" : "Se oculta tras el paisaje"}</dt>
              <dd>
                {n.luna.evento.hora} hacia {rumbo(n.luna.evento.azimut)} (sol a {n.luna.evento.altura_sol}°)
              </dd>
            </>
          )}
          <dt>Noche sin luna</dt>
          <dd>
            {n.luna.sin_luna.length ? n.luna.sin_luna.map((t) => tramoTexto(t)).join(", ") : "ninguna"}
            {n.luna.horas_sin_luna ? ` (${coma(n.luna.horas_sin_luna)} h)` : ""}
          </dd>
          {lp && (
            <>
              <dt>Contaminación lumínica</dt>
              <dd>
                ≈ Bortle {lp.bortle} · {dec(lp.sqm, 2)} mag/″² · {lp.descripcion}
              </dd>
            </>
          )}
        </dl>
      </div>
      <div className="panel">
        <h3 className="rotulo">Vía Láctea y meteo nocturna</h3>
        <dl className="datos">
          {(() => {
            const v = dia.notas.astro?.modelo?.ventana as [string, string] | undefined;
            return v ? (
              <>
                <dt>Mejor ventana de 3 h</dt>
                <dd>
                  {v[0]}–{v[1]}
                </dd>
              </>
            ) : null;
          })()}
          <dt>Núcleo sobre 10°</dt>
          <dd>{vl.tramos.length ? vl.tramos.map((t) => tramoTexto(t)).join(", ") : "no sale de noche"}</dd>
          {vl.altura_max !== null && (
            <>
              <dt>Altura máxima</dt>
              <dd>
                {vl.altura_max}° a las {vl.hora_max} ({rumbo(vl.azimut_max)})
              </dd>
              <dt>Fotografiable sin luna</dt>
              <dd>{vl.horas_sin_luna ? `${coma(vl.horas_sin_luna)} h` : "no"}</dd>
            </>
          )}
          {mn && (
            <>
              <dt>Nubosidad</dt>
              <dd>{pct(mn.nubes)}</dd>
              <dt>Humedad</dt>
              <dd>{pct(mn.humedad)}</dd>
              <dt>Temp. mínima · punto de rocío</dt>
              <dd>
                {mn.temp_min ?? "—"} °C · {mn.punto_rocio ?? "—"} °C
              </dd>
              <dt>Viento · rachas</dt>
              <dd>
                {mn.viento} km/h · {mn.rachas ?? "—"} km/h
              </dd>
              {mn.vapor_mm != null && (
                <>
                  <dt>Vapor de agua (columna)</dt>
                  <dd>{coma(mn.vapor_mm)} mm</dd>
                </>
              )}
              {mn.aod != null && (
                <>
                  <dt>Aerosoles (AOD)</dt>
                  <dd>{coma(mn.aod)}</dd>
                </>
              )}
              {mn.cupula && (
                <>
                  <dt>Cúpula de luz</dt>
                  <dd>
                    zona {mn.cupula.zona} a {mn.cupula.km} km hacia {mn.cupula.hacia ?? "el sur"}
                  </dd>
                </>
              )}
            </>
          )}
        </dl>
      </div>
    </>
  );
}

/** La luna sin salida ni puesta en el crepúsculo no es una nota: una línea, no una tarjeta (S8). */
const sinEvento = (m: string, n: { desglose: { texto: string }[] }) =>
  m === "luna" && n.desglose[0]?.texto.startsWith("Sin salida ni puesta de luna");

export default function DiaPrevision({ dia, indice, spot }: { dia: Dia; indice: number; spot: Spot }) {
  const et = etiquetaDia(dia.fecha);
  const cuando = et.corto === "Hoy" ? "de hoy" : et.corto === "Mañana" ? "de mañana" : `del ${et.largo.split(" ")[0]}`;
  const prevision = textoPrevision(cargar().informe?.generado, spot.dias[0]?.fecha, spot.lon);
  return (
    <details className="dia" open={indice === 0} id={`dia-${indice}`}>
      <summary>
        <h2>{et.corto === et.largo.slice(0, 3) ? et.largo : `${et.corto} · ${et.largo}`}</h2>
        {dia.fiabilidad !== "alta" && (
          <span className={`fiabilidad ${dia.fiabilidad}`}>fiabilidad {dia.fiabilidad}</span>
        )}
      </summary>
      <div className="dia-cuerpo">
        {dia.avisos.length > 0 && (
          <div className="avisos">
            {dia.avisos.map((a) => (
              <span key={a} className="aviso">
                {TEXTO_AVISO[a] ?? a}
              </span>
            ))}
          </div>
        )}
        <div className="notas-grid">
          {MOMENTOS.map((m) => {
            const n = dia.notas[m];
            return n && !sinEvento(m, n) ? (
              <Desglose
                key={m}
                momento={m}
                n={n}
                dia={et.corto === et.largo.slice(0, 3) ? et.largo : `${et.corto} · ${et.largo}`}
                prevision={prevision}
                mejor={mejorMomento(dia, m, n, spot.lat, spot.lon)}
                id={`d${indice}-${m}`}
                cuando={cuando}
              />
            ) : null;
          })}
        </div>
        {dia.notas.luna && sinEvento("luna", dia.notas.luna) && (
          <p className="nota-pie sin-luna">Sin salida ni puesta de luna en el crepúsculo.</p>
        )}
        <details className="plegable mas-dia">
          <summary>Más datos de este día</summary>
          <div className="datos-grid">
            <BloqueLuz dia={dia} momento="amanecer" />
            <BloqueLuz dia={dia} momento="atardecer" />
            <BloqueNoche dia={dia} spot={spot} />
          </div>
          {dia.mar && dia.mar.mareas.length > 0 && (
            <p className="mareas">
              <b>Mareas</b>{" "}
              {dia.mar.rango_m < 0.4
                ? `apenas se notan (${Math.round(dia.mar.rango_m * 100)} cm)`
                : dia.mar.mareas.map((x) => `${x.tipo === "alta" ? "pleamar" : "bajamar"} ${x.t}`).join(" · ")}
              {dia.mar.rango_m >= 0.4 && <small> · {dia.mar.rango_m.toLocaleString("es-ES")} m de diferencia</small>}
            </p>
          )}
          <p className="nota-pie">
            * Horizonte: máximo de nubes bajas en el camino del sol (a 15, 40, 80 y 150 km en su dirección). Si hay un
            banco de nubes allí, el sol no llega a iluminar el cielo desde abajo.
          </p>
        </details>
      </div>
    </details>
  );
}
