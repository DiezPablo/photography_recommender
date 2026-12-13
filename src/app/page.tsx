// Portada de Rasante (spec 030e): «¿Cuándo tienes tiempo?» respondida de entrada. Cuatro pastillas (Hoy, Este finde,
// Otra fecha, Varios días) y debajo la respuesta de luz de tu zona, la de fauna, la noche y lo que está en temporada.
// Lee la cookie `rasante_ccaa` (la escribe el proxy), así que se sirve en el servidor en cada visita; todo sale en
// el HTML, sin JavaScript. Los enlaces antiguos a la carta de fauna se redirigen en next.config.ts.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { escalaCuartil } from "@/features/escala";
import { rutaHabitual } from "@/features/clima/habitual";
import { comunidades } from "@/features/consulta/resultados";
import {
  estaNoche,
  KM_CERCA,
  planDeLuz,
  resolverZona,
  respuestaFauna,
  fenomenosEnMarcha,
} from "@/features/consulta/portada";
import { fechaCorta, rutaEvento } from "@/features/eventos/datos";
import { rutaDia } from "@/features/spots/componentes/VistaDia";
import { cargar, NOMBRE_CORTO } from "@/features/spots/datos";
import { COOKIE_CCAA, COOKIE_CERCA, leerCerca } from "@/lib/zona";
import { MESES } from "@/lib/fechas";
import CercaDeMi from "@/ui/CercaDeMi";
import Cifra from "@/ui/Cifra";
import Escala from "@/ui/Escala";
import { IconoAmanecer, IconoCalendario, IconoNocheSeccion, IconoPajaro, IconoCamara } from "@/ui/Iconos";
import TarjetaSeccion from "@/ui/TarjetaSeccion";
import Sep from "@/ui/Sep";

export const metadata: Metadata = {
  title: { absolute: "Rasante · dónde ir a fotografiar naturaleza en España" },
  description:
    "Dime cuándo tienes tiempo y te digo dónde ir: la mejor luz de hoy y del finde, lo que suele ir bien cada mes y dónde ver fauna en España según la época.",
};

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Portada({ searchParams }: Props) {
  const q = await searchParams;
  const finde = q.cuando === "finde";
  const galletas = await cookies();
  const cerca = leerCerca(galletas.get(COOKIE_CERCA)?.value); // 1 decimal (~11 km); el servidor no la guarda
  const zona = cerca ? null : resolverZona(galletas.get(COOKIE_CCAA)?.value, comunidades());
  const { informe } = cargar();
  const hoy = informe?.fechas?.[0] ?? new Date().toISOString().slice(0, 10);
  const plan = planDeLuz(finde ? "finde" : "hoy", zona, cerca);
  const f = plan.fila;
  const fauna = respuestaFauna(plan, zona, hoy, cerca);
  const noche = estaNoche(hoy);
  const temporada = [
    ...fenomenosEnMarcha(hoy, "paisaje", zona).slice(0, 2),
    ...fenomenosEnMarcha(hoy, "fauna", zona),
  ].slice(0, 3);
  const donde = cerca ? "cerca de ti" : plan.enZona && zona ? zona : "toda España";
  const cuando = finde ? "este finde" : "hoy";
  return (
    <main className="portada-rasante">
      <header className="portada-cabecera">
        <h1>¿Cuándo tienes tiempo?</h1>
        <nav className="cuando" aria-label="¿Cuándo?">
          <Link href="/" aria-current={finde ? undefined : "page"}>
            Hoy
          </Link>
          <Link href="/?cuando=finde" aria-current={finde ? "page" : undefined}>
            Este finde
          </Link>
          <Link href="/buscar">Otra fecha</Link>
          <Link href="/plan">Varios días</Link>
        </nav>
        <div className="linea-zona" aria-live="polite">
          {cerca ? (
            <>
              <b>⌖ Cerca de ti</b>
              <Sep />
              lo mejor a menos de {KM_CERCA} km
              <Sep />
              ordenado por cercanía <Link href="/zona?volver=/">Cambiar</Link>
            </>
          ) : zona ? (
            <>
              <b>En {zona}</b>
              <Sep />
              <Link href="/zona?volver=/">Cambiar</Link>
            </>
          ) : (
            <>
              <b>En toda España</b>
              <Sep />
              <CercaDeMi comunidades={comunidades()} variante="linea" />
              <Sep />
              <Link href="/zona?volver=/">Elige tu zona</Link>
            </>
          )}
        </div>
      </header>

      <div className="portada-cuerpo">
        <section className="inicio-luz" aria-labelledby="inicio-luz">
          <h2 className="rotulo" id="inicio-luz">
            Luz · {cuando}
          </h2>
          {f ? (
            <>
              <Link href={`/luz/spot/${f.id}`} className="tarjeta-plan">
                {plan.habitual ? (
                  <Cifra habitual={Math.round(f.nota * 10)} variante="tarjeta" />
                ) : (
                  <Cifra nota={f.nota} variante="tarjeta" />
                )}
                <span className="tarjeta-plan-txt">
                  <b>{f.nombre}</b>
                  <small>
                    {plan.habitual
                      ? `Atardecer\u00a0· lo habitual en ${MESES[plan.mes]}`
                      : `${NOMBRE_CORTO[f.momento]}\u00a0· ${f.hora}`}
                    {f.ccaa || f.provincia ? `\u00a0· ${f.ccaa ?? f.provincia}` : ""}
                  </small>
                  {f.frase && <small className="por-que">{f.frase}</small>}
                </span>
                {f.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.foto} alt="" width={72} height={72} loading="eager" />
                )}
              </Link>
              <p className="inicio-zona">
                {!plan.enZona && (zona || cerca) && (
                  <>Sin previsión {cerca ? `a menos de ${KM_CERCA} km` : `en ${zona}`}: esto es de toda España · </>
                )}
                {plan.habitual ? (
                  <Link href={rutaHabitual(plan.mes, "atardecer")}>Ver lo habitual →</Link>
                ) : (
                  <Link href={rutaDia(plan.d, plan.filtro)}>Ver los 20 mejores →</Link>
                )}
              </p>
            </>
          ) : (
            <p className="nota-pie">
              Aún no hay previsión publicada. <Link href={rutaHabitual(plan.mes, "atardecer")}>Mira lo habitual →</Link>
            </p>
          )}
          {finde && plan.habitual && (
            <p className="nota-pie">El finde aún no entra en la previsión: esto es lo habitual de {MESES[plan.mes]}.</p>
          )}
        </section>

        <section className="inicio-fauna" aria-labelledby="inicio-fauna">
          <h2 className="rotulo" id="inicio-fauna">
            Fauna · {donde}
          </h2>
          {fauna.lugar ? (
            <Link href={`/fauna/lugar/${fauna.lugar.l.id}`} className="tarjeta-plan tarjeta-fauna">
              <Escala peldano={escalaCuartil(fauna.lugar.nivel)} />
              <span className="tarjeta-plan-txt">
                <b>{fauna.lugar.l.n}</b>
                <small>
                  {fauna.lugar.l.especies} especies este mes
                  {fauna.lugar.l.destacadas.length ? `\u00a0· ${fauna.lugar.l.destacadas.slice(0, 3).join(", ")}` : ""}
                </small>
              </span>
            </Link>
          ) : fauna.fenomeno ? (
            <Link href={rutaEvento(fauna.fenomeno)} className="tarjeta-plan tarjeta-fauna">
              <span className="tarjeta-plan-txt">
                <b>{fauna.fenomeno.nombre}</b>
                <small>
                  En temporada hasta el {fechaCorta(fauna.fenomeno.hasta)}
                  {fauna.fenomeno.ccaa ? `\u00a0· ${fauna.fenomeno.ccaa}` : ""}
                </small>
              </span>
            </Link>
          ) : (
            <p className="nota-pie">Nada destacado en fauna estos días.</p>
          )}
          <p className="inicio-zona">
            <Link href="/fauna">→ Dónde ir en fauna</Link>
          </p>
        </section>

        <nav className="ir-directo" aria-label="Ir directo">
          <h2 className="rotulo">Ir directo</h2>
          <div className="ir-directo-rejilla">
            <TarjetaSeccion href="/luz" icono={<IconoAmanecer size={22} />} titulo="Atardecer y amanecer" />
            <TarjetaSeccion
              href="/luz/via-lactea"
              icono={<IconoNocheSeccion size={22} />}
              titulo="La Vía Láctea desde un punto"
            />
            <TarjetaSeccion href="/luz/alinear" icono={<IconoCamara size={22} />} titulo="Sobre un objeto" />
            <TarjetaSeccion href="/fauna" icono={<IconoPajaro size={22} />} titulo="Fauna cerca" />
            <TarjetaSeccion href="/luz/calendario" icono={<IconoCalendario size={22} />} titulo="Calendario de luz" />
            <TarjetaSeccion href="/fauna/calendario" icono={<IconoCalendario size={22} />} titulo="Berrea, grullas…" />
          </div>
        </nav>

        {noche && (
          <p className="inicio-noche">
            <span className="rotulo">Esta noche</span> Luna al {noche.luna} % · {noche.texto}{" "}
            <Link href="/luz/via-lactea">→ Vía Láctea</Link>
          </p>
        )}

        {temporada.length > 0 && (
          <section className="inicio-temporada" aria-labelledby="inicio-temporada">
            <h2 className="rotulo" id="inicio-temporada">
              En temporada
            </h2>
            <ul>
              {temporada.map((e) => (
                <li key={e.id}>
                  <Link href={rutaEvento(e)}>{e.nombre}</Link> <small>hasta el {fechaCorta(e.hasta)}</small>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
