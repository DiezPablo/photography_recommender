// Spec 028e: un sitio de paisaje de los mapas, sin previsión. Corre contra la build de pruebas (`npm run build:prueba`),
// que añade `e2e/datos-prueba/sitios-paisaje.json`. Enseña «Lo habitual» por mes y nada de previsión ni de nubes.
import { expect, test } from "@playwright/test";

const ID = "prueba-paisaje-01";

test("ficha de paisaje sin previsión: «Lo habitual» por mes, sin «Hoy», previsión ni nubes", async ({ page }) => {
  const r = await page.goto(`/luz/spot/${ID}`);
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cumbre de la Peña");
  await expect(page.locator(".veredicto-vacio")).toContainText("Sin previsión");
  const habitual = page.getByRole("region", { name: "Lo habitual" });
  await expect(habitual).toBeVisible();
  await expect(habitual.locator("tbody tr")).toHaveCount(2);
  await expect(habitual.locator("thead th")).toHaveCount(13);
  await expect(habitual).toContainText("Sin previsión del tiempo");
  await expect(page.getByRole("heading", { name: "Mapa" })).toBeVisible();
  const texto = await page.locator("main").innerText();
  for (const ausente of ["Mejor momento", "de hoy", "Previsión día a día", "Para las nubes", "Noche en este sitio"])
    expect(texto).not.toContain(ausente);
  expect((await page.locator("main a").allInnerTexts()).filter((t) => /nubes/i.test(t))).toEqual([]);
});

test("la ficha de paisaje sin previsión funciona sin JavaScript", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto(`/luz/spot/${ID}`);
  await expect(page.getByRole("region", { name: "Lo habitual" })).toBeVisible();
  await ctx.close();
});

test("el sitio de paisaje no sale en el ranking, /buscar, /plan ni /luz/habitual", async ({ page }) => {
  for (const ruta of [
    "/luz/dia/0/amanecer",
    "/luz/dia/0/atardecer",
    "/luz/dia/0/astro",
    "/luz/habitual/octubre/atardecer",
    "/luz/habitual/octubre/amanecer",
    "/buscar?que=paisaje&cuando=finde&ccaa=Comunidad+de+Madrid",
    "/plan",
  ]) {
    const r = await page.goto(ruta);
    expect(r?.status(), ruta).toBeLessThan(400);
    expect(await page.locator("body").innerHTML(), ruta).not.toContain(ID);
    expect(await page.locator("body").innerText(), ruta).not.toContain("Cumbre de la Peña");
  }
});
