import { expect, type Page, test } from "@playwright/test";
import { medirPagina, PAGINAS } from "./util/medidor";

// Spec 031d1: la fila del ranking sin texto apelotonado. Para cada fila visible de las listas que reutilizan la cifra:
// la cifra no corta el nombre, nada se sale de la fila, el motivo ocupa 2 líneas como mucho y los números llevan la
// misma letra que el nombre con cifras tabulares. 031d2 añade abajo el medidor general (e2e/util/medidor.ts).

const LISTAS = [
  "/luz/dia/0/atardecer",
  "/luz/habitual/octubre/atardecer",
  "/buscar?q=cala",
  "/plan",
  "/luz/noche",
  "/fauna",
];

interface Medida {
  fallos: string[];
  filas: number;
  motivos: string[];
}

async function medir(page: Page): Promise<Medida> {
  return page.evaluate(() => {
    const fallos: string[] = [];
    const motivos: string[] = [];
    // la fila es el elemento más cercano a la cifra: .fila (enlace), .fila-lugar o su <li>
    const unicas = [
      ...new Set(
        [...document.querySelectorAll<HTMLElement>(".cifra-fila")]
          .map((c) => c.closest<HTMLElement>(".fila, .fila-lugar, li"))
          .filter((f): f is HTMLElement => f !== null),
      ),
    ];
    for (const fila of unicas) {
      const r = fila.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const nombre = fila.querySelector<HTMLElement>("h3, a, b");
      const cifra = fila.querySelector<HTMLElement>(".cifra-fila");
      const palabra = fila.querySelector<HTMLElement>(".escala-palabra");
      const etiqueta = (nombre?.textContent ?? "?").trim().slice(0, 30);
      if (nombre && cifra) {
        for (const c of [cifra, palabra]) {
          if (!c) continue;
          const a = c.getBoundingClientRect();
          const n = nombre.getBoundingClientRect();
          const horizontal = a.right > n.left + 1 && a.left < n.right - 1;
          const vertical = a.bottom > n.top + 1 && a.top < n.bottom - 1;
          if (horizontal && vertical) fallos.push(`${etiqueta}: ${c.className} corta el nombre`);
        }
      }
      for (const el of fila.querySelectorAll<HTMLElement>("h3, .meta > span, .por-que, .escala-palabra, small")) {
        if (el.getBoundingClientRect().right > r.right + 1)
          fallos.push(`${etiqueta}: ${el.className || el.tagName} sale`);
      }
      if (fila.scrollWidth > fila.clientWidth + 1) fallos.push(`${etiqueta}: scrollWidth`);
      for (const q of fila.querySelectorAll<HTMLElement>(".por-que")) {
        const lh = parseFloat(getComputedStyle(q).lineHeight);
        if (q.getBoundingClientRect().height > 2 * lh + 1) fallos.push(`${etiqueta}: por-que de más de 2 líneas`);
        motivos.push(q.textContent ?? "");
      }
      const h = fila.querySelector<HTMLElement>("h3");
      for (const m of fila.querySelectorAll<HTMLElement>(".meta > span")) {
        const e = getComputedStyle(m);
        if (h && e.fontFamily !== getComputedStyle(h).fontFamily) fallos.push(`${etiqueta}: .meta con otra familia`);
        if (!e.fontVariantNumeric.includes("tabular-nums")) fallos.push(`${etiqueta}: .meta sin tabular-nums`);
      }
    }
    return { fallos, filas: unicas.length, motivos };
  });
}

async function comprobar(page: Page) {
  let total = 0;
  for (const ruta of LISTAS) {
    await page.goto(ruta);
    const m = await medir(page);
    expect(m.fallos, `${ruta}: ${m.fallos.join(" | ")}`).toEqual([]);
    total += m.filas;
    if (ruta.startsWith("/luz/dia/")) {
      // ninguna fila del ranking pinta cifras ni «%» en su motivo
      for (const t of m.motivos) expect(t, ruta).not.toMatch(/\d|%/);
    }
  }
  expect(total, "alguna lista tiene filas").toBeGreaterThan(0);
}

for (const tema of ["light", "dark"] as const) {
  test.describe(`fila del ranking, tema ${tema}`, () => {
    test.use({ colorScheme: tema });
    test("sin solapes", async ({ page }) => comprobar(page));
  });
}

// 031d2: el medidor general en cada página clave. El ancho lo pone el proyecto (movil, escritorio 1366, 1440, 1920).
test.describe("medidor de escritorio", () => {
  test.use({ colorScheme: "light" });
  for (const [nombre, ruta] of PAGINAS) {
    test(`${nombre} sin texto apelotonado`, async ({ page }) => {
      await page.goto(ruta);
      const hallazgos = await medirPagina(page);
      expect(
        hallazgos.map((h) => `${h.tipo} · ${h.selector} · ${h.valor}`),
        `${nombre} (${ruta}) a ${page.viewportSize()?.width} px`,
      ).toEqual([]);
    });
  }
});
