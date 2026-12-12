// «Otros días y momentos» (spec 030h): tabla días × momentos con cifra y escala pequeñas; cada casilla enlaza a la
// tarjeta (#d<d>-<m>), que se abre sola aunque su día esté plegado (027a).
import { type Dia, etiquetaDia, type Momento, NOMBRE_CORTO } from "@/features/spots/modelo";
import Cifra from "@/ui/Cifra";

const COLUMNAS: Momento[] = ["amanecer", "atardecer", "astro"];

export default function TiraDias({ dias }: { dias: Dia[] }) {
  return (
    <section className="ficha-bloque" aria-labelledby="f-otros">
      <h2 className="rotulo" id="f-otros">
        Otros días y momentos
      </h2>
      <table className="tira-dias">
        <caption className="sr">Nota de cada momento en cada día; cada casilla lleva a su tarjeta</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            {COLUMNAS.map((m) => (
              <th scope="col" key={m}>
                {NOMBRE_CORTO[m]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dias.map((d, i) => {
            const et = etiquetaDia(d.fecha, i);
            return (
              <tr key={d.fecha}>
                <th scope="row">
                  {et.corto}
                  <small>{et.largo.split(" ").slice(1).join(" ")}</small>
                </th>
                {COLUMNAS.map((m) => {
                  const n = d.notas[m];
                  return (
                    <td key={m}>
                      {n ? (
                        <a href={`#d${i}-${m}`} aria-label={`${NOMBRE_CORTO[m]} ${et.corto} ${et.largo}`}>
                          <Cifra nota={n.nota} variante="fila" />
                        </a>
                      ) : (
                        <span aria-label="sin nota">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
