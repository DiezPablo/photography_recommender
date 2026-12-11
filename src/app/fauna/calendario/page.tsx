import type { Metadata } from "next";
import Link from "next/link";
import Agenda from "@/features/eventos/componentes/Agenda";
import { activoEnMes, anoDelMes, cargarEventos, MESES } from "@/features/eventos/datos";
import { fenomenosFauna } from "@/features/fauna/eventoFauna";

export const metadata: Metadata = {
  title: "Calendario de fauna",
  description: "Qué pasa con la fauna en España cada mes: berrea, grullas, celos, invernadas y pasos migratorios.",
};

export default function CalendarioFauna() {
  const eventos = cargarEventos();
  const fauna = (eventos?.naturaleza ?? []).filter((e) => e.categoria === "fauna");
  const mesHoy = Number((eventos?.desde ?? new Date().toISOString()).slice(5, 7)) - 1;
  const fenomenos = fenomenosFauna();
  return (
    <main className="calendario calendario-fauna">
      <header className="titular">
        <p className="rotulo">Fauna · calendario</p>
        <h1>Qué pasa con la fauna cada mes</h1>
        <p className="entradilla">
          Celos, invernadas y pasos migratorios con fecha y lugar. Las fechas son las habituales y cambian cada año con
          el tiempo; las especies amenazadas, solo por zona.
        </p>
      </header>
      {fenomenos.length > 0 && (
        <p className="enlace-fenomeno">
          Con varios lugares para elegir:{" "}
          {fenomenos.map((f, i) => (
            <span key={f.id}>
              {i > 0 ? " · " : ""}
              <Link href={`/fauna/evento/${f.id}`}>
                {f.nombre} ({f.eventos.length})
              </Link>
            </span>
          ))}
        </p>
      )}
      {fauna.length === 0 && <p className="vacio">El calendario aún no está disponible.</p>}
      {MESES.map((nombre, m) => {
        // el mes en curso primero: el calendario empieza por lo que se puede ir a ver ya
        const mes = (mesHoy + m) % 12;
        const activos = fauna.filter((e) => activoEnMes(e, mes));
        if (!activos.length) return null;
        return (
          <section key={mes} className="seccion mes-fauna" id={MESES[mes]} aria-labelledby={`t-${MESES[mes]}`}>
            <h2 className="rotulo" id={`t-${MESES[mes]}`}>
              {MESES[mes]}
              {mes === mesHoy ? " · ahora" : ""}
            </h2>
            <Agenda
              eventos={activos}
              categorias={eventos!.categorias}
              mes={mes}
              ano={anoDelMes(eventos!, mes)}
              nivel={3}
            />
          </section>
        );
      })}
    </main>
  );
}
