import type { Page } from "@playwright/test";

// Spec 032a: medidor de diseño (auditoría 032). Parte del script de la auditoría: mide el DOM de la página y devuelve,
// por categoría, lo que incumple las reglas de `docs/diseno/sistema.md` y de la 032. Cada categoría es una prueba en
// `e2e/diseno.spec.ts`; lo que aún falla lleva `test.fixme` con el id del hallazgo.

export const CATEGORIAS = [
  "cerca",
  "partidas",
  "cortados",
  "frases",
  "separadores",
  "desliza",
  "solapes",
  "tactiles",
  "decimales",
  "migas",
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export type Medidas = Record<Categoria, string[]>;

/** Donde una palabra nunca se parte: nombres, escala, horas, títulos, pastillas y botones (T3). */
const NO_PARTIR =
  ".fila, .fila-lugar, .tarjeta-plan, .cifra-fila, .escala-palabra, h1, h2, h3, th, button, summary, .boton, .cuando a, nav.subpestanas a, nav.selector-habitual a, .pastilla, .plan-resumen *";

/** Controles que deben medir ≥ 44 × 44 (nota de táctiles de la spec). */
const CONTROLES =
  "header a, header button, header summary, footer a, nav a, nav button, summary, button, input:not([type=hidden]), select, textarea, .cuando a";

export async function medirDiseno(page: Page): Promise<Medidas> {
  return page.evaluate(
    ([noPartir, controles]) => {
      const out = {
        cerca: [], partidas: [], cortados: [], frases: [], separadores: [], desliza: [],
        solapes: [], tactiles: [], decimales: [], migas: [],
      } as Record<string, string[]>; // prettier-ignore
      const sel = (el: Element) => {
        const partes: string[] = [];
        let e: Element | null = el;
        for (let i = 0; e && e !== document.body && i < 3; i++) {
          const cl = [...e.classList].slice(0, 2).join(".");
          partes.unshift(e.tagName.toLowerCase() + (cl ? "." + cl : ""));
          e = e.parentElement;
        }
        return partes.join(" > ");
      };
      const txt = (el: Element) =>
        ((el as HTMLElement).innerText || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
      const visible = (el: Element) => {
        if (el.closest(".leaflet-container,.sr,.saltar:not(:focus)")) return false;
        if (!(el as HTMLElement).checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null)
          if (!d.open && !el.closest("summary")) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 1 && r.height >= 1;
      };
      const fijo = (el: Element) => {
        for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
          const p = getComputedStyle(a).position;
          if (p === "fixed" || p === "sticky") return true;
        }
        return false;
      };
      const todos = [...document.body.querySelectorAll("*")].filter(
        (e) =>
          !(e instanceof SVGElement && e.tagName !== "svg") && !["SCRIPT", "STYLE", "NOSCRIPT"].includes(e.tagName),
      );
      const vis = todos.filter(visible);

      // «Cerca de mí» una sola vez (T1)
      const cerca = vis.filter(
        (e) =>
          e.matches("a,button,summary") && /^⌖?\s*Cerca de mí$/i.test((e.getAttribute("aria-label") ?? txt(e)).trim()),
      );
      if (cerca.length > 1) out.cerca.push(`«Cerca de mí» ${cerca.length} veces: ${cerca.map(sel).join(" | ")}`);
      // y una sola palabra: «Cerca de ti» no debe verse en ningún sitio (glosario 032f; 032i)
      for (const e of vis)
        if (e.children.length === 0 && /Cerca de ti/i.test(txt(e))) out.cerca.push(`«Cerca de ti» en ${sel(e)}`);

      // texto cortado u oculto (line-clamp, elipsis, overflow oculto)
      for (const el of vis) {
        const cs = getComputedStyle(el);
        const clamp = cs.webkitLineClamp && cs.webkitLineClamp !== "none";
        if (clamp && el.scrollHeight > el.clientHeight + 1) out.cortados.push(`${sel(el)} line-clamp «${txt(el)}»`);
        else if (
          (["hidden", "clip"].includes(cs.overflowX) || cs.textOverflow === "ellipsis") &&
          el.scrollWidth > el.clientWidth + 1 &&
          el.clientWidth > 0 &&
          !(el instanceof HTMLImageElement)
        )
          out.cortados.push(`${sel(el)} desborda «${txt(el)}»`);
        // desplazable sin pista (T4)
        if (["auto", "scroll"].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
          const mascara = cs.maskImage !== "none" || cs.webkitMaskImage !== "none";
          if (!el.classList.contains("desliza") || !mascara) out.desliza.push(`${sel(el)} sin .desliza «${txt(el)}»`);
          else {
            const a = el.querySelector<HTMLElement>("[aria-current], .activo");
            const c = el.getBoundingClientRect();
            const r = a?.getBoundingClientRect();
            if (r && (r.left < c.left - 1 || r.right > c.right + 1))
              out.desliza.push(`${sel(el)} activo fuera «${txt(a!)}»`);
          }
        }
      }

      // palabras partidas (T3) y separadores huérfanos (T8)
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = tw.nextNode())) {
        const p = n.parentElement;
        const t = n.textContent ?? "";
        if (!p || !t.trim() || !visible(p)) continue;
        const r = document.createRange();
        if (p.closest(noPartir)) {
          for (const m of t.matchAll(/\S{4,}/g)) {
            r.setStart(n, m.index!);
            r.setEnd(n, m.index! + m[0].length);
            const rs = [...r.getClientRects()].filter((x) => x.width > 0);
            if (rs.length > 1 && Math.abs(rs[0].top - rs[rs.length - 1].top) > 4)
              out.partidas.push(`«${m[0]}» en ${sel(p)}`);
          }
        }
        // líneas del nodo: el texto de cada una
        const lineas: { y: number; s: string }[] = [];
        for (let i = 0; i < t.length; i++) {
          r.setStart(n, i);
          r.setEnd(n, i + 1);
          const c = r.getClientRects()[0];
          if (!c || c.width === 0) continue;
          const y = Math.round(c.top);
          const l = lineas.find((q) => Math.abs(q.y - y) < 4) ?? (lineas.push({ y, s: "" }), lineas[lineas.length - 1]);
          l.s += t[i];
        }
        if (lineas.length > 1)
          lineas.forEach((l, i) => {
            const s = l.s.trim();
            // solo a principio de línea: pegado a lo anterior (espacio duro), al final de línea es correcto (T8)
            if (i > 0 && /^[·•|]/.test(s)) out.separadores.push(`«${s.slice(0, 40)}» en ${sel(p)}`);
          });
        // punto decimal en cifras (T10): fuera de URL, versiones de licencia y fechas
        const limpio = t.replace(/https?:\/\/\S+|CC BY(-SA)? \d\.\d|\d{4}-\d\d-\d\d|v?\d+\.\d+\.\d+/g, "");
        if (!p.closest("script,style,code,pre,[data-coordenadas]") && /(?<![\d.])\d+\.\d{1,2}(?![\d.])/.test(limpio))
          out.decimales.push(`«${limpio.trim().slice(0, 40)}» en ${sel(p)}`);
      }

      // cifras, «%» y paréntesis en las frases de fila (T9)
      for (const el of vis.filter((e) => e.matches(".por-que")))
        if (/\d|%|\(/.test(el.textContent ?? "")) out.frases.push(`${sel(el)} «${txt(el)}»`);

      // solapes de texto e interactivos que no son uno ancestro del otro (sin elementos fijos)
      type Caja = { el: Element; r: DOMRect; tipo: string };
      const cajas: Caja[] = [];
      for (const el of vis) {
        if (fijo(el)) continue;
        const interactivo = el.matches("a[href],button,input:not([type=hidden]),select,textarea,summary");
        for (const nodo of el.childNodes) {
          if (nodo.nodeType !== 3 || !nodo.textContent?.trim()) continue;
          const rg = document.createRange();
          rg.selectNodeContents(nodo);
          for (const cr of rg.getClientRects())
            if (cr.width > 2 && cr.height > 2) cajas.push({ el, r: cr, tipo: "texto" });
        }
        // un enlace en línea que se parte en varias líneas se mide por fragmentos, no por su caja envolvente
        if (interactivo) for (const cr of el.getClientRects()) cajas.push({ el, r: cr, tipo: "interactivo" });
      }
      const vistos = new Set<string>();
      for (let i = 0; i < cajas.length; i++)
        for (let j = i + 1; j < cajas.length; j++) {
          const a = cajas[i];
          const b = cajas[j];
          if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
          if (a.tipo === "interactivo" && b.tipo === "interactivo") continue;
          const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
          const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
          if (w <= 2 || h <= 2) continue;
          if ((w * h) / Math.min(a.r.width * a.r.height, b.r.width * b.r.height) < 0.1) continue;
          const k = sel(a.el) + "|" + sel(b.el);
          if (vistos.has(k)) continue;
          vistos.add(k);
          out.solapes.push(`«${txt(a.el)}» (${sel(a.el)}) pisa «${txt(b.el)}» (${sel(b.el)}) ${Math.round(w * h)} px²`);
        }

      // controles de menos de 44 px
      for (const el of vis.filter((e) => e.matches(controles))) {
        const r = el.getBoundingClientRect();
        if (r.width < 43.5 || r.height < 43.5)
          out.tactiles.push(
            `${sel(el)} «${txt(el) || el.getAttribute("aria-label") || ""}» ${Math.round(r.width)} × ${Math.round(r.height)}`,
          );
      }

      // pestañas y migas a la vez (T5)
      if (vis.some((e) => e.matches("nav.migas")) && vis.some((e) => e.matches("nav.subpestanas")))
        out.migas.push("migas y nav.subpestanas a la vez");

      for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].slice(0, 12);
      return out;
    },
    [NO_PARTIR, CONTROLES] as [string, string],
  ) as Promise<Medidas>;
}
