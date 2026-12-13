import { expect, test } from "@playwright/test";

// Portada (spec 030e): la respuesta de luz dentro de la primera pantalla sin JavaScript, la comunidad de la cookie
// `rasante_ccaa` y el finde sin previsión («lo habitual»).

test("sin JS en 390×844, la tarjeta de luz (cifra y nombre) cabe en la primera pantalla", async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/");
  const tarjeta = page.locator(".inicio-luz .tarjeta-plan");
  test.skip((await tarjeta.count()) === 0, "sin previsión publicada");
  for (const parte of [tarjeta.locator(".cifra"), tarjeta.locator("b")]) {
    const caja = await parte.boundingBox();
    expect(caja).not.toBeNull();
    expect(caja!.y + caja!.height).toBeLessThanOrEqual(844);
  }
  await ctx.close();
});

test("con la cookie rasante_ccaa el plan es de esa comunidad", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  await ctx.addCookies([{ name: "rasante_ccaa", value: "Asturias", url: baseURL! }]);
  const page = await ctx.newPage();
  await page.goto("/");
  const tarjeta = page.locator(".inicio-luz .tarjeta-plan");
  test.skip((await tarjeta.count()) === 0, "sin previsión publicada");
  // la línea de zona va arriba, bajo el «¿Cuándo?» (spec 031a)
  const zona = page.locator(".portada-cabecera .linea-zona");
  await expect(zona).toContainText(/^En (Principado de )?Asturias/);
  // con spots de Asturias en la previsión, la fila es de ahí; si no los hay, lo dice
  if ((await page.locator(".inicio-luz .inicio-zona").innerText()).includes("Sin previsión")) return ctx.close();
  await expect(tarjeta.locator("small").first()).toContainText("Asturias");
  await expect(page.locator(".inicio-fauna a.tarjeta-fauna, .inicio-fauna .nota-pie")).toHaveCount(1);
  await ctx.close();
});

test("«Este finde» sin previsión dice lo habitual", async ({ page }) => {
  await page.goto("/?cuando=finde");
  await expect(page.getByRole("navigation", { name: "¿Cuándo?" }).locator("a[aria-current=page]")).toHaveText(
    "Este finde",
  );
  const habitual = page.getByText(/lo habitual/i);
  // si el finde entra en la previsión, no hay nota de «lo habitual» (y la tarjeta lo es de ese día)
  if (await page.getByText("El finde aún no entra en la previsión").count())
    await expect(habitual.first()).toBeVisible();
  else await expect(page.locator(".inicio-luz")).toBeVisible();
});

test("«Ir directo»: cuatro accesos que no están en la barra y la línea de zona arriba, sin «Elige tu zona» al final", async ({
  page,
}) => {
  await page.goto("/");
  const directo = page.getByRole("navigation", { name: "Ir directo" });
  await expect(directo.locator("a")).toHaveText([
    "Sobre un objeto",
    "Calendario de luz",
    "Calendario de fauna",
    "Plan de varios días",
  ]);
  await expect(page.locator(".portada-cabecera .linea-zona")).toContainText("En toda España");
  await expect(page.getByRole("heading", { name: "Elige tu zona" })).toHaveCount(0);
});

test("con la cookie rasante_cerca (1 decimal) la portada va por cercanía", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  await ctx.addCookies([{ name: "rasante_cerca", value: "41.5,-5.7", url: baseURL! }]);
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator(".portada-cabecera .linea-zona")).toContainText(
    "Cerca de ti · lo mejor a menos de 100 km · ordenado por cercanía",
  );
  await expect(page.locator(".inicio-fauna")).toContainText("Fauna · este mes");
  // el bloque de fauna da un lugar o un fenómeno de temporada, o dice que no hay nada
  await expect(page.locator(".inicio-fauna a.tarjeta-fauna, .inicio-fauna .nota-pie")).toHaveCount(1);
  await ctx.close();
});
