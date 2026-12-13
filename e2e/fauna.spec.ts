// Fauna · Dónde ir (spec 030j): la lista del servidor, sin JavaScript, y las URLs antiguas.
import { expect, test } from "@playwright/test";
import { esSensible } from "../src/features/fauna/sensibles";

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test("/fauna es una lista del servidor con Hoy, Este finde y Este mes", async ({ page, request }) => {
    const html = await (await request.get("/fauna")).text();
    expect(html).toContain('class="barra-inferior"');
    await page.goto("/fauna");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Fauna en");
    const cuando = page.getByRole("navigation", { name: "¿Cuándo?" });
    await expect(cuando.getByRole("link")).toHaveText(["Hoy", "Este finde", "Este mes"]);
    await expect(cuando.locator("a[aria-current=page]")).toHaveText("Hoy");
    await expect(page.locator(".panel-carta")).toHaveCount(0);
    await page.goto("/fauna?cuando=finde");
    await expect(cuando.locator("a[aria-current=page]")).toHaveText("Este finde");
    await expect(page.locator(".entradilla")).toContainText("este finde");
    await page.goto("/fauna?cuando=mes");
    await expect(cuando.locator("a[aria-current=page]")).toHaveText("Este mes");
  });

  test("lista los lugares de una comunidad (formulario sin JS y cookie)", async ({ page }) => {
    await page.goto("/fauna");
    const comunidades = await page
      .locator("select[name=ccaa] option")
      .evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
    test.skip(!comunidades.length, "sin datos de spots");
    let hecho = false;
    for (const c of comunidades) {
      await page.goto(`/fauna?ccaa=${encodeURIComponent(c)}`);
      if ((await page.locator(".fila-lugar").count()) === 0) continue;
      hecho = true;
      await expect(page.locator(".filtro-fauna .linea-zona")).toContainText(`En ${c}`);
      await expect(page.locator(".fila-lugar").first().locator(".escala")).toHaveAttribute("aria-label", /de 4\)/);
      await expect(page.locator(".fila-lugar a").first()).toHaveAttribute("href", /\/fauna\/lugar\//);
      // la comunidad queda en la cookie: sin parámetro, la misma lista
      await page.goto("/fauna");
      await expect(page.locator(".filtro-fauna .linea-zona")).toContainText(`En ${c}`);
      // «Toda España» (ccaa vacío) manda sobre la cookie
      await page.goto("/fauna?ccaa=");
      await expect(page.locator(".filtro-fauna .linea-zona")).toContainText("En toda España");
      break;
    }
    test.skip(!hecho, "ninguna comunidad con lugares de fauna en los datos");
  });
});

test("con JavaScript: «Cerca de mí» lleva a la lista de la ubicación y /fauna no llama a Open-Meteo", async ({
  page,
}) => {
  // la ubicación ya guardada (http://IP no es contexto seguro y el navegador no da la ubicación)
  await page.addInitScript(() => localStorage.setItem("ubicacion", JSON.stringify({ lat: 40.4168, lon: -3.7038 })));
  const externas: string[] = [];
  page.on("request", (r) => {
    if (/open-meteo|marine-api/.test(r.url())) externas.push(r.url());
  });
  await page.goto("/fauna?cuando=finde");
  await page.locator(".cabecera .cerca-boton").click(); // con la ubicación guardada es un menú: «Ver lo cercano»
  await page.getByRole("button", { name: "Ver lo cercano" }).click();
  await expect(page).toHaveURL(/\/fauna\?cuando=finde&cerca=40\.4,-3\.7$/);
  await expect(page.locator(".filtro-fauna .linea-zona")).toContainText("Cerca de ti");
  expect(externas).toEqual([]);
});

test("con JavaScript: /fauna tiene el mapa común con los lugares numerados como la lista (031b)", async ({ page }) => {
  await page.goto("/fauna?cuando=mes");
  const filas = page.locator(".fila-lugar");
  await expect(filas.first()).toBeVisible();
  await page.locator(".mapa-caja").scrollIntoViewIfNeeded();
  const mapa = page.locator(".mapa-caja[data-listo=si]");
  await expect(mapa).toBeVisible({ timeout: 15000 });
  await expect(mapa.locator(".leaflet-control-zoom")).toBeVisible();
  await expect(mapa.getByRole("button", { name: "Nubes ahora" })).toBeVisible();
  const ids = await filas.evaluateAll((e) => e.map((x) => x.getAttribute("data-lugar")));
  for (const [i, id] of ids.entries()) {
    const marcador = mapa.locator(`.marcador[data-lugar="${id}"]`);
    await expect(marcador).toHaveText(String(i + 1).padStart(2, "0"));
    await expect(filas.nth(i).locator(".fila-lugar-n")).toHaveText(String(i + 1).padStart(2, "0"));
  }
  // el marcador abre el lugar
  await mapa.locator(`.marcador[data-lugar="${ids[0]}"]`).click();
  await expect(page.locator(".leaflet-popup-content a")).toHaveAttribute("href", /\/fauna\/lugar\//);
});

const REDIRECCIONES: [string, RegExp][] = [
  [
    "/fauna?modo=aqui&lat=40.420&lon=-3.700&radio=10&fecha=2026-11-08",
    /\/fauna\/aqui\?lat=40\.420&lon=-3\.700&radio=10&fecha=2026-11-08$/,
  ],
  ["/fauna?zona=gallocanta&fecha=2026-11-08", /\/fauna\/aqui\?zona=gallocanta&fecha=2026-11-08$/],
  ["/fauna?modo=finde", /\/fauna\?cuando=finde$/],
  ["/fauna?modo=finde&lat=37.390&lon=-5.990&lugar=Sevilla&km=50", /\/fauna\?cuando=finde&cerca=37\.4,-6\.0$/],
  ["/fauna?modo=donde&k=2474950&mes=10", /\/fauna\/carta\?especie=2474950&mes=noviembre$/],
  ["/fauna?especie=2474950&mes=noviembre", /\/fauna\/carta\?especie=2474950&mes=noviembre$/],
  ["/fauna?celda=10kmE335N206&z=9", /\/fauna\/carta\?celda=10kmE335N206&z=9$/],
  ["/?especie=2474950&mes=noviembre", /\/fauna\/carta\?especie=2474950&mes=noviembre/],
];
for (const [desde, hacia] of REDIRECCIONES) {
  test(`redirige ${desde}`, async ({ page }) => {
    await page.goto(desde);
    await expect(page).toHaveURL(hacia);
  });
}

test("la carta funciona en /fauna/carta con sus parámetros", async ({ page }) => {
  await page.goto("/fauna/carta?mes=abril");
  await page.locator(".mapa-caja").scrollIntoViewIfNeeded();
  await expect(page.locator(".mapa-caja[data-listo=si]")).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("button", { name: "abril" })).toHaveAttribute("aria-pressed", "true");
});

test("«Qué veo aquí» y «Este finde con el tiempo» viven en /fauna/aqui", async ({ page }) => {
  await page.goto("/fauna/aqui");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Qué veo aquí un día");
  await expect(page.locator(".barra-inferior a[aria-current=page]")).toHaveText("Más");
  await page.goto("/fauna/aqui?modo=finde");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Este finde");
});

test("la ficha del lugar tiene veredicto con escala", async ({ page, request }) => {
  const { lugares } = (await (await request.get("/fauna/lugares?q=donana")).json()) as { lugares: { id: string }[] };
  test.skip(!lugares.length, "sin lugares publicados");
  await page.goto(`/fauna/lugar/${encodeURIComponent(lugares[0].id)}`);
  await expect(page.locator(".veredicto-fauna")).toBeVisible();
  await expect(page.locator(".veredicto-fauna h1")).toBeVisible();
  await expect(page.locator(".barra-inferior a[aria-current=page]")).toHaveText("Fauna");
  await expect(page.getByRole("navigation", { name: "Estás en" }).locator("li")).toHaveText([
    "Fauna",
    "Dónde ir",
    await page.locator(".veredicto-fauna h1").innerText(),
  ]);
});

test("/fauna/mapa redirige a /fauna/carta con una redirección temporal (307), con sus parámetros", async ({
  request,
}) => {
  const r = await request.get("/fauna/mapa?especie=2474950&mes=abril", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers()["location"]).toMatch(/\/fauna\/carta\?especie=2474950&mes=abril$/);
});

test("ética (0011): las especies sensibles no se destacan en las listas de lugares", async ({ request }) => {
  expect(esSensible("Lynx pardinus")).toBe(true);
  expect(esSensible("Gypaetus barbatus")).toBe(true);
  expect(esSensible("Grus grus")).toBe(false);
  const SENSIBLE =
    /lince|oso pardo|lobo|urogallo|águila imperial|quebrantahuesos|desmán|cigüeña negra|sisón|tortuga mora/i;
  for (const url of [
    "/fauna",
    "/fauna?cuando=mes",
    "/fauna?cerca=37.0,-6.4",
    "/fauna?cerca=42.6,-0.5",
    "/fauna?cerca=38.5,-3.5",
  ]) {
    const html = await (await request.get(url)).text();
    const lista = html.slice(
      html.indexOf("lista-lugares-fauna"),
      html.indexOf("</ol>", html.indexOf("lista-lugares-fauna")),
    );
    expect(lista, url).not.toMatch(SENSIBLE);
  }
});
