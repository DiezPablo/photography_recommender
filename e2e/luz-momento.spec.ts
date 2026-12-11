// Spec 027a: /luz por momento (selector, proxy y cookie, fila de días, enlace a la tarjeta de la ficha).
import { expect, test } from "@playwright/test";
import { elegirMomento } from "../src/lib/momento";

const CAPTURAS = process.env.CAPTURAS ?? "capturas";

test.describe("elegirMomento (función pura)", () => {
  // España peninsular: diciembre UTC+1, junio UTC+2
  const dic = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 11, h - 1, m));
  const jun = (h: number, m = 0) => new Date(Date.UTC(2026, 5, 21, h - 2, m));

  test("sin cookie: amanecer, atardecer o noche según la hora", () => {
    expect(elegirMomento(dic(6), undefined, "2026-12-11")).toEqual({ d: 0, momento: "amanecer" });
    expect(elegirMomento(dic(12), undefined, "2026-12-11")).toEqual({ d: 0, momento: "atardecer" });
    expect(elegirMomento(dic(22), undefined, "2026-12-11")).toEqual({ d: 0, momento: "astro" });
    expect(elegirMomento(jun(6), undefined, "2026-06-21")).toEqual({ d: 0, momento: "amanecer" });
    expect(elegirMomento(jun(12), undefined, "2026-06-21")).toEqual({ d: 0, momento: "atardecer" });
    // en junio la puesta es a las 22:00 en Madrid y el atardecer sigue siendo el próximo hasta 30 min después
    expect(elegirMomento(jun(22), undefined, "2026-06-21")).toEqual({ d: 0, momento: "atardecer" });
    expect(elegirMomento(jun(23), undefined, "2026-06-21")).toEqual({ d: 0, momento: "astro" });
  });

  test("con el informe de ayer, de madrugada, d = 1", () => {
    const ahora = new Date(Date.UTC(2026, 11, 11, 23, 30)); // 00:30 del 12 en Madrid
    expect(elegirMomento(ahora, undefined, "2026-12-11")).toEqual({ d: 1, momento: "amanecer" });
  });

  test("con cookie: la próxima vez de ese momento", () => {
    expect(elegirMomento(dic(21), "atardecer", "2026-12-11")).toEqual({ d: 1, momento: "atardecer" });
    expect(elegirMomento(dic(10), "atardecer", "2026-12-11")).toEqual({ d: 0, momento: "atardecer" });
    expect(elegirMomento(dic(10), "amanecer", "2026-12-11")).toEqual({ d: 1, momento: "amanecer" });
    expect(elegirMomento(dic(10), "astro", "2026-12-11")).toEqual({ d: 0, momento: "astro" });
  });

  test("cookie inválida o fecha fuera del informe: se ignora o vuelve a d = 0", () => {
    expect(elegirMomento(dic(12), "niebla", "2026-12-11")).toEqual({ d: 0, momento: "atardecer" });
    expect(elegirMomento(dic(12), undefined, "2026-12-20")).toEqual({ d: 0, momento: "atardecer" });
  });
});

test("sin JavaScript: /luz redirige, el selector cambia de momento y la cookie la pone la respuesta", async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  const r = await ctx.request.get("/luz", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers()["cache-control"]).toContain("no-store");
  expect(r.headers()["location"]).toMatch(/\/luz\/dia\/\d\/(amanecer|atardecer|astro)$/);

  await page.goto("/luz/dia/0/atardecer");
  const titularAntes = await page.locator("h1").innerText();
  const primeroAntes = await page.locator(".ranking .fila h3").first().innerText();
  await page.locator(".selector-momento").getByRole("link", { name: "Noche" }).click();
  await expect(page).toHaveURL(/\/luz\/dia\/0\/astro$/);
  expect(await page.locator("h1").innerText()).not.toBe(titularAntes);
  await expect(page.locator("h1")).toContainText("Noche");
  expect(await page.locator(".ranking .fila h3").first().innerText()).not.toBe("");
  void primeroAntes;

  await page.goto("/luz");
  await expect(page).toHaveURL(/\/luz\/dia\/\d\/astro$/);
  await ctx.close();
});

test("selector, línea secundaria y fila de días: enlaces y aria-current", async ({ page }) => {
  await page.goto("/luz/dia/2/atardecer");
  const nav = page.getByRole("navigation", { name: "Momento y día" });
  const sel = nav.locator(".selector-momento a");
  await expect(sel).toHaveCount(3);
  await expect(sel.nth(0)).toHaveAttribute("href", "/luz/dia/2/amanecer");
  await expect(sel.nth(1)).toHaveAttribute("href", "/luz/dia/2/atardecer");
  await expect(sel.nth(2)).toHaveAttribute("href", "/luz/dia/2/astro");
  await expect(nav.locator(".selector-momento a[aria-current=page]")).toHaveText("Atardecer");

  const mas = nav.locator(".momentos-mas a");
  await expect(mas).toHaveCount(3);
  await expect(mas.nth(0)).toHaveAttribute("href", "/luz/dia/2/niebla");
  await expect(mas.nth(1)).toHaveAttribute("href", "/luz/dia/2/luna");
  await expect(mas.nth(2)).toHaveAttribute("href", "/luz/dia/2/todos");

  // una sola fila con los días del informe (7 cuando está completo)
  const dias = nav.locator(".alm-fila > li");
  const n = await dias.count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < n; i++) {
    const href = await dias.nth(i).locator("a").getAttribute("href");
    if (href) expect(href).toBe(`/luz/dia/${i}/atardecer`);
  }
  await expect(nav.locator(".alm-fila [aria-current=page]")).toHaveCount(1);
  await expect(dias.nth(2).locator("a")).toHaveAttribute("aria-current", "page");
  await expect(nav.locator(".alm-tipo")).toHaveCount(0);

  // en niebla, ningún botón del selector marca y el enlace secundario sí
  await page.goto("/luz/dia/2/niebla");
  await expect(page.locator(".selector-momento a[aria-current]")).toHaveCount(0);
  await expect(page.locator(".momentos-mas a[aria-current=page]")).toHaveText(/Niebla/);
});

test("el ranking enlaza a la tarjeta de la ficha y sin JavaScript queda a la vista", async ({
  browser,
  baseURL,
}, info) => {
  const ctx = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  await page.goto("/luz/dia/1/atardecer");
  const fila = page.locator(".ranking .fila").first();
  await expect(fila).toHaveAttribute("href", /^\/luz\/spot\/[^#]+#d1-atardecer$/);
  await fila.click();
  await expect(page).toHaveURL(/#d1-atardecer$/);
  const tarjeta = page.locator("#d1-atardecer");
  await expect(tarjeta).toBeVisible();
  // la tarjeta queda bajo la cabecera fija (56 px) y por encima de la barra inferior (68 px); se mide con
  // getBoundingClientRect porque boundingBox no cuenta el desplazamiento sin JavaScript
  const arriba = () => tarjeta.evaluate((e) => e.getBoundingClientRect().top);
  // el desplazamiento al fragmento es suave: se espera a que termine
  await expect.poll(async () => (await arriba()) < 844 - 68, { timeout: 8000 }).toBe(true);
  expect(await arriba()).toBeGreaterThanOrEqual(56);
  await page.screenshot({ path: `${CAPTURAS}/${info.project.name}-ficha-fragmento-sin-js.png` });
  await ctx.close();
});

test("a 390 px el selector, la línea secundaria y la fila de días caben sin desplazamiento", async ({
  browser,
  baseURL,
}, info) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/luz/dia/0/atardecer");
  const nav = page.locator("nav.momentos");
  await expect(nav).toBeVisible();
  const caja = await nav.boundingBox();
  expect(caja!.x).toBeGreaterThanOrEqual(0);
  expect(caja!.x + caja!.width).toBeLessThanOrEqual(390);
  const { sw, cw } = await page.locator("main").evaluate((m) => ({ sw: m.scrollWidth, cw: m.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
  await page.screenshot({ path: `${CAPTURAS}/${info.project.name}-luz-selector-390.png` });
  await ctx.close();
});
