// La carta de España (rediseño B): mapa con la fauna por cuadrícula, mes, día, capas y ficha de cuadrícula; todo en
// la URL.
import { expect, test } from "@playwright/test";

/** El mapa carga al entrar en pantalla; en el móvil va debajo del panel. */
async function verMapa(page: import("@playwright/test").Page) {
  await page.locator(".mapa-caja").scrollIntoViewIfNeeded();
  await expect(page.locator(".mapa-caja[data-listo=si]")).toBeVisible({ timeout: 15000 });
}

async function claveDe(request: import("@playwright/test").APIRequestContext, cientifico: string) {
  const r = await request.get("/fauna/especies.json");
  const { especies } = (await r.json()) as { especies: { k: string; c: string | null }[] };
  return especies.find((e) => e.c === cientifico)?.k ?? null;
}

test("carta: sin especie, el mapa y lo que más sube en el mes", async ({ page }) => {
  await page.goto("/fauna/carta?mes=abril");
  await verMapa(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("en abril");
  await expect(page.getByRole("button", { name: "abril" })).toHaveAttribute("aria-pressed", "true");
  const sube = page.locator(".lista-sube li");
  if ((await sube.count()) === 0) return; // sin datos de España
  await expect(page.locator(".carta-resumen")).toContainText("Lo que más sube en abril");
  // en abril llegan las estivales: el cuco está entre las que más suben (GBIF)
  await expect(page.locator(".lista-sube")).toContainText("Cuco");
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("carta: un solo mapa, panel a un lado y mapa común al otro, sin hoja arrastrable ni topográfico", async ({
  page,
}) => {
  const teselas: string[] = [];
  page.on("request", (r) => /\.png|\.jpe?g|ign\.es/.test(r.url()) && teselas.push(r.url()));
  await page.goto("/fauna/carta?mes=abril");
  await verMapa(page);
  const mapa = page.locator(".mapa-caja[data-listo=si]");
  await expect(page.locator(".panel-carta")).toBeVisible();
  // las piezas de la maqueta antigua ya no existen
  await expect(page.locator(".carta, .carta-mapa, .carta-panel, .carta-asa, [data-hoja]")).toHaveCount(0);
  await expect(page.locator(".capa-ign")).toHaveCount(0);
  // los mismos controles que el resto de mapas: zoom y «Nubes ahora»
  await expect(mapa.locator(".leaflet-control-zoom")).toBeVisible();
  await expect(mapa.getByRole("button", { name: "Nubes ahora" })).toBeVisible();
  expect(teselas.filter((u) => u.includes("ign.es"))).toHaveLength(0);
  // en escritorio, panel a la izquierda y mapa a la derecha; en el móvil, el panel y debajo el mapa
  const p = (await page.locator(".panel-carta").boundingBox())!;
  const m = (await mapa.boundingBox())!;
  if (page.viewportSize()!.width >= 1000) expect(m.x).toBeGreaterThanOrEqual(p.x + p.width - 1);
  else expect(m.y).toBeGreaterThanOrEqual(p.y + p.height - 1);
});

test("carta: la capa de fauna se apaga y se enciende, y se elige una cuadrícula con el teclado", async ({
  page,
  request,
}) => {
  const grulla = await claveDe(request, "Grus grus");
  test.skip(!grulla, "sin datos de España");
  await page.goto(`/fauna/carta?especie=${grulla}&mes=noviembre`);
  await expect(page.locator("path.celda-fauna").first()).toBeAttached({ timeout: 15000 });
  const capa = page.getByLabel("Fauna (‰ de su grupo)");
  await capa.uncheck();
  await expect(page).toHaveURL(/sin=fauna/);
  await expect(page.locator("path.celda-fauna")).toHaveCount(0);
  await capa.check();
  await expect(page.locator("path.celda-fauna").first()).toBeAttached();
  // «las más altas»: botones que se alcanzan con Tab y se activan con Enter
  const primera = page.locator(".lista-mejores button").first();
  await primera.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/celda=10kmE\d+N\d+/);
  await expect(page.locator(".ficha-celda")).toBeVisible();
  await expect(page.locator("path.celda-elegida")).toBeAttached();
});

test("carta: una especie sensible (lince) sale a la misma resolución de siempre, cuadrículas de 10 km", async ({
  page,
  request,
}) => {
  const lince = await claveDe(request, "Lynx pardinus");
  test.skip(!lince, "sin datos de España");
  const r = await request.get(`/fauna/especie-datos/${lince}?celdas=1&mes=0`);
  const { celdas } = (await r.json()) as { celdas: [string, number, number, number, number][] };
  for (const [codigo] of celdas) expect(codigo).toMatch(/^10kmE\d+N\d+$/);
  await page.goto(`/fauna/carta?especie=${lince}&mes=enero`);
  await verMapa(page);
  if (celdas.length) await expect(page.locator("path.celda-fauna").first()).toBeAttached();
  // nada de puntos ni avistamientos recientes de una especie sensible en la página
  await expect(page.locator(".lista-recientes")).toHaveCount(0);
});

test("carta: buscar una especie, cambiar de mes y apagar una capa queda en la URL", async ({ page, request }) => {
  const grulla = await claveDe(request, "Grus grus");
  test.skip(!grulla, "sin datos de España");
  await page.goto("/fauna/carta?mes=noviembre");
  await page.getByRole("combobox", { name: "Especie" }).fill("grulla com");
  await page
    .getByRole("option", { name: /Grulla común/ })
    .first()
    .click();
  await expect(page).toHaveURL(new RegExp(`especie=${grulla}`));
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Grulla común en noviembre");
  await expect(page.locator(".tabla-tramos caption")).toContainText("cuadrículas con registros en noviembre");
  // las barras de los meses son su curva: noviembre más alto que junio
  const alto = async (m: string) =>
    page
      .getByRole("button", { name: m })
      .locator(".barra-mes")
      .evaluate((e) => e.getBoundingClientRect().height);
  expect(await alto("noviembre")).toBeGreaterThan(await alto("junio"));
  await expect(page.locator("path.celda-fauna").first()).toBeAttached();
  await page.getByRole("button", { name: "junio" }).click();
  await expect(page).toHaveURL(/mes=junio/);
  await page.getByLabel("Sol del día").uncheck();
  await expect(page).toHaveURL(/sin=luz/);
});

test("carta: ficha de la cuadrícula de Gallocanta con grupos, luz y cómo llegar", async ({ page, request }) => {
  const grulla = await claveDe(request, "Grus grus");
  test.skip(!grulla, "sin datos de España");
  await page.goto(`/fauna/carta?especie=${grulla}&mes=noviembre&fecha=2026-11-14&celda=10kmE335N206`);
  const ficha = page.locator(".ficha-celda");
  await expect(ficha.getByRole("heading", { level: 2 })).toContainText("Gallocanta");
  await expect(ficha.locator(".ficha-celda-elegida")).toContainText(/Grulla común en noviembre: \d+ ‰/);
  await expect(ficha.locator(".tabla-celda caption").first()).toContainText("Aves");
  await expect(ficha.locator(".franja-datos")).toContainText("Sale el sol");
  await expect(ficha.getByRole("link", { name: /Cómo llegar/ })).toHaveAttribute(
    "href",
    /openstreetmap\.org\/directions/,
  );
  await verMapa(page);
  await expect(page.locator("path.celda-elegida")).toBeAttached();
  await ficha.getByRole("button", { name: "Cerrar la ficha de la cuadrícula" }).click();
  await expect(page).not.toHaveURL(/celda=/);
});

test("carta: el explorador antiguo lleva a la carta con la especie y el mes", async ({ page }) => {
  await page.goto("/fauna/carta?k=2474950&mes=10");
  await expect(page).toHaveURL(/\/fauna\/carta\?especie=2474950&mes=noviembre/);
});

test("carta: los enlaces antiguos con lat y lon siguen abriendo «Qué veo aquí un día»", async ({ page }) => {
  await page.goto("/fauna?lat=40.420&lon=-3.700&radio=10&fecha=2026-11-08");
  await expect(page).toHaveURL(/\/fauna\/aqui\?lat=40.420&lon=-3.700/);
  await expect(page.locator(".panel-carta")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Qué veo aquí un día");
});

test("la carta vive en /fauna/carta; los enlaces antiguos (portada con parámetros, /espana) redirigen", async ({
  page,
}) => {
  await page.goto("/fauna?mes=marzo");
  await expect(page).toHaveURL(/\/fauna\/carta\?mes=marzo$/);
  await expect(page.locator(".panel-carta")).toBeVisible();
  await expect(
    page
      .locator(".barra-inferior a, .menu > a")
      .filter({ hasText: /^Fauna$/ })
      .locator("visible=true"),
  ).toHaveAttribute("aria-current", "page");
  // un enlace antiguo a la portada de safaris (retirados) se queda en la portada: sus parámetros se ignoran
  await page.goto("/?ver=5219404");
  await expect(page).toHaveURL(/\/\?ver=5219404$/);
  await expect(page.locator("h1")).toHaveText("¿Cuándo tienes tiempo?");
  await page.goto("/?especie=2474950&mes=noviembre");
  await expect(page).toHaveURL(/\/fauna\/carta\?especie=2474950&mes=noviembre/);
  await page.goto("/espana/hides");
  await expect(page).toHaveURL(/\/fauna\/hides$/);
});

test("ficha de un lugar con contorno Natura 2000: lleva el crédito de la Agencia Europea de Medio Ambiente", async ({
  page,
  request,
}) => {
  // el buscador devuelve primero los puntos de eBird (sin contorno): se prueba con varios espacios conocidos
  let conContorno: string | null = null;
  for (const q of ["donana", "gallocanta", "monfrague", "cabaneros"]) {
    const r = await request.get(`/fauna/lugares?q=${q}`);
    if (!r.ok()) continue;
    const { lugares } = (await r.json()) as { lugares: { id: string; z?: string }[] };
    conContorno = lugares.find((l) => l.z)?.id ?? null;
    if (conContorno) break;
  }
  test.skip(!conContorno, "sin lugares de fauna con contorno");
  await page.goto(`/fauna/lugar/${encodeURIComponent(conContorno!)}`);
  await expect(page.locator(".credito-contorno")).toContainText("Agencia Europea de Medio Ambiente");
});

test("ficha de un punto de eBird: listas de los últimos días (si ya se han publicado)", async ({ page, request }) => {
  const r = await request.get("/datos/resumen.json");
  const { ficheros } = (r.ok() ? await r.json() : { ficheros: [] }) as { ficheros: string[] };
  test.skip(!ficheros.includes("fauna_listas.json"), "aún no se han publicado las listas de eBird");
  // un punto con mucha actividad: el primero que devuelve el buscador para un humedal conocido
  const b = await request.get("/fauna/lugares?q=donana");
  const { lugares } = (await b.json()) as { lugares: { id: string }[] };
  const punto = lugares.find((l) => l.id.startsWith("eb-"));
  test.skip(!punto, "sin puntos de eBird");
  await page.goto(`/fauna/lugar/${encodeURIComponent(punto!.id)}`);
  // puede no tener listas en 30 días: si las tiene, la línea dice cuántas y cuándo fue la última
  const linea = page.locator(".actividad-ebird");
  if (await linea.count()) await expect(linea).toContainText(/listas? de eBird en los últimos (7|30) días/);
});

test("eBird a fondo: actividad de la región y especies de un punto (si ya se han publicado, spec 021)", async ({
  page,
  request,
}) => {
  const r = await request.get("/datos/resumen.json");
  const { ficheros } = (r.ok() ? await r.json() : { ficheros: [] }) as { ficheros: string[] };
  // «Este finde» cerca de Madrid: la línea de la región sale cuando hay actividad por región publicada
  const cerca = (await (await request.get("/fauna/cerca?lat=40.42&lon=-3.70&mes=10&max=20&km=50")).json()) as {
    region: { nombre: string; listas: number; especiesMax: number } | null;
  };
  if (!ficheros.includes("fauna_ebird_regiones.json")) expect(cerca.region ?? null).toBeNull();
  else if (cerca.region) expect(cerca.region.listas).toBeGreaterThan(0);
  test.skip(!ficheros.includes("fauna_especies_punto.json"), "aún no se han publicado las especies por punto");
  // un punto grande de eBird: el primero de Doñana; si su lista ya está, se ve plegada con nombres en español
  const { lugares } = (await (await request.get("/fauna/lugares?q=donana")).json()) as { lugares: { id: string }[] };
  const punto = lugares.find((l) => l.id.startsWith("eb-"));
  test.skip(!punto, "sin puntos de eBird");
  await page.goto(`/fauna/lugar/${encodeURIComponent(punto!.id)}`);
  const especies = page.locator(".especies-punto");
  if (await especies.count()) {
    await expect(especies.locator("summary")).toContainText(/Especies registradas aquí en eBird \(\d+\)/);
    // nunca especies sensibles por punto (decisión 0011)
    await expect(especies).not.toContainText("Tetrao urogallus");
  }
});
