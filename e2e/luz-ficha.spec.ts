// Spec 027d: tarjeta del momento en la ficha (mejor momento, previsión, «Por qué esta nota», «Ver en puntos»).
import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  estadoDe,
  filasPorQue,
  listaPorQue,
  mejorMomento,
  recuento,
  textoPrevision,
} from "../src/features/spots/ficha";
import type { Dia, Factor, Informe, NotaMomento } from "../src/features/spots/modelo";
import { horaLocal, horaSol } from "../src/lib/sol";

const CAPTURAS = process.env.CAPTURAS ?? "capturas";

const dia = (extra: Partial<Dia["sol"]> = {}): Dia =>
  ({
    fecha: "2026-12-11",
    fiabilidad: "alta",
    sol: { amanecer: "08:40", atardecer: "18:00", ...extra },
  }) as Dia;
const nota = (desglose: Factor[], modelo?: Record<string, unknown>): NotaMomento => ({
  nota: 7,
  desglose,
  avisos: [],
  modelo,
});
const base: Factor = { texto: "Base", puntos: 5 };

test.describe("lógica pura", () => {
  test("mejor momento: sol a −3° y +1° (atardecer a +1° y −3°), ±1 min contra horaSol", () => {
    const lat = 40.4;
    const lon = -3.7;
    const am = mejorMomento(dia(), "amanecer", nota([base]), lat, lon)!;
    const at = mejorMomento(dia(), "atardecer", nota([base]), lat, lon)!;
    const min = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
    const ref = (alt: number, manana: boolean) => min(horaLocal(horaSol("2026-12-11", lat, lon, alt, manana)!, lon));
    expect(Math.abs(min(am.ini) - ref(-3, true))).toBeLessThanOrEqual(1);
    expect(Math.abs(min(am.fin) - ref(1, true))).toBeLessThanOrEqual(1);
    expect(Math.abs(min(at.ini) - ref(1, false))).toBeLessThanOrEqual(1);
    expect(Math.abs(min(at.fin) - ref(-3, false))).toBeLessThanOrEqual(1);
    expect(min(at.ini)).toBeLessThan(min(at.fin));
  });

  test("relieve: asoma / se oculta solo si difiere de la hora libre", () => {
    const d = dia({ amanecer_relieve: "09:05", atardecer_relieve: "17:30" });
    expect(mejorMomento(d, "amanecer", nota([base]), 40.4, -3.7)!.relieve).toBe("asoma tras el relieve a las 09:05");
    expect(mejorMomento(d, "atardecer", nota([base]), 40.4, -3.7)!.relieve).toBe(
      "se oculta tras el relieve a las 17:30",
    );
    const libre = dia({ amanecer_relieve: "08:40" });
    expect(mejorMomento(libre, "amanecer", nota([base]), 40.4, -3.7)!.relieve).toBeNull();
  });

  test("noche: la ventana del modelo; sin ventana, nada; niebla y luna, nada", () => {
    const r = mejorMomento(dia(), "astro", nota([base], { ventana: ["22:10", "01:10"] }), 40.4, -3.7);
    expect(r).toMatchObject({ ini: "22:10", fin: "01:10" });
    expect(mejorMomento(dia(), "astro", nota([base]), 40.4, -3.7)).toBeNull();
    expect(mejorMomento(dia(), "niebla", nota([base]), 40.4, -3.7)).toBeNull();
    expect(mejorMomento(dia(), "luna", nota([base]), 40.4, -3.7)).toBeNull();
  });

  test("previsión: la hora en la zona del spot; con otra fecha, también la fecha", () => {
    expect(textoPrevision("2026-12-11T06:40+01:00", "2026-12-11", -3.7)).toBe("Previsión de las 06:40");
    expect(textoPrevision("2026-12-10T17:20+01:00", "2026-12-11", -3.7)).toBe("Previsión del 10 dic, 17:20");
    // Canarias va una hora por detrás
    expect(textoPrevision("2026-12-11T06:40+01:00", "2026-12-11", -15.4)).toBe("Previsión de las 05:40");
    expect(textoPrevision(undefined, "2026-12-11", -3.7)).toBeNull();
  });

  test("sin campos de 027c: el estado sale del signo de los puntos", () => {
    expect(estadoDe({ texto: "a", puntos: 0.3 })).toBe("bien");
    expect(estadoDe({ texto: "a", puntos: -0.3 })).toBe("mal");
    expect(estadoDe({ texto: "a", puntos: 0.2 })).toBe("regular");
    expect(estadoDe({ texto: "a", puntos: -1.5, estado: "regular" })).toBe("regular");
    const lista = listaPorQue(
      nota([
        base,
        { texto: "x", puntos: 0.8 },
        { texto: "y", puntos: -0.5 },
        { texto: "z", puntos: 0 },
        { texto: "w", puntos: -1 },
      ]),
    );
    expect(lista.map((l) => l.factor.texto)).toEqual(["w", "y", "z", "x"]);
    expect(recuento(lista)).toBe("2 en contra · 1 regular · 1 a favor");
  });
});

test.describe("filas de «Por qué esta nota»: estados vacíos y sin datos", () => {
  const factores: Factor[] = [
    base,
    { texto: "Lluvia 0 %: sin lluvia", puntos: 0, nombre: "Lluvia", valor: "0 %", estado: "bien" },
    { texto: "Nubes bajas 80 %", puntos: -2, nombre: "Nubes bajas", valor: "80 %", estado: "mal" },
    { texto: "Aire", puntos: -0.2, nombre: "Aire", estado: "regular" },
  ];

  test("nombre, valor y texto oculto; del en contra al a favor", () => {
    expect(filasPorQue(nota(factores))).toEqual([
      { estado: "mal", textoEstado: "En contra", nombre: "Nubes bajas", valor: "80 %" },
      { estado: "regular", textoEstado: "Regular", nombre: "Aire", valor: null },
      { estado: "bien", textoEstado: "A favor", nombre: "Lluvia", valor: "0 %" },
    ]);
  });

  test("factor sin valor: solo el nombre; sin nombre, el texto", () => {
    const f = filasPorQue(nota([base, { texto: "Humedad alta", puntos: 1.2, valor: "90 %" }]));
    expect(f).toEqual([{ estado: "bien", textoEstado: "A favor", nombre: "Humedad alta", valor: null }]);
  });

  test("niebla y luna, o informe sin 027c: texto y signo de los puntos", () => {
    const f = filasPorQue(
      nota([
        base,
        { texto: "Humedad alta", puntos: 1.2 },
        { texto: "Viento", puntos: -0.9 },
        { texto: "Poco", puntos: 0.1 },
      ]),
    );
    expect(f.map((x) => [x.textoEstado, x.nombre, x.valor])).toEqual([
      ["En contra", "Viento", null],
      ["Regular", "Poco", null],
      ["A favor", "Humedad alta", null],
    ]);
  });

  test("lista vacía (solo el factor base): sin filas", () => {
    expect(filasPorQue(nota([base]))).toEqual([]);
  });
});

test("la ficha enseña mejor momento y previsión en cada tarjeta, con los datos reales", async ({ page }) => {
  const informe: Informe | null = existsSync("datos/informe.json.gz")
    ? JSON.parse(gunzipSync(readFileSync("datos/informe.json.gz")).toString("utf8"))
    : null;
  const spots = informe?.spots ?? [];
  test.skip(!informe, "sin informe publicado");
  const spot = spots.find((s) => s.dias[0]?.notas.atardecer)!;
  await page.goto(`/luz/spot/${spot.id}`);
  const t = page.locator("#d0-atardecer");
  const mejor = (await t.locator(".mejor-momento .hora").innerText()).split("–");
  const lat = spot.lat;
  const lon = spot.lon;
  const min = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
  const ref = (alt: number) => min(horaLocal(horaSol(spot.dias[0].fecha, lat, lon, alt, false)!, lon));
  expect(Math.abs(min(mejor[0]) - ref(1))).toBeLessThanOrEqual(1);
  expect(Math.abs(min(mejor[1]) - ref(-3))).toBeLessThanOrEqual(1);
  const esperado = textoPrevision(informe!.generado, spot.dias[0].fecha, lon)!;
  const previsiones = page.locator(".nota-tarjeta .prevision");
  const n = await previsiones.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) await expect(previsiones.nth(i)).toHaveText(esperado);
  // cada fila: icono SVG aria-hidden y texto oculto; encima, el recuento visible
  const filas = t.locator(".porque li");
  const nf = await filas.count();
  expect(nf).toBeGreaterThan(0);
  for (let i = 0; i < nf; i++) {
    await expect(filas.nth(i).locator("svg[aria-hidden=true]")).toHaveCount(1);
    await expect(filas.nth(i).locator(".sr")).toHaveText(/^(A favor|Regular|En contra): $/);
  }
  await expect(t.locator(".porque-recuento")).toHaveText(
    /^\d+ (en contra|regular|a favor)( · \d+ (regular|a favor))*$/,
  );
  await expect(t.locator("details.ver-puntos")).not.toHaveAttribute("open", "");
  // los factores del ✗ al ✓
  const estados = await t.locator(".porque li").evaluateAll((l) => l.map((e) => e.getAttribute("data-estado")));
  const orden = ["mal", "regular", "bien"];
  const idx = estados.map((e) => orden.indexOf(e!));
  expect(idx).toEqual([...idx].sort((a, b) => a - b));
  if (spot.dias[0].notas.astro?.modelo?.ventana) {
    const [a, b] = spot.dias[0].notas.astro.modelo.ventana as [string, string];
    await expect(page.locator("#d0-astro .mejor-momento")).toContainText(`${a}–${b}`);
  }
});

test("sin JavaScript, «Ver en puntos» despliega el desglose que suma la nota", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto("/luz/dia/0/atardecer");
  await page
    .locator(".ranking .fila")
    .first()
    .click({ position: { x: 24, y: 24 } });
  const t = page.locator("#d0-atardecer");
  await page.waitForTimeout(1000); // el desplazamiento al fragmento es suave
  await expect(t.locator("ul.desglose")).toBeHidden();
  await t.locator("summary", { hasText: "Ver en puntos" }).click();
  await expect(t.locator("ul.desglose")).toBeVisible();
  const total = Number((await t.locator("ul.desglose .total .pts").innerText()).replace(",", "."));
  const nota = Number((await t.locator(".cifra-num").first().innerText()).replace(",", "."));
  expect(total).toBeCloseTo(nota, 1);
  await ctx.close();
});

test("a 390×844, entrando por #d<d>-<m> sin JavaScript, lo principal queda a la vista", async ({
  browser,
  baseURL,
}, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/luz/dia/0/atardecer");
  await page
    .locator(".ranking .fila")
    .first()
    .click({ position: { x: 24, y: 24 } });
  const t = page.locator("#d0-atardecer");
  await expect(t).toBeVisible();
  const rect = (sel: string) =>
    t
      .locator(sel)
      .first()
      .evaluate((e) => {
        const r = e.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom };
      });
  await expect.poll(async () => (await rect("header")).top < 844 - 68, { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(800); // el desplazamiento al fragmento es suave
  for (const sel of ["header", ".mejor-momento", ".prevision", ".porque li:nth-child(3)"]) {
    if ((await t.locator(sel).count()) === 0) continue;
    const r = await rect(sel);
    expect(r.top, sel).toBeGreaterThanOrEqual(56);
    expect(r.bottom, sel).toBeLessThanOrEqual(844 - 68);
  }
  await page.screenshot({ path: `${CAPTURAS}/${info.project.name}-ficha-tarjeta-390.png` });
  await ctx.close();
});

test("capturas de la ficha y de /luz", async ({ page }, info) => {
  await page.goto("/luz/dia/0/atardecer");
  await page.screenshot({ path: `${CAPTURAS}/${info.project.name}-luz.png` });
  await page
    .locator(".ranking .fila")
    .first()
    .click({ position: { x: 24, y: 24 } });
  await page.locator("#d0-atardecer").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${CAPTURAS}/${info.project.name}-ficha.png` });
});

test("veredicto de la ficha: cifra, momento y mejor momento a la vista en 390×844; sin foto de fondo", async ({
  browser,
  baseURL,
}, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/luz/dia/0/atardecer");
  await page
    .locator(".ranking .fila")
    .first()
    .click({ position: { x: 24, y: 24 } });
  const v = page.locator(".veredicto-caja");
  await expect(v.locator(".cifra")).toBeInViewport();
  await expect(v.locator("[data-v=titulo]")).toBeInViewport();
  if ((await v.locator(".veredicto-hora .hora").count()) > 0)
    await expect(v.locator(".veredicto-hora")).toBeInViewport();
  // ninguna imagen de fondo bajo texto
  const fondos = await page
    .locator("main *")
    .evaluateAll((els) => els.filter((e) => getComputedStyle(e).backgroundImage.includes("url(")).length);
  expect(fondos).toBe(0);
  // orden de los bloques
  const ids = await page.locator("main h2[id]").evaluateAll((l) => l.map((e) => e.id));
  const orden = ["f-otros", "f-acceso", "f-noche", "f-prevision", "f-mapa", "f-fotos"].filter((i) => ids.includes(i));
  expect(ids.filter((i) => orden.includes(i))).toEqual(orden);
  await page.screenshot({ path: `${CAPTURAS}/${info.project.name}-ficha-veredicto-390.png` });
  await ctx.close();
});

test("con JavaScript, entrar por #d1-atardecer pone el veredicto en el atardecer de ese día", async ({ page }) => {
  await page.goto("/luz/dia/0/atardecer");
  const href = await page.locator(".ranking .fila").first().getAttribute("href");
  await page.goto(`${href!.split("#")[0]}#d1-atardecer`);
  const tarjeta = page.locator("#d1-atardecer");
  test.skip((await tarjeta.count()) === 0, "el spot no trae atardecer de mañana");
  await expect(tarjeta).toBeVisible();
  // el día de la tarjeta (hoy, mañana…) sale de la fecha real, no de la del informe (incidencia 12-12-2026)
  await expect(page.locator("[data-v=titulo]")).toHaveText(/^Atardecer del? \S+/);
  // un fragmento que no es una tarjeta devuelve el veredicto a lo mejor de hoy
  await page.evaluate(() => {
    window.location.hash = "otro-sitio";
  });
  await expect(page.locator("[data-v=kicker]")).toHaveText("Lo mejor de hoy");
});

test("la miniatura del veredicto es decorativa y lleva su crédito de Commons visible", async ({ page }) => {
  await page.goto("/luz/dia/0/atardecer");
  const href = await page.locator(".ranking .fila").first().getAttribute("href");
  await page.goto(href!.split("#")[0]);
  const foto = page.locator(".veredicto-foto");
  test.skip((await foto.count()) === 0, "el primer spot del ranking no trae foto de Commons");
  await expect(foto.locator("img")).toHaveAttribute("alt", "");
  await expect(page.locator(".veredicto-credito")).toContainText("Foto:");
  await expect(page.locator(".veredicto-credito a")).toHaveAttribute("href", /^https?:\/\//);
  await expect(page.locator(".veredicto-credito")).toBeVisible();
});
