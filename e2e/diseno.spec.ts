import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { denegarUbicacion } from "./ayudas";
import { CATEGORIAS, medirDiseno } from "./util/diseno";

// Spec 032a: la medición de diseño de la auditoría 032 como E2E. Mide, en cada ruta y en claro y oscuro, lo que la
// spec prohíbe: «Cerca de mí» repetido, palabras partidas con guion, texto cortado, frases de fila con cifras,
// separadores huérfanos, desplazables sin pista, solapes, controles pequeños, punto decimal y pestañas con migas.
// Corre en iPhone 14 (Chromium emulado), Pixel 7, 1366 y 1920 (proyectos `diseno-*` de playwright.config.ts).
//
// Lo que hoy falla va en PENDIENTES con el id del hallazgo de la spec: la comprobación se marca como `fixme` (queda
// anotada en el informe y no falla). Cada PR siguiente (032b-032h) borra las líneas que arregla; al cerrar la 032
// no debe quedar ninguna.

const RUTAS = [
  ["portada", "/"],
  ["luz", "/luz"],
  ["luz-spot", "/luz/spot/cala-d-hort-03b9"],
  ["fauna", "/fauna"],
  ["fauna-lugar", "/fauna/lugar/zona-donana"],
  ["plan", "/plan"],
  ["via-lactea", "/luz/via-lactea"],
  ["metodo", "/luz/metodo"],
] as const;

/** Comprobaciones aún en rojo: `categoria:ruta` → id del hallazgo de la spec 032. */
const PENDIENTES: Record<string, string> = {};

for (const [nombre, ruta] of RUTAS) {
  test(`${nombre}: sin solapes, cortes ni repeticiones`, async ({ page }) => {
    await page.goto(ruta);
    for (const tema of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: tema });
      const medidas = await medirDiseno(page);
      for (const cat of CATEGORIAS) {
        const id = PENDIENTES[`${cat}:${ruta}`];
        if (id) {
          test.info().annotations.push({ type: "fixme", description: `${id} · ${cat} · ${ruta}` });
          continue;
        }
        expect.soft(medidas[cat], `${cat} · ${ruta} · ${tema} · ${page.viewportSize()?.width} px`).toEqual([]);
      }
    }
  });
}

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("portada: «Cerca de mí» una sola vez", async ({ page }) => {
    await page.goto("/");
    const medidas = await medirDiseno(page);
    expect(medidas.cerca).toEqual([]);
  });
});

test("ubicación denegada: el panel cabe en la ventana y es corto", async ({ page }) => {
  await denegarUbicacion(page);
  await page.goto("/");
  await page.locator(".cabecera .cerca-boton").click();
  const panel = page.locator(".cerca-panel");
  await expect(panel).toBeVisible();
  const caja = (await panel.boundingBox())!;
  const ancho = page.viewportSize()!.width;
  const fallos: string[] = [];
  if (caja.x < 0 || caja.x + caja.width > ancho + 0.5)
    fallos.push(`fuera de la ventana: x ${Math.round(caja.x)}, ancho ${Math.round(caja.width)}`);
  if (caja.height > 200) fallos.push(`alto ${Math.round(caja.height)} px`);
  const selects = await panel.locator("select").count();
  const botones = await panel.locator("button[type=submit]").count();
  if (selects !== 1 || botones !== 1) fallos.push(`${selects} selectores y ${botones} botones`);
  const texto = await panel.innerText();
  if (/iPhone/.test(texto)) fallos.push("habla de iPhone sin ser iOS");
  if (/comunidad/i.test(texto)) fallos.push("ofrece elegir comunidad");
  expect(fallos).toEqual([]);
});

test("táctil: cabecera, pie y barra inferior miden al menos 44 px", async ({ page }) => {
  for (const ruta of ["/", "/luz", "/fauna", "/plan"]) {
    await page.goto(ruta);
    const pequenos = await page.evaluate(() =>
      [...document.querySelectorAll("header a, header button, header summary, footer a, nav.barra-inferior a, nav a")]
        .filter((e) => (e as HTMLElement).offsetParent !== null)
        .map((e) => ({ r: e.getBoundingClientRect(), t: (e.textContent ?? "").trim().slice(0, 20) }))
        .filter(({ r }) => r.width < 43.5 || r.height < 43.5)
        .map(({ r, t }) => `«${t}» ${Math.round(r.width)} × ${Math.round(r.height)}`),
    );
    expect(pequenos, ruta).toEqual([]);
  }
});

test("una sola navegación: con migas no hay pestañas", async ({ page }) => {
  for (const ruta of ["/luz/spot/cala-d-hort-03b9", "/fauna/lugar/zona-donana", "/plan", "/fuentes", "/zona"]) {
    await page.goto(ruta);
    const migas = await page.locator(".migas").count();
    const pestanas = await page.locator("nav.subpestanas").count();
    expect(migas > 0 && pestanas > 0, `${ruta}: migas ${migas}, pestañas ${pestanas}`).toBe(false);
  }
});

test("/plan cuelga de Más (migas y barra)", async ({ page }) => {
  await page.goto("/plan");
  await expect(page.locator(".migas")).toContainText("Más");
  await expect(page.locator(".barra-inferior [aria-current=page]")).toHaveText("Más");
});

test("glosario: las variantes descartadas no están en los textos visibles de src", ({}, info) => {
  test.skip(info.project.name !== "diseno-iphone", "es una comprobación de ficheros: basta con una vez");
  const descartadas = [
    "Ver lo cercano",
    'Fauna cerca"',
    "Elige tu zona",
    "Cambiar mi zona",
    "Elegir provincia",
    "Ir a su capital",
    "Ver mi comunidad",
    "Cómo se calcula",
    "Calendario del cielo",
    "Recíbelo en tu calendario",
    "Noche y Vía Láctea",
    "La Vía Láctea desde un punto",
    "Qué veo en un lugar y un día",
    "Qué veo aquí un día concreto",
    "llegar en coche ↗",
    "Ruta en OpenStreetMap ↗",
  ];
  const hallados: string[] = [];
  const recorrer = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const ruta = join(dir, e.name);
      if (e.isDirectory()) recorrer(ruta);
      else if (/\.tsx?$/.test(e.name)) {
        const txt = readFileSync(ruta, "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
        for (const d of descartadas) if (txt.includes(d)) hallados.push(`${ruta}: ${d}`);
      }
    }
  };
  recorrer(join(__dirname, "..", "src"));
  expect(hallados).toEqual([]);
});

// Spec 032j: la barra de fauna dice qué mide, y los nombres empiezan por mayúscula.
test("portada y Fauna: la escala de fauna dice «especies» y los nombres, mayúscula inicial", async ({ page }) => {
  for (const ruta of ["/", "/fauna"]) {
    await page.goto(ruta);
    const palabras = await page.locator(".tarjeta-fauna .escala-palabra, .fila-lugar .escala-palabra").allInnerTexts();
    for (const p of palabras) expect(p.trim(), ruta).toMatch(/ especies$/);
    // la palabra de la escala no pasa a la columna del nombre ni de la tarjeta
    const pisadas = await page.evaluate(() =>
      [...document.querySelectorAll(".fila-lugar, .tarjeta-fauna")].flatMap((f) => {
        const pal = f.querySelector(".escala-palabra")?.getBoundingClientRect();
        const sig = f.querySelector(".fila-lugar-enlace, .tarjeta-plan-txt")?.getBoundingClientRect();
        const caja = f.getBoundingClientRect();
        return pal && sig && (pal.right > sig.left + 0.5 || pal.right > caja.right + 0.5)
          ? [f.textContent!.slice(0, 40)]
          : [];
      }),
    );
    expect(pisadas, ruta).toEqual([]);
    const nombres = await page.locator(".tarjeta-plan b, .fila-lugar-enlace b").allInnerTexts();
    for (const n of nombres)
      expect(n.trim().charAt(0), `${ruta}: «${n}»`).toBe(n.trim().charAt(0).toLocaleUpperCase("es-ES"));
  }
});

// Spec 032i: el panel de ubicación bloqueada va en el flujo, no tapa nada, nace cerrado y se cierra de tres formas.
/** React ya ha enganchado el botón de la cabecera (antes, pulsarlo navega a /zona). */
const hidratada = (page: import("@playwright/test").Page) =>
  page.waitForSelector("html[data-js]", { state: "attached" });

async function abrirPanel(page: import("@playwright/test").Page, ruta = "/", scroll = 0) {
  await denegarUbicacion(page);
  await page.goto(ruta);
  await hidratada(page);
  if (scroll) await page.evaluate((y) => window.scrollTo(0, y), scroll);
  await page.locator(".cabecera .cerca-boton").click();
  const panel = page.locator(".cerca-panel");
  await expect(panel).toBeVisible();
  return panel;
}

for (const tema of ["light", "dark"] as const) {
  test.describe(`panel de ubicación · ${tema}`, () => {
    test.use({ colorScheme: tema });

    test("no tapa ningún título ni se sale de los márgenes del contenido", async ({ page }) => {
      const panel = await abrirPanel(page);
      const caja = (await panel.boundingBox())!;
      const ancho = page.viewportSize()!.width;
      expect(caja.x, "margen izquierdo").toBeGreaterThanOrEqual(12);
      expect(caja.x + caja.width, "margen derecho").toBeLessThanOrEqual(ancho - 12 + 0.5);
      // el panel no va superpuesto: es estático (en el flujo) y todo el contenido empieza por debajo de él
      expect(await panel.evaluate((e) => getComputedStyle(e).position)).not.toBe("fixed");
      const debajo = await page.evaluate(() => {
        const p = document.querySelector(".cerca-panel")!.getBoundingClientRect();
        return [...document.querySelectorAll("#contenido h1, #contenido h2, #contenido h3")]
          .map((h) => ({ t: (h.textContent ?? "").slice(0, 30), r: h.getBoundingClientRect() }))
          .filter(
            ({ r }) => r.width > 0 && r.height > 0 && r.top < p.bottom - 1 && r.bottom > p.top + 1 && r.left < p.right,
          )
          .map(({ t }) => t);
      });
      expect(debajo, "títulos tapados por el panel").toEqual([]);
      // mismos márgenes que las tarjetas: no más ancho que el contenido de la página
      const contenido = await page.evaluate(() => {
        const r = document.querySelector("#contenido main")!.getBoundingClientRect();
        return { x: r.x, w: r.width };
      });
      expect(caja.width).toBeLessThanOrEqual(contenido.w + 0.5);
    });

    test("con la página desplazada, el panel se abre a la vista y con el foco dentro", async ({ page }) => {
      const panel = await abrirPanel(page, "/", 600);
      const caja = (await panel.boundingBox())!;
      const alto = page.viewportSize()!.height;
      expect(caja.y, "panel por encima de la ventana").toBeGreaterThanOrEqual(0);
      expect(caja.y + Math.min(caja.height, 100), "panel por debajo de la ventana").toBeLessThanOrEqual(alto);
      expect(await panel.evaluate((e) => e.contains(document.activeElement))).toBe(true);
      await expect(page.locator(".cabecera .cerca-boton")).toHaveAttribute("aria-expanded", "true");
    });

    test("nace cerrado y no sobrevive a navegar", async ({ page }) => {
      await denegarUbicacion(page);
      await page.goto("/");
      await hidratada(page);
      await expect(page.locator(".cerca-panel")).toHaveCount(0);
      await abrirPanel(page);
      for (const destino of ["Luz", "Fauna"]) {
        await page.locator(".cerca-panel").waitFor();
        await page.locator(".barra-inferior, header").getByRole("link", { name: destino, exact: true }).first().click();
        await page.waitForURL(new RegExp(destino === "Luz" ? "/luz" : "/fauna"));
        await expect(page.locator(".cerca-panel")).toHaveCount(0);
        await page.goto("/");
        await hidratada(page);
        await page.locator(".cabecera .cerca-boton").click();
      }
    });

    test("se cierra con Escape, con su botón, al pulsar fuera y al elegir provincia", async ({ page }) => {
      const panel = await abrirPanel(page);
      await expect(panel.locator("select")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(panel).toHaveCount(0);
      await expect(page.locator(".cabecera .cerca-boton")).toBeFocused();

      await page.locator(".cabecera .cerca-boton").click();
      const cerrar = page.locator(".cerca-cerrar");
      const c = (await cerrar.boundingBox())!;
      expect(c.width, "ancho del botón de cerrar").toBeGreaterThanOrEqual(44);
      expect(c.height, "alto del botón de cerrar").toBeGreaterThanOrEqual(44);
      await cerrar.click();
      await expect(page.locator(".cerca-panel")).toHaveCount(0);

      await page.locator(".cabecera .cerca-boton").click();
      await expect(page.locator(".cerca-panel")).toBeVisible();
      await page.locator("#contenido h1").click({ position: { x: 4, y: 4 } });
      await expect(page.locator(".cerca-panel")).toHaveCount(0);

      await page.locator(".cabecera .cerca-boton").click();
      await page.locator(".cerca-panel select").selectOption({ index: 1 });
      await page.locator(".cerca-panel").getByRole("button", { name: "Usar esta zona" }).click();
      await expect(page.locator(".cerca-panel")).toHaveCount(0);
    });
  });
}

test("una sola variante: «Cerca de mí», nunca «Cerca de ti»", async ({ page }) => {
  for (const ruta of ["/", "/luz", "/fauna", "/plan", "/luz/via-lactea"]) {
    await page.goto(ruta);
    await hidratada(page);
    await expect(page.getByText("Cerca de ti"), ruta).toHaveCount(0);
    expect((await medirDiseno(page)).cerca, ruta).toEqual([]);
  }
});
