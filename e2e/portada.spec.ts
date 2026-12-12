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
  const zona = page.locator(".inicio-luz .inicio-zona");
  // con spots de Asturias en la previsión, la fila es de ahí; si no los hay, lo dice
  const texto = (await zona.innerText()).trim();
  expect(texto).toMatch(/^En (Principado de )?Asturias|sin previsión en/);
  if (/^En /.test(texto) && !texto.includes("toda España")) {
    await expect(tarjeta.locator("small").first()).toContainText("Asturias");
  }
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
