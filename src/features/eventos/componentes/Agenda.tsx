// Agenda de un mes: eventos por fecha y semana, cada uno con icono y nombre de su categoría y «Dónde verlo →».
// Sin JS: todo son enlaces. Las categorías son bordes e iconos, nunca color solo.
import Link from "next/link";
import { agendaDelMes } from "@/features/eventos/agenda";
import { type Categoria, type EventoNaturaleza, fechaCorta, mesDe, rutaEvento } from "@/features/eventos/modelo";
import { IconoAgua, IconoFlora, IconoNieve, IconoOtono, IconoPaisaje, IconoPajaro } from "@/ui/Iconos";

const ICONO: Record<Categoria, () => React.ReactNode> = {
  flora: () => <IconoFlora />,
  otono: () => <IconoOtono />,
  paisaje: () => <IconoPaisaje />,
  agua: () => <IconoAgua />,
  nieve: () => <IconoNieve />,
  fauna: () => <IconoPajaro />,
};

export default function Agenda({
  eventos,
  categorias,
  mes,
  ano,
  nivel = 3,
}: {
  eventos: EventoNaturaleza[];
  categorias: Record<Categoria, string>;
  mes: number;
  ano: number;
  /** nivel del encabezado de cada semana (el de la sección + 1) */
  nivel?: 3 | 4;
}) {
  const grupos = agendaDelMes(eventos, mes, ano);
  const H = `h${nivel}` as "h3" | "h4";
  return (
    <div className="agenda">
      {grupos.map((g) => (
        <section key={g.clave} className="agenda-semana" aria-label={g.titulo}>
          <H className="agenda-titulo">{g.titulo}</H>
          <ol className="agenda-lista">
            {g.items.map(({ evento: e, fecha, enMarcha }) => (
              <li key={e.id} className={`agenda-evento cat-${e.categoria}`} data-fecha={fecha}>
                <p className="agenda-cat rotulo">
                  <span className="agenda-icono">{ICONO[e.categoria]()}</span>
                  {categorias[e.categoria]}
                  {mesDe(e.pico) === mes && <span className="en-pico">En su mejor momento</span>}
                </p>
                <p className="agenda-nombre">
                  <Link href={rutaEvento(e)}>{e.nombre}</Link>
                </p>
                <p className="agenda-meta">
                  <span>
                    {enMarcha ? "En marcha hasta el" : "Del"} {enMarcha ? "" : `${fechaCorta(e.desde)} al `}
                    {fechaCorta(e.hasta)}
                  </span>
                  <span>{e.provincia ?? e.lugar}</span>
                </p>
                <p className="agenda-donde" aria-hidden>
                  Dónde verlo →
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
