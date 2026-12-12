import type { Page } from "@playwright/test";
import { EXCEPCIONES } from "./medidor-excepciones";

// Spec 031d2: el medidor de «Cómo se midió» (docs/diseno/031/antes/mediciones.md) puesto en código.
// Falla ante: scroll horizontal de la página, texto cortado, interlineado < 1,25, hermanos con texto que se cruzan
// (por cajas de línea), texto de menos de 13 px, columnas de más de 80 caracteres y tarjetas hermanas a menos de 8 px.
// Descarta .sr y descendientes, lo no visible, el mapa Leaflet y los <details> cerrados.

export interface Hallazgo {
  tipo: string;
  selector: string;
  valor: string;
}

export const PAGINAS: [string, string][] = [
  ["portada", "/"],
  ["luz", "/luz"],
  ["luz-dia", "/luz/dia/1/atardecer"],
  ["luz-dia-astro", "/luz/dia/1/astro"],
  ["luz-noche", "/luz/noche"],
  ["luz-calendario", "/luz/calendario"],
  ["luz-cal-mes", "/luz/calendario/diciembre"],
  ["luz-habitual", "/luz/habitual"],
  ["luz-hab-mes", "/luz/habitual/diciembre/atardecer"],
  ["luz-evento", "/luz/evento/boira-ebro"],
  ["mas", "/mas"],
  ["luz-alertas", "/luz/alertas"],
  ["luz-metodo", "/luz/metodo"],
  ["luz-spot", "/luz/spot/cala-d-hort-03b9"],
  ["via-lactea", "/luz/via-lactea"],
  ["via-punto", "/luz/via-lactea?punto=40.4168,-3.7038"],
  ["via-fuencaliente", "/luz/via-lactea?punto=28.4906,-17.8442"],
  ["via-noche", "/luz/via-lactea?punto=40.4168,-3.7038&noche=2027-03-10"],
  ["via-luna-llena", "/luz/via-lactea?punto=40.4168,-3.7038&noche=2026-12-27"],
  ["luz-alinear", "/luz/alinear"],
  ["plan", "/plan"],
  ["buscar", "/buscar"],
  ["fuentes", "/fuentes"],
  ["fauna", "/fauna"],
  ["fauna-carta", "/fauna/carta"],
  ["fauna-cal", "/fauna/calendario"],
  ["fauna-hides", "/fauna/hides"],
  ["fauna-rarezas", "/fauna/rarezas"],
  ["fauna-normas", "/fauna/normas"],
  ["fauna-aqui", "/fauna/aqui"],
  ["fauna-lugar", "/fauna/lugar/zona-donana"],
  ["fauna-evento", "/fauna/evento/donana-invernada"],
  ["fauna-especie", "/fauna/especie/2480773"],
];

export async function medirPagina(page: Page): Promise<Hallazgo[]> {
  const crudos = await page.evaluate(() => {
    const out: { tipo: string; selector: string; valor: string }[] = [];
    const sel = (el: Element) => {
      const p = el.parentElement;
      const c = (e: Element) =>
        e.tagName.toLowerCase() +
        [...e.classList]
          .slice(0, 2)
          .map((x) => "." + x)
          .join("");
      return (p ? c(p) + " > " : "") + c(el) + (el.id ? "#" + el.id : "");
    };
    const visible = (el: Element) => {
      if (el.closest(".sr, .leaflet-container")) return false;
      if (!(el as HTMLElement).checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
      for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null) {
        if (!d.open && !el.closest("summary")) return false;
      }
      return true;
    };
    const propio = (el: Element) =>
      [...el.childNodes].filter((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0) as Text[];
    const textoPropio = (el: Element) => propio(el).length > 0;
    const rectsTexto = (el: Element) => {
      const r: DOMRect[] = [];
      for (const n of propio(el)) {
        const rg = document.createRange();
        rg.selectNodeContents(n);
        for (const q of rg.getClientRects()) if (q.width > 0 && q.height > 0) r.push(q);
      }
      return r;
    };
    const fs = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
    const lhPx = (el: Element) => {
      const s = getComputedStyle(el);
      const l = parseFloat(s.lineHeight);
      return Number.isNaN(l) ? 1.2 * parseFloat(s.fontSize) : l;
    };

    const raiz = document.documentElement;
    if (raiz.scrollWidth > innerWidth + 1)
      out.push({ tipo: "scroll horizontal", selector: "html", valor: `${raiz.scrollWidth} > ${innerWidth}` });

    const todos = [...document.body.querySelectorAll("*")].filter(
      (e) => !["SCRIPT", "STYLE", "svg", "path"].includes(e.tagName),
    );
    const conTexto = todos.filter((e) => textoPropio(e) && visible(e));

    for (const el of conTexto) {
      const h = el as HTMLElement;
      const s = getComputedStyle(h);
      const f = fs(h);
      // texto recortado a propósito para lectores de pantalla (1 px): no se pinta
      const caja = h.getBoundingClientRect();
      if (caja.width <= 2 || caja.height <= 2) continue;
      // texto cortado
      if (
        s.display !== "inline" &&
        h.clientWidth > 0 &&
        h.scrollWidth > h.clientWidth + 1 &&
        !/auto|scroll/.test(s.overflowX)
      )
        out.push({
          tipo: s.overflowX === "visible" ? "desborda" : "texto cortado",
          selector: sel(h),
          valor: `scrollWidth ${h.scrollWidth} > clientWidth ${h.clientWidth}`,
        });
      // texto pequeño
      if (f < 13 - 0.01) out.push({ tipo: "texto < 13 px", selector: sel(h), valor: `${f.toFixed(2)} px` });
      // interlineado con 2 o más líneas
      const rs = rectsTexto(h);
      const lineas = new Set(rs.map((r) => Math.round(r.top / 3))).size;
      if (lineas >= 2 || (s.display !== "inline" && h.getBoundingClientRect().height >= 1.5 * lhPx(h))) {
        const ratio = lhPx(h) / f;
        // los títulos (h1-h3) piden 1,15 como mínimo; el resto, 1,25 (spec 031d2: h1 1,15 · h2 1,25 · h3 1,3)
        const minimo = h.tagName === "H1" ? 1.15 : 1.25;
        if (ratio < minimo - 0.005 && lineas >= 2)
          out.push({ tipo: "interlineado < 1,25", selector: sel(h), valor: `${ratio.toFixed(2)} (${lineas} líneas)` });
      }
      // columna > 80 caracteres
      const t = (h.textContent ?? "").trim();
      if (h.tagName === "P" && t.length >= 80) {
        const lin = Math.max(1, Math.round(h.getBoundingClientRect().height / lhPx(h)));
        const cpl = t.length / lin;
        if (cpl > 80)
          out.push({
            tipo: "columna > 80 car.",
            selector: sel(h),
            valor: `~${Math.round(cpl)} car/línea; ancho ${Math.round(h.getBoundingClientRect().width)} px`,
          });
      }
    }

    // hermanos con texto cruzados (cajas de línea)
    const padres = new Set(conTexto.map((e) => e.parentElement).filter((p): p is HTMLElement => !!p));
    for (const p of padres) {
      const hijos = [...p.children].filter((c) => {
        const s = getComputedStyle(c);
        return textoPropio(c) && s.position !== "absolute" && s.position !== "fixed" && visible(c);
      });
      for (let i = 0; i < hijos.length; i++)
        for (let j = i + 1; j < hijos.length; j++) {
          const A = rectsTexto(hijos[i]);
          const B = rectsTexto(hijos[j]);
          let peor: [number, number] | null = null;
          for (const a of A)
            for (const b of B) {
              const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (w > 2 && h > 2 && (!peor || w * h > peor[0] * peor[1])) peor = [w, h];
            }
          if (peor)
            out.push({
              tipo: "hermanos solapados",
              selector: `${sel(hijos[i])} con ${sel(hijos[j])}`,
              valor: `solape ${Math.round(peor[0])}x${Math.round(peor[1])} px`,
            });
        }
    }

    // tarjetas hermanas pegadas
    // (celdas de tabla, tramos de las barras anuales y días de las rejillas de calendario son datos en rejilla, no tarjetas)
    for (const p of new Set(todos.map((e) => e.parentElement).filter((q): q is HTMLElement => !!q))) {
      if (p.closest(".barra-anual, .noches-rejilla, .alm-rejilla, table")) continue;
      const tarjetas = [...p.children].filter((c) => {
        const s = getComputedStyle(c);
        const caja =
          (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none") ||
          s.boxShadow !== "none" ||
          (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent");
        return (
          caja &&
          c.className &&
          s.position !== "absolute" &&
          s.position !== "fixed" &&
          visible(c) &&
          c.getBoundingClientRect().height > 20
        );
      });
      for (let i = 0; i < tarjetas.length; i++)
        for (let j = i + 1; j < tarjetas.length; j++) {
          if (tarjetas[i].className !== tarjetas[j].className) continue;
          const a = tarjetas[i].getBoundingClientRect();
          const b = tarjetas[j].getBoundingClientRect();
          const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          const hueco = Math.max(-x, -y); // negativo = se solapan en ese eje
          const gapY = x > 0 ? Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom) : Infinity;
          const gapX = y > 0 ? Math.max(a.left, b.left) - Math.min(a.right, b.right) : Infinity;
          const g = Math.min(gapY, gapX);
          if (hueco !== Infinity && g >= -1 && g < 8)
            out.push({
              tipo: "hueco < 8 px",
              selector: `${sel(tarjetas[i])}`,
              valor: `${g.toFixed(1)} px con su hermana`,
            });
        }
    }
    return out;
  });
  // agrupa por tipo y selector y aplica excepciones
  const grupos = new Map<string, Hallazgo & { n: number }>();
  for (const h of crudos) {
    if (EXCEPCIONES.some((e) => e.tipo === h.tipo && h.selector.includes(e.selector))) continue;
    const k = `${h.tipo}|${h.selector}`;
    const g = grupos.get(k);
    if (g) g.n++;
    else grupos.set(k, { ...h, n: 1 });
  }
  return [...grupos.values()].map((g) => ({ ...g, valor: `${g.valor} (n=${g.n})` }));
}
