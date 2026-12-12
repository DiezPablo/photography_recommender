// «Lo habitual» de un sitio sin previsión (spec 028e): por mes, de cada 100 días cuántos salen buenos al amanecer y
// al atardecer = frecuencia de la zona (ERA5) × lo que da de sí el lugar (idoneidad, spec 013). Sin «Hoy» ni enlaces
// a otros spots: no es una previsión ni una nota validada.
import TablaClima from "@/features/clima/componentes/TablaClima";
import { cargarClima, climaDe, type PuntoClima } from "@/features/clima/datos";
import { luzDeLugares } from "@/features/lugares/datos";

export default function LoHabitualSitio({ id, lat, lon }: { id: string; lat: number; lon: number }) {
  const clima = cargarClima();
  const p = climaDe(clima, lat, lon);
  const ido = luzDeLugares().get(id)?.idoneidad;
  if (!clima || !p || !ido) return null;
  const punto: PuntoClima = {
    ...p,
    amanecer: p.amanecer.map((v, i) => (v === null ? null : Math.round((v * ido.amanecer[i]) / 10))),
    atardecer: p.atardecer.map((v, i) => (v === null ? null : Math.round((v * ido.atardecer[i]) / 10))),
  };
  return (
    <section className="ficha-bloque clima-spot" aria-labelledby="f-habitual">
      <h2 className="rotulo" id="f-habitual">
        Lo habitual
      </h2>
      <TablaClima punto={punto} series={["atardecer", "amanecer"]} />
      <p className="nota-pie">
        Sin previsión del tiempo. Por mes, de cada 100 días, cuántos salen buenos: la frecuencia de la zona (reanálisis
        ERA5, {clima.desde.slice(0, 4)}-{clima.hasta.slice(0, 4)}) por lo que da de sí el lugar (relieve hacia el sol).
        Es un criterio de orden explicado, no una nota validada.
      </p>
    </section>
  );
}
