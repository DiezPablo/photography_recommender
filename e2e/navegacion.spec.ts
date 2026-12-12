// Navegación común (spec 031a, decisión 0036): cinco accesos en todas las páginas, con y sin JavaScript, pestañas,
// migas, «Más» común y sin conmutador de modos.
import { expect, test } from "@playwright/test";
import { fijarMomentoLuz } from "./ayudas";

const BARRA = ["Inicio", "Luz", "Noche", "Fauna", "Más"];

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  const CASOS: [string, string][] = [
    ["/", "Inicio"],
    ["/luz/calendario", "Luz"],
    ["/luz/habitual", "Luz"],
    ["/luz/noche", "Noche"],
    ["/luz/via-lactea", "Noche"],
    ["/luz/alinear", "Noche"],
    ["/luz/dia/0/astro", "Noche"],
    ["/fauna", "Fauna"],
    ["/fauna/carta", "Fauna"],
    ["/fauna/calendario", "Fauna"],
    ["/fauna/hides", "Más"],
    ["/mas", "Más"],
    ["/fuentes", "Más"],
  ];
  for (const [ruta, activa] of CASOS) {
    test(`${ruta}: barra común con «${activa}» activa y «Cerca de mí» a /zona, en el HTML`, async ({
      page,
      request,
    }) => {
      // el HTML servido ya lleva la barra (no en un bloque aplazado que solo el navegador coloca)
      const html = await (await request.get(ruta)).text();
      expect(html).toContain('class="barra-inferior"');
      expect(html).not.toMatch(/<div hidden id="S:\d+"><nav class="barra-inferior"/);
      expect(html).not.toContain('class="mundos"');
      expect(html).toMatch(/href="\/zona\?volver=/);
      await page.goto(ruta);
      await expect(page.locator(".barra-inferior a")).toHaveText(BARRA);
      await expect(page.locator(".barra-inferior a[aria-current=page]")).toHaveText(activa);
      await expect(page.locator(".barra-inferior")).toBeVisible();
      await expect(page.locator(".cabecera a.cerca-boton")).toBeVisible();
    });
  }

  test("las pestañas de cada entrada salen en el HTML, con la activa marcada", async ({ page }) => {
    await page.goto("/luz/calendario");
    const luz = page.getByRole("navigation", { name: "Pestañas de Luz" });
    await expect(luz.locator("a")).toHaveText(["Hoy", "Calendario", "Lo habitual"]);
    await expect(luz.locator("a[aria-current=page]")).toHaveText("Calendario");
    await page.goto("/luz/via-lactea");
    const noche = page.getByRole("navigation", { name: "Pestañas de Noche" });
    await expect(noche.locator("a")).toHaveText(["Vía Láctea", "Esta noche", "Sobre un objeto"]);
    await expect(noche.locator("a[aria-current=page]")).toHaveText("Vía Láctea");
    await page.goto("/fauna/carta");
    const fauna = page.getByRole("navigation", { name: "Pestañas de Fauna" });
    await expect(fauna.locator("a")).toHaveText(["Dónde ir", "Por especie", "Calendario"]);
    await expect(fauna.locator("a[aria-current=page]")).toHaveText("Por especie");
  });

  test("migas en lo que no es entrada de pestaña", async ({ page }) => {
    await page.goto("/fauna/hides");
    const migas = page.getByRole("navigation", { name: "Estás en" });
    await expect(migas.locator("li")).toHaveText(["Más", "Hides"]);
    await expect(migas.locator("a")).toHaveText(["Más"]);
    await page.goto("/fauna");
    await expect(page.getByRole("navigation", { name: "Estás en" })).toHaveCount(0);
  });

  test("«Más» común: tres grupos y las páginas antiguas redirigen", async ({ page, request }) => {
    await page.goto("/mas");
    await expect(page.locator("main h2")).toHaveText(["Luz", "Fauna", "General"]);
    for (const [de, a] of [
      ["/luz/mas", "/mas#luz"],
      ["/fauna/mas", "/mas#fauna"],
    ]) {
      const r = await request.get(de, { maxRedirects: 0 });
      expect(r.status()).toBe(308);
      expect(r.headers()["location"]).toBe(a);
    }
  });
});

// dos toques: la barra lleva a la entrada y la pestaña, o «Más» y su enlace
const DESTINOS: [string, string, string, string][] = [
  ["/fauna/hides", "Luz", "Calendario", "/luz/calendario"],
  ["/fauna/hides", "Noche", "Sobre un objeto", "/luz/alinear"],
  ["/luz/calendario", "Noche", "Esta noche", "/luz/noche"],
  ["/luz/calendario", "Fauna", "Por especie", "/fauna/carta"],
  ["/luz/calendario", "Fauna", "Calendario", "/fauna/calendario"],
  ["/luz/calendario", "Luz", "Lo habitual", "/luz/habitual"],
];
for (const [desde, toque1, toque2, destino] of DESTINOS) {
  test(`${destino} a dos toques como mucho desde ${desde}`, async ({ page, context, baseURL }) => {
    await fijarMomentoLuz(context, baseURL); // /luz no depende de la hora de la prueba
    await page.goto(desde);
    const menu = page
      .locator(".barra-inferior a, .menu > a, .menu summary")
      .filter({ hasText: new RegExp(`^${toque1}$`) });
    await menu.locator("visible=true").first().click();
    await expect(page).toHaveURL(toque1 === "Fauna" ? /\/fauna/ : /\/luz/);
    await page
      .getByRole("navigation", { name: `Pestañas de ${toque1}` })
      .getByRole("link", { name: toque2, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${destino}(\\?.*)?$`));
  });
}

test("«Más» lleva a cada enlace en dos toques (barra en el móvil, menú en escritorio)", async ({ page }, info) => {
  await page.goto("/fauna/calendario");
  if (info.project.name === "escritorio") {
    await page.locator(".menu details.menu-mas summary").click();
    await page.locator(".menu-mas-lista").getByRole("link", { name: "Hides" }).click();
  } else {
    await page.locator(".barra-inferior a", { hasText: "Más" }).click();
    await expect(page).toHaveURL(/\/mas$/);
    await page.locator('a.tarjeta-seccion[href="/fauna/hides"]').click();
  }
  await expect(page).toHaveURL(/\/fauna\/hides$/);
  // tras navegar, el menú «Más» queda cerrado y, estando en una página de «Más», su resumen lleva aria-current
  if (info.project.name === "escritorio") {
    await expect(page.locator(".menu details.menu-mas")).not.toHaveAttribute("open", "");
    await expect(page.locator(".menu details.menu-mas summary")).toHaveAttribute("aria-current", "page");
  }
});

test("con JavaScript: «Más» de escritorio es un details con la lista común", async ({ page }, info) => {
  test.skip(info.project.name !== "escritorio", "solo escritorio");
  await page.goto("/luz/calendario");
  const mas = page.locator(".menu details.menu-mas");
  await expect(page.locator(".menu > a")).toHaveText(["Luz", "Noche", "Fauna"]);
  await expect(page.locator(".menu > a[aria-current=page]")).toHaveText("Luz");
  await expect(page.locator(".mundos")).toHaveCount(0);
  await mas.locator("summary").click();
  await expect(mas.locator("a")).toContainText([
    "Avisos en tu calendario",
    "Plan de varios días",
    "Cómo se puntúa",
    "Hides",
    "Rarezas de la semana",
    "Normas",
    "Qué veo aquí un día",
    "Fuentes y licencias",
  ]);
  await expect(page.locator(".barra-inferior")).toBeHidden();
});

test("«Ir a un sitio»: un resultado lleva a la ficha, ninguno lo dice y vuelve a la portada", async ({ page }) => {
  await page.goto("/sitios?q=GOLLORIO");
  await expect(page).toHaveURL(/\/luz\/spot\//);
  await page.goto("/sitios?q=zzzzqx");
  await expect(page.getByText("No hay ningún sitio con ese nombre")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir a la portada" })).toHaveAttribute("href", "/");
  await page.goto("/sitios?q=cascada");
  const filas = page.locator(".lista-sitios li");
  expect(await filas.count()).toBeGreaterThan(1);
  expect(await filas.count()).toBeLessThanOrEqual(20);
});

test("pie de una línea con tres enlaces", async ({ page }) => {
  await page.goto("/mas");
  await expect(page.locator(".pie nav a")).toHaveText(["Fuentes y licencias", "Cómo se puntúa", "Avisos"]);
});
