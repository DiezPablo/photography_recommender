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
] as const;

/** Comprobaciones aún en rojo: `categoria:ruta` → id del hallazgo de la spec 032. */
const PENDIENTES: Record<string, string> = {
  "cerca:/": "T1",
  "cerca:/fauna": "T1",
  "cerca:/luz": "T1",
  "cerca:/plan": "T1",
  "decimales:/luz/spot/cala-d-hort-03b9": "T10",
  "desliza:/": "T4",
  "desliza:/plan": "T4",
  "frases:/": "P3",
  "frases:/plan": "H1",
  "migas:/fauna/lugar/zona-donana": "T5",
  "migas:/luz/spot/cala-d-hort-03b9": "T5",
  "partidas:/": "T3",
  "partidas:/fauna": "T3",
  "partidas:/fauna/lugar/zona-donana": "F1",
  "partidas:/plan": "T3",
  "separadores:/": "T8",
  "separadores:/luz": "T8",
  "separadores:/fauna": "T8",
  "separadores:/fauna/lugar/zona-donana": "T8",
  "separadores:/luz/spot/cala-d-hort-03b9": "T8",
  "separadores:/plan": "T8",
  "solapes:/fauna/lugar/zona-donana": "F6",
  "solapes:/luz/spot/cala-d-hort-03b9": "S1",
  "solapes:/plan": "T6",
  "tactiles:/": "T6",
  "tactiles:/fauna": "T6",
  "tactiles:/fauna/lugar/zona-donana": "T6",
  "tactiles:/luz": "T6",
  "tactiles:/luz/spot/cala-d-hort-03b9": "T6",
  "tactiles:/plan": "T6",
  "cerca:sin-js": "T1",
  "panel:denegada": "T2",
};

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
    if (PENDIENTES["cerca:sin-js"]) {
      test.info().annotations.push({ type: "fixme", description: `${PENDIENTES["cerca:sin-js"]} · cerca sin JS` });
      return;
    }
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
  if (/iPhone/.test(await panel.innerText())) fallos.push("habla de iPhone sin ser iOS");
  const pendiente = PENDIENTES["panel:denegada"];
  if (pendiente && fallos.length) {
    test.info().annotations.push({ type: "fixme", description: `${pendiente} · ${fallos.join("; ")}` });
    return;
  }
  expect(fallos).toEqual([]);
});
