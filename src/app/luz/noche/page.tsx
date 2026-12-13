// Noche (spec 030g): lo nocturno en un sitio. La luna y la noche cerrada de hoy, las tres mejores filas de la nota de
// noche, las dos herramientas (arriba, a dos toques desde la barra) y las próximas noches señaladas. Estática, se regenera con cada despliegue de datos.
// «Sitios para la noche» (028c) saldrá aquí cuando esté en main.
import type { Metadata } from "next";
import Link from "next/link";
import { proximasNoches, resumenNoche } from "@/features/consulta/noche";
import { cargar, NOMBRE_CORTO } from "@/features/spots/datos";
import { filasRanking } from "@/features/spots/ranking";
import Cifra from "@/ui/Cifra";
import { IconoLunaLlena, IconoNocheSeccion } from "@/ui/Iconos";
import TarjetaSeccion from "@/ui/TarjetaSeccion";
import { mayuscula } from "@/lib/formato";

export const metadata: Metadata = {
  title: "Noche · Luz y cielo",
  description:
    "Qué hacer esta noche o en una noche sin luna: los mejores sitios, la Vía Láctea y la luna sobre un objeto.",
};

export default function Noche() {
  const fechas = cargar().informe?.fechas ?? [];
  const hoy = fechas[0] ?? new Date().toISOString().slice(0, 10);
  const filas = fechas.length ? filasRanking(0, "astro").slice(0, 3) : [];
  const senaladas = proximasNoches(hoy);
  return (
    <main className="prosa" data-seccion="luz">
      <h1>Noche</h1>
      <p className="entradilla">{resumenNoche(hoy)}</p>
      <div className="lista-tarjetas">
        <TarjetaSeccion href="/luz/via-lactea" icono={<IconoNocheSeccion />} titulo="Vía Láctea desde aquí">
          Elige un punto y te decimos cómo se ve y qué noches.
        </TarjetaSeccion>
        <TarjetaSeccion href="/luz/alinear" icono={<IconoLunaLlena />} titulo="Sobre un objeto">
          La luna llena o el núcleo encima de un faro, un castillo, una torre.
        </TarjetaSeccion>
      </div>
      {filas.length > 0 && (
        <section className="dia-plan" aria-labelledby="esta-noche">
          <h2 id="esta-noche">Esta noche</h2>
          <ol className="ranking" aria-label="Los mejores spots de esta noche">
            {filas.map((f, i) => (
              <li key={f.id}>
                <Link href={`/luz/spot/${f.id}#d0-${f.momento}`} className="fila" data-spot={f.id}>
                  <span className="pos">{String(i + 1).padStart(2, "0")}</span>
                  <Cifra nota={f.nota} />
                  <div className="fila-txt">
                    <h3>{mayuscula(f.nombre)}</h3>
                    <p className="meta">
                      <span>{NOMBRE_CORTO[f.momento]}</span>
                      {f.hora && <span>{f.hora}</span>}
                      {f.provincia && <span className="prov">{f.provincia}</span>}
                    </p>
                    {f.frase && <p className="por-que">{f.frase}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ol>
          <p className="nota-pie">
            <Link href="/luz/dia/0/astro">Ver todas →</Link>
          </p>
        </section>
      )}
      {senaladas.length > 0 && (
        <section className="dia-plan" aria-labelledby="senaladas">
          <h2 id="senaladas">Próximas noches señaladas</h2>
          <ul className="noches-senaladas">
            {senaladas.map((s) => (
              <li key={s.fecha + s.texto}>
                <Link href={s.href}>{s.texto}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
