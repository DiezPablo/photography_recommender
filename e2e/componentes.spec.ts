// Spec 030b: componentes base. Cada cifra lleva su Escala y su aria-label; «lo habitual» con «%» y «días buenos»;
// la Escala se ve en forced-colors.
import { expect, test } from "@playwright/test";

const CAPTURAS = process.env.CAPTURAS ?? "capturas";
const DIR = `${CAPTURAS}/despues/030b`;

test("el HTML del servidor: cada .cifra lleva una Escala y su aria-label", async ({ request }) => {
  for (const ruta of ["/luz/dia/0/atardecer", "/buscar?cuando=hoy&que=luz"]) {
    const html = await (await request.get(ruta)).text();
    const cifras = html.match(/<span class="cifra [^"]*"[^>]*>/g) ?? [];
    if (cifras.length === 0) continue;
    for (const c of cifras) expect(c).toMatch(/aria-label="Nota \d+,\d de 10, (excelente|buena|regular|floja)"/);
    const escalas = html.match(/class="escala /g) ?? [];
    expect(escalas.length).toBeGreaterThanOrEqual(cifras.length);
  }
});

test("lo habitual: la cifra lleva «%» y «días buenos»", async ({ page }) => {
  await page.goto("/luz/habitual/octubre/atardecer");
  const primera = page.locator(".ranking .fila").first();
  if (!(await primera.count())) return;
  const c = primera.locator(".cifra");
  await expect(c).toHaveAttribute("aria-label", /\d+ % de días buenos, (excelente|buena|regular|floja)/);
  await expect(c.locator(".cifra-num")).toContainText("%");
  await expect(c.locator(".cifra-sub")).toHaveText("días buenos");
});

test("forced-colors: las barras de la Escala se distinguen", async ({ page }, info) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/luz/dia/0/atardecer");
  const e = page.locator(".ranking .escala").first();
  if (await e.count()) {
    const on = page.locator(".ranking .escala-barras i.on").first();
    const vacia = page.locator(".ranking .escala-barras i:not(.on)").first();
    if ((await vacia.count()) > 0) {
      const f = async (l: typeof on) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(await f(on)).not.toBe(await f(vacia));
    }
  }
  await page.screenshot({ path: `${DIR}/forced-colors-${info.project.name}.png` });
});

test("capturas de los componentes", async ({ page }, info) => {
  for (const [nombre, ruta] of [
    ["ranking", "/luz/dia/0/atardecer"],
    ["habitual", "/luz/habitual/octubre/atardecer"],
    ["portada", "/"],
    ["buscar", "/buscar?cuando=hoy&que=luz"],
    ["plan", "/plan"],
  ] as const) {
    await page.goto(ruta);
    await page.screenshot({ path: `${DIR}/${nombre}-${info.project.name}.png`, fullPage: true });
  }
});
