// Spec 028c: «Noche en este sitio» y «Sitios para la noche (sin previsión)». Corren contra la build de pruebas
// (`npm run build:prueba`, segundo servidor de playwright.config.ts), que añade 13 sitios de noche sin previsión de
// `e2e/datos-prueba/sitios-noche.json`: así las pruebas ejercitan datos reales aunque los publicados no los traigan.
import { expect, type Page, test } from "@playwright/test";

const ID = "prueba-noche-01"; // Faro de la Punta, nota fija 9,4, aparcamiento a 350 m
const ID_SIN_APARCAMIENTO = "prueba-noche-03";

async function mapaListo(page: Page) {
  await page.locator(".mapa-caja").first().scrollIntoViewIfNeeded();
  await expect(page.locator(".mapa-caja[data-listo=si]").first()).toBeVisible();
}

test("ficha de un sitio de noche sin previsión: bloque, lista ✓/~/✗, enlaces y nada de nubes", async ({ page }) => {
  const r = await page.goto(`/luz/spot/${ID}`);
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Faro de la Punta");
  const bloque = page.getByRole("region", { name: "Noche en este sitio" });
  await expect(bloque).toBeVisible();
  await expect(bloque).toContainText("Sin previsión del tiempo: es lo que da de sí el sitio");
  await expect(bloque.getByLabel(/Nota 9,4 de 10/)).toBeVisible();
  const lista = bloque.getByRole("region", { name: "Por qué esta nota" });
  await expect(lista.locator("li")).toHaveCount(3);
  for (const f of ["Cielo", "Horizonte sur", "Acceso"]) await expect(lista).toContainText(f);
  await expect(lista).toContainText("aparcamiento a 350 m");
  await expect(bloque.getByRole("link", { name: "Vía Láctea desde aquí" })).toHaveAttribute(
    "href",
    /^\/luz\/via-lactea\?punto=28\.3500%2C\+-16\.9000&spot=prueba-noche-01$/,
  );
  await expect(bloque.getByRole("link", { name: "Sobre un objeto" })).toHaveAttribute(
    "href",
    /^\/luz\/alinear\?astro=via&punto=28\.35000%2C\+-16\.90000&nombre=Faro\+de\+la\+Punta$/,
  );
  // sin «Hoy», sin previsión, sin «lo habitual» y sin ningún enlace a otro spot para ver las nubes
  // sin meteo: el mapa de un sitio sin previsión no lleva la capa «Nubes ahora»
  await mapaListo(page);
  await expect(page.getByRole("button", { name: "Nubes ahora" })).toHaveCount(0);
  const texto = await page.locator("main").innerText();
  for (const ausente of ["Lo habitual", "Previsión día a día", "Para las nubes", "nubes", "Nubes"])
    expect(texto).not.toContain(ausente);
  expect((await page.locator("main a").allInnerTexts()).filter((t) => /nubes/i.test(t))).toEqual([]);
  // «Vía Láctea desde aquí» responde 200
  const hrefVia = (await bloque.getByRole("link", { name: "Vía Láctea desde aquí" }).getAttribute("href")) ?? "";
  expect((await page.request.get(hrefVia)).status()).toBe(200);
  // «Sobre un objeto» abre el formulario relleno, sin error por la falta de altura
  await bloque.getByRole("link", { name: "Sobre un objeto" }).click();
  await expect(page.locator('input[name="punto"]')).toHaveValue("28.35000, -16.90000");
  await expect(page.locator('input[name="nombre"]')).toHaveValue("Faro de la Punta");
  await expect(page.locator("p.vacio[role=alert]")).toHaveCount(0);
});

test("un sitio sin aparcamiento a menos de 2 km tiene el Acceso en contra", async ({ page }) => {
  await page.goto(`/luz/spot/${ID_SIN_APARCAMIENTO}`);
  const fila = page.getByRole("region", { name: "Noche en este sitio" }).locator("li", { hasText: "Acceso" });
  await expect(fila).toHaveAttribute("data-estado", "mal");
  await expect(fila).toContainText("En contra");
  await expect(fila).toContainText("sin aparcamiento a menos de 2 km");
});

test("la ficha de noche sin JavaScript", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto(`/luz/spot/${ID}`);
  await expect(page.getByRole("region", { name: "Noche en este sitio" })).toContainText("Sin previsión del tiempo");
  await ctx.close();
});

test("Noche: «Sitios para la noche (sin previsión)» con los 10 mejores, sin JavaScript", async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto("/luz/dia/0/astro");
  await expect(page.getByRole("heading", { name: "Sitios para la noche (sin previsión)" })).toBeVisible();
  const ids = await page
    .locator(".sitios-noche a[data-spot]")
    .evaluateAll((e) => e.map((x) => x.getAttribute("data-spot")));
  expect(ids).toHaveLength(10);
  expect(ids[0]).toBe(ID); // ordenados por nota fija
  expect(ids).not.toContain("prueba-noche-11");
  expect(ids).not.toContain("prueba-noche-12");
  await ctx.close();
});

test("Noche, cerca de mí a 50 km: las filas y los marcadores huecos son los mismos", async ({ page }) => {
  // Teruel: solo el sitio 02 queda a menos de 50 km (el 03, en Cuenca, a ~85 km)
  await page.addInitScript(() => localStorage.setItem("ubicacion", JSON.stringify({ lat: 40.34, lon: -1.1 })));
  await page.goto("/luz/dia/0/astro");
  const filas = page.locator(".sitios-noche a[data-spot]");
  await expect(filas).toHaveCount(2); // 100 km por defecto: 02 y 03
  const zona = page.locator(".filtro-zona");
  if ((await zona.getAttribute("open")) === null) await zona.locator("summary").click();
  await page.getByLabel("Distancia máxima").selectOption("50");
  await expect(filas).toHaveCount(1);
  await expect(filas.first()).toHaveAttribute("data-spot", "prueba-noche-02");
  await mapaListo(page);
  await expect
    .poll(async () =>
      page
        .locator(".mapa-caja .marcador.hueco[data-spot]")
        .evaluateAll((e) => e.map((x) => x.getAttribute("data-spot"))),
    )
    .toEqual(["prueba-noche-02"]);
});

// Spec 028d: aviso de espacio protegido, un solo aviso por sitio con la figura más restrictiva
// (parque nacional > espacio protegido > Natura 2000). Las zonas salen de `dron` en el fixture.
const AVISO = "consulta las normas de acceso nocturno";

test("028d: parque natural y ZEPA dan un solo aviso, el del parque", async ({ page }) => {
  await page.goto("/luz/spot/prueba-noche-02");
  const bloque = page.getByRole("region", { name: "Noche en este sitio" });
  const aviso = bloque.getByText(AVISO);
  await expect(aviso).toHaveCount(1);
  await expect(aviso).toHaveText(`Está en Parque Natural de la Sierra de Prueba (espacio protegido): ${AVISO}`);
  await expect(bloque).not.toContainText("ZEPA");
});

test("028d: parque nacional gana a todo y solo Natura 2000 da su aviso", async ({ page }) => {
  await page.goto("/luz/spot/prueba-noche-13");
  const aviso = page.getByRole("region", { name: "Noche en este sitio" }).getByText(AVISO);
  await expect(aviso).toHaveCount(1);
  await expect(aviso).toHaveText(`Está en Cumbre de Prueba (parque nacional): ${AVISO}`);
  await page.goto("/luz/spot/prueba-noche-04");
  await expect(page.getByText(AVISO)).toHaveText(`Está en ZEPA Sierra de Prueba (Red Natura 2000): ${AVISO}`);
});

test("028d: un sitio fuera de toda zona no da aviso, y el aviso sale sin JavaScript", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto(`/luz/spot/${ID}`);
  await expect(page.getByRole("region", { name: "Noche en este sitio" })).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);
  await page.goto("/luz/spot/prueba-noche-02");
  await expect(page.getByText(AVISO)).toHaveCount(1);
  await ctx.close();
});
