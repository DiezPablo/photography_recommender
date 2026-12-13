import { filasPorQue, listaPorQue, type MejorMomento } from "@/features/spots/ficha";
import {
  type Momento,
  motivos,
  NOMBRE_CORTO,
  NOMBRE_MOMENTO,
  type NotaMomento,
  TEXTO_CONFIANZA,
} from "@/features/spots/modelo";
import { comaTexto, dec } from "@/lib/formato";
import Cifra from "@/ui/Cifra";
import ListaPorQue from "@/features/spots/componentes/PorQue";

/** Tarjeta de una nota: mejor momento, previsión, por qué esta nota y, plegado, el desglose en puntos. */
export default function Desglose({
  momento,
  n,
  dia,
  prevision,
  mejor,
  id,
  cuando,
}: {
  momento: Momento;
  n: NotaMomento;
  /** «Hoy · jueves 11 dic» */
  dia: string;
  /** «Previsión de las 06:40»; null si el informe no trae la hora */
  prevision: string | null;
  mejor: MejorMomento | null;
  id?: string;
  /** «de hoy», «de mañana», «del viernes»: lo que dice el veredicto al entrar por el fragmento */
  cuando?: string;
}) {
  const max = Math.max(...n.desglose.slice(1).map((f) => Math.abs(f.puntos)), 1);
  const suma = n.desglose.reduce((a, f) => a + f.puntos, 0);
  const lista = listaPorQue(n);
  const filas = filasPorQue(n);
  const puntos = (
    <ul className="desglose" aria-label={`Desglose de la nota de ${NOMBRE_MOMENTO[momento]}`}>
      {n.desglose.map((f, i) => {
        const clase = i === 0 ? "base" : f.puntos > 0 ? "mas" : f.puntos < 0 ? "menos" : "base";
        return (
          <li key={i} className={clase}>
            <span>{comaTexto(f.texto)}</span>
            <span className="pts">
              {i === 0
                ? dec(f.puntos, 1)
                : `${f.puntos > 0 ? "+" : f.puntos < 0 ? "−" : "±"}${dec(Math.abs(f.puntos), 1)}`}
            </span>
            {i > 0 && f.puntos !== 0 && (
              <span className="barra" aria-hidden="true">
                <i style={{ width: `${(Math.abs(f.puntos) / max) * 100}%` }} />
              </span>
            )}
          </li>
        );
      })}
      <li className="total">
        <span>Nota{suma > 10 || suma < 0 ? " (se recorta a 0-10)" : ""}</span>
        <span className="pts">{dec(n.nota, 1)}</span>
      </li>
    </ul>
  );
  return (
    <article
      className="nota-tarjeta"
      data-momento={momento}
      id={id}
      data-v-titulo={cuando ? `${NOMBRE_CORTO[momento]} ${cuando}` : undefined}
      data-v-hora={mejor ? `${mejor.ini}–${mejor.fin}` : undefined}
      data-v-prevision={prevision ?? undefined}
      data-v-motivos={motivos(n, 3)
        .map((f) => comaTexto(f.texto))
        .join("|")}
    >
      <p className="nota-dia rotulo">{dia}</p>
      <header>
        <Cifra nota={n.nota} variante="tarjeta" />
        <div>
          <h3>{NOMBRE_MOMENTO[momento]}</h3>
          <p>
            {prevision && (
              <>
                <span className="prevision">
                  {prevision.replace(/\d{2}:\d{2}$/, "")}
                  <span className="hora">{prevision.match(/\d{2}:\d{2}$/)?.[0]}</span>
                </span>
              </>
            )}
          </p>
        </div>
      </header>
      {mejor && (
        <p className="mejor-momento">
          Mejor momento{" "}
          <span className="hora">
            {mejor.ini}–{mejor.fin}
          </span>
          {mejor.relieve && <span className="relieve"> · {mejor.relieve}</span>}
        </p>
      )}
      {n.confianza && (
        <p
          className={`confianza c-${n.confianza}`}
          title="Misma nota calculada con las nubes de un segundo modelo (ECMWF)"
        >
          {TEXTO_CONFIANZA[n.confianza]}
        </p>
      )}
      <ListaPorQue filas={filas} lista={lista} />
      <details className="plegable ver-puntos" open={lista.length === 0}>
        <summary>Ver en puntos</summary>
        {puntos}
      </details>
    </article>
  );
}
