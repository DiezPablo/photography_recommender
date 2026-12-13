"use client";
// Navegación común (spec 031a, decisión 0036): Inicio · Luz · Noche · Fauna · Más en todas las páginas (barra inferior en
// el móvil, menú en escritorio) y una segunda capa de pestañas dentro de cada entrada. Solo usa `usePathname`, que Next
// resuelve al prerenderizar, así que sale en el HTML estático (sin JS); por eso la sección se distingue por la ruta,
// nunca por la consulta.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { IconoAmanecer, IconoInicio, IconoMas, IconoNocheSeccion, IconoPajaro } from "@/ui/Iconos";
import Migas, { type Miga } from "@/ui/Migas";
import { GRUPOS_MAS } from "@/ui/grupos-mas";
import Pestanas, { type Pestana } from "@/ui/Pestanas";

type Entrada = "inicio" | "luz" | "noche" | "fauna" | "mas";

const en = (r: string, ...prefijos: string[]) => prefijos.some((p) => r === p || r.startsWith(p + "/"));
const esAstro = (r: string) => /^\/luz\/dia\/\d+\/astro$/.test(r);

const MAS = [
  "/mas",
  "/luz/mas",
  "/luz/alertas",
  "/luz/metodo",
  "/fauna/mas",
  "/fauna/hides",
  "/fauna/rarezas",
  "/fauna/normas",
  "/fauna/aqui",
  "/fuentes",
  "/zona",
  "/plan",
];

/** En qué entrada del menú estás (la marca activa de la tabla de la spec 031). */
export function entradaDe(r: string): Entrada {
  if (en(r, ...MAS)) return "mas";
  if (en(r, "/luz/via-lactea", "/luz/noche", "/luz/alinear") || esAstro(r)) return "noche";
  if (en(r, "/luz")) return "luz";
  if (en(r, "/fauna")) return "fauna";
  return "inicio"; // /, /buscar, /plan, /sitios…
}

interface Item {
  entrada: Entrada;
  href: string;
  texto: string;
  Icono: (p: { size?: number }) => React.ReactElement;
}
const ITEMS: Item[] = [
  { entrada: "inicio", href: "/", texto: "Inicio", Icono: IconoInicio },
  { entrada: "luz", href: "/luz", texto: "Luz", Icono: IconoAmanecer },
  { entrada: "noche", href: "/luz/via-lactea", texto: "Noche", Icono: IconoNocheSeccion },
  { entrada: "fauna", href: "/fauna", texto: "Fauna", Icono: IconoPajaro },
  { entrada: "mas", href: "/mas", texto: "Más", Icono: IconoMas },
];

/** Pestañas de cada entrada: la segunda capa. `activa` decide cuál se marca según la ruta. */
const PESTANAS: Partial<Record<Entrada, { etiqueta: string; items: Pestana[]; activa: (r: string) => string }>> = {
  luz: {
    etiqueta: "Luz",
    items: [
      { href: "/luz", texto: "Hoy" },
      { href: "/luz/calendario", texto: "Calendario" },
      { href: "/luz/habitual", texto: "Lo habitual" },
    ],
    activa: (r) =>
      en(r, "/luz/calendario", "/luz/evento") ? "/luz/calendario" : en(r, "/luz/habitual") ? "/luz/habitual" : "/luz",
  },
  noche: {
    etiqueta: "Noche",
    items: [
      { href: "/luz/via-lactea", texto: "Vía Láctea" },
      { href: "/luz/noche", texto: "Esta noche" },
      { href: "/luz/alinear", texto: "Sobre un objeto" },
    ],
    activa: (r) =>
      en(r, "/luz/noche") || esAstro(r) ? "/luz/noche" : en(r, "/luz/alinear") ? "/luz/alinear" : "/luz/via-lactea",
  },
  fauna: {
    etiqueta: "Fauna",
    items: [
      { href: "/fauna", texto: "Dónde ir" },
      { href: "/fauna/carta", texto: "Por especie" },
      { href: "/fauna/calendario", texto: "Calendario" },
    ],
    activa: (r) =>
      en(r, "/fauna/carta", "/fauna/especie")
        ? "/fauna/carta"
        : en(r, "/fauna/calendario", "/fauna/evento")
          ? "/fauna/calendario"
          : "/fauna",
  },
};

/** Menú de escritorio: Luz, Noche y Fauna como enlaces y «Más» como <details> (funciona sin JS). */
export function MenuPrincipal() {
  const ruta = usePathname();
  const actual = entradaDe(ruta);
  const mas = useRef<HTMLDetailsElement>(null);
  // tras navegar, «Más» se cierra (si no, sigue abierto sobre la página nueva)
  useEffect(() => mas.current?.removeAttribute("open"), [ruta]);
  return (
    <nav className="menu" aria-label="Principal">
      {ITEMS.filter((i) => i.entrada !== "inicio" && i.entrada !== "mas").map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.entrada === actual ? "page" : undefined}>
          {i.texto}
        </Link>
      ))}
      <details ref={mas} className="menu-mas" data-activa={actual === "mas" || undefined}>
        <summary aria-current={actual === "mas" ? "page" : undefined}>Más</summary>
        <div className="menu-mas-lista">
          {GRUPOS_MAS.flatMap((g) => g.enlaces).map((e) => (
            <Link key={e.href} href={e.href}>
              {e.texto}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}

/** Barra inferior del móvil: los cinco accesos en todas las páginas, portada incluida. */
export function BarraInferior() {
  const ruta = usePathname();
  const actual = entradaDe(ruta);
  return (
    <nav className="barra-inferior" aria-label="Secciones">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.entrada === actual ? "page" : undefined}>
          <i.Icono size={22} />
          {i.texto}
        </Link>
      ))}
    </nav>
  );
}

// Migas de las páginas con ruta fija; las fichas con nombre (spot, lugar, especie, evento) ponen las suyas.
const NOMBRE_MAS: Record<string, string> = {
  "/luz/alertas": "Avisos en tu calendario",
  "/luz/metodo": "Cómo se puntúa",
  "/fauna/hides": "Hides",
  "/fauna/rarezas": "Rarezas de la semana",
  "/fauna/normas": "Normas",
  "/fauna/aqui": "Qué veo aquí un día",
  "/fuentes": "Fuentes y licencias",
  "/zona": "Tu zona",
  "/plan": "Plan de varios días",
};
const SOLO_RAIZ = [
  "/",
  "/mas",
  "/luz",
  "/luz/calendario",
  "/luz/habitual",
  "/luz/via-lactea",
  "/luz/noche",
  "/luz/alinear",
  "/fauna",
  "/fauna/carta",
  "/fauna/calendario",
];

/** Fichas con nombre: pintan sus migas en la página y no llevan pestañas. */
const FICHAS = ["/luz/spot", "/luz/evento", "/fauna/lugar", "/fauna/especie", "/fauna/evento"];

function migasDe(r: string): Miga[] | null {
  const ruta = r.length > 1 ? r.replace(/\/$/, "") : r;
  if (SOLO_RAIZ.includes(ruta) || en(ruta, "/luz/dia")) return null;
  if (NOMBRE_MAS[ruta]) return [{ texto: "Más", href: "/mas" }, { texto: NOMBRE_MAS[ruta] }];
  if (ruta === "/buscar") return [{ texto: "Inicio", href: "/" }, { texto: "Otra fecha" }];
  if (ruta === "/sitios") return [{ texto: "Inicio", href: "/" }, { texto: "Ir a un sitio" }];
  return null;
}

/** Pestañas de la entrada activa y migas de las páginas fijas, bajo la cabecera. */
export function SubNavegacion() {
  const ruta = usePathname();
  const migas = migasDe(ruta);
  // una sola navegación: las fichas llevan sus propias migas y no pestañas
  const p = FICHAS.some((f) => en(ruta, f)) ? undefined : PESTANAS[entradaDe(ruta)];
  if (!p && !migas) return null;
  return (
    <div className="subnav">
      {migas && <Migas items={migas} />}
      {p && <Pestanas items={p.items} activa={p.activa(ruta)} etiqueta={`Pestañas de ${p.etiqueta}`} />}
    </div>
  );
}
