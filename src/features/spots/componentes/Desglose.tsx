import { filasPorQue, listaPorQue, type MejorMomento, recuento, type Estado } from "@/features/spots/ficha";
import { calificacion, type Momento, NOMBRE_MOMENTO, type NotaMomento, TEXTO_CONFIANZA } from "@/features/spots/modelo";
import Cifra from "@/ui/Cifra";
import { IconoBien, IconoMal, IconoRegular } from "@/ui/Iconos";

const ICONO: Record<Estado, () => React.ReactNode> = {
  bien: () => <IconoBien />,
  regular: () => <IconoRegular />,
  mal: () => <IconoMal />,
};

/** Tarjeta de una nota: mejor momento, previsión, por qué esta nota y, plegado, el desglose en puntos. */
export default function Desglose({
  momento,
  n,
  dia,
  prevision,
  mejor,
  id,
}: {
  momento: Momento;
  n: NotaMomento;
  /** «Hoy · jueves 11 dic» */
  dia: string;
  /** «Previsión de las 06:40»; null si el informe no trae la hora */
  prevision: string | null;
  mejor: MejorMomento | null;
  id?: string;
}) {
  const cal = calificacion(n.nota);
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
            <span>{f.texto}</span>
            <span className="pts">
              {i === 0
                ? f.puntos.toFixed(1)
                : `${f.puntos > 0 ? "+" : f.puntos < 0 ? "−" : "±"}${Math.abs(f.puntos).toFixed(1)}`}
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
        <span className="pts">{n.nota.toFixed(1)}</span>
      </li>
    </ul>
  );
  return (
    <article className="nota-tarjeta" data-momento={momento} id={id}>
      <p className="nota-dia rotulo">{dia}</p>
      <header>
        <Cifra nota={n.nota} className="grande" />
        <div>
          <h3>{NOMBRE_MOMENTO[momento]}</h3>
          <p>
            <span className={`cal ${cal.clase}`}>{cal.texto}</span>
            {prevision && (
              <>
                {" · "}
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
      {lista.length > 0 && (
        <section className="porque-bloque" aria-label="Por qué esta nota">
          <div className="porque-cab">
            <h4 className="rotulo">Por qué esta nota</h4>
            <span className="porque-recuento">{recuento(lista)}</span>
          </div>
          <ul className="porque">
            {filas.map((f, i) => (
              <li key={i} data-estado={f.estado}>
                <span className="porque-icono" aria-hidden="true">
                  {ICONO[f.estado]()}
                </span>
                <span className="porque-nombre">
                  <span className="sr">{f.textoEstado}: </span>
                  {f.nombre}
                </span>
                {f.valor && <span className="porque-valor">{f.valor}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <details className="plegable ver-puntos" open={lista.length === 0}>
        <summary>Ver en puntos</summary>
        {puntos}
      </details>
    </article>
  );
}
