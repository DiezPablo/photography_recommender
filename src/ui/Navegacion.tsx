"use client";
// Navegación (spec 030c, G1): solo usa `usePathname`, que Next resuelve al prerenderizar, así que el conmutador, el
// menú y la barra inferior salen en el HTML estático (sin JS). Con `useSearchParams` dentro de un Suspense, Next los
// aplazaba al navegador. Por eso las secciones se distinguen por la ruta, nunca por la consulta.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoAmanecer, IconoCalendario, IconoCarta, IconoMarcador, IconoMas, IconoNocheSeccion } from "@/ui/Iconos";

interface Seccion {
  href: string;
  texto: string;
  Icono: (p: { size?: number }) => React.ReactElement;
  activa: (ruta: string) => boolean;
}
interface Extra {
  href: string;
  texto: string;
}
type Modo = "inicio" | "luz" | "fauna";
const modoDe = (r: string): Modo => (r.startsWith("/luz") ? "luz" : r.startsWith("/fauna") ? "fauna" : "inicio");
const en = (r: string, ...prefijos: string[]) => prefijos.some((p) => r === p || r.startsWith(p + "/"));
const esNoche = (r: string) =>
  en(r, "/luz/noche", "/luz/via-lactea", "/luz/alinear") || /^\/luz\/dia\/\d+\/astro$/.test(r);
const MAS_LUZ = ["/luz/mas", "/luz/alertas", "/luz/metodo"];
const MAS_FAUNA = ["/fauna/mas", "/fauna/hides", "/fauna/rarezas", "/fauna/normas"];

// «Más» es la cuarta sección de cada modo: la página /<modo>/mas y, en escritorio, un <details> con la lista.
const LUZ: Seccion[] = [
  {
    href: "/luz",
    texto: "Hoy",
    Icono: IconoAmanecer,
    activa: (r) => !esNoche(r) && !en(r, "/luz/calendario", "/luz/evento", "/luz/habitual", ...MAS_LUZ),
  },
  { href: "/luz/noche", texto: "Noche", Icono: IconoNocheSeccion, activa: esNoche },
  {
    href: "/luz/calendario",
    texto: "Calendario",
    Icono: IconoCalendario,
    activa: (r) => en(r, "/luz/calendario", "/luz/evento", "/luz/habitual"),
  },
  { href: "/luz/mas", texto: "Más", Icono: IconoMas, activa: (r) => en(r, ...MAS_LUZ) },
];
const EXTRA_LUZ: Extra[] = [
  { href: "/luz/alertas", texto: "Avisos en tu calendario" },
  { href: "/luz/habitual", texto: "Lo habitual de cada mes" },
  { href: "/plan", texto: "Plan de varios días" },
  { href: "/luz/metodo", texto: "Cómo se puntúa" },
  { href: "/fuentes", texto: "Fuentes y licencias" },
];

// Transición hasta 030j: «Dónde ir» lleva a «Este finde» y «Mapa» a la carta; ambos viven en /fauna (con
// ?modo=), así que desde la ruta solo se marca «Mapa» en /fauna y «Dónde ir» en la ficha de un lugar.
const FAUNA: Seccion[] = [
  { href: "/fauna?modo=finde", texto: "Dónde ir", Icono: IconoMarcador, activa: (r) => en(r, "/fauna/lugar") },
  { href: "/fauna", texto: "Mapa", Icono: IconoCarta, activa: (r) => r === "/fauna" || en(r, "/fauna/especie") },
  {
    href: "/fauna/calendario",
    texto: "Calendario",
    Icono: IconoCalendario,
    activa: (r) => en(r, "/fauna/calendario", "/fauna/evento"),
  },
  { href: "/fauna/mas", texto: "Más", Icono: IconoMas, activa: (r) => en(r, ...MAS_FAUNA) },
];
const EXTRA_FAUNA: Extra[] = [
  { href: "/fauna/hides", texto: "Hides" },
  { href: "/fauna/rarezas", texto: "Rarezas de la semana" },
  { href: "/fauna/normas", texto: "Normas" },
  { href: "/fauna?modo=aqui", texto: "Qué veo aquí un día" },
  { href: "/fuentes", texto: "Fuentes y licencias" },
];

const SECCIONES: Record<Modo, Seccion[]> = { inicio: [], luz: LUZ, fauna: FAUNA };
const EXTRAS: Record<Modo, Extra[]> = { inicio: [], luz: EXTRA_LUZ, fauna: EXTRA_FAUNA };

/** Conmutador de modos, junto a la marca (también en el móvil). */
export function Mundos() {
  const modo = modoDe(usePathname());
  return (
    <nav className="mundos" aria-label="Modo">
      <Link href="/luz" aria-current={modo === "luz" ? "page" : undefined}>
        Luz
      </Link>
      <Link href="/fauna" aria-current={modo === "fauna" ? "page" : undefined}>
        Fauna
      </Link>
    </nav>
  );
}

/** Menú de escritorio: tres secciones como enlaces y «Más» como <details> (funciona sin JS). */
export function MenuPrincipal() {
  const ruta = usePathname();
  const modo = modoDe(ruta);
  const secciones = SECCIONES[modo];
  if (!secciones.length) return null;
  const mas = secciones[secciones.length - 1];
  return (
    <nav className="menu" aria-label="Principal">
      {secciones.slice(0, -1).map((s) => (
        <Link key={s.href} href={s.href} aria-current={s.activa(ruta) ? "page" : undefined}>
          {s.texto}
        </Link>
      ))}
      <details className="menu-mas" data-activa={mas.activa(ruta) || undefined}>
        <summary>Más</summary>
        <div className="menu-mas-lista">
          {EXTRAS[modo].map((e) => (
            <Link key={e.href} href={e.href}>
              {e.texto}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}

export function BarraInferior() {
  const ruta = usePathname();
  const items = SECCIONES[modoDe(ruta)];
  if (!items.length) return null;
  return (
    <nav className="barra-inferior" aria-label="Secciones">
      {items.map((s) => (
        <Link key={s.href} href={s.href} aria-current={s.activa(ruta) ? "page" : undefined}>
          <s.Icono size={22} />
          {s.texto}
        </Link>
      ))}
    </nav>
  );
}
