// Recorridos de la spec 031 (R1-R6): cada tarea llega en como mucho dos toques desde cualquier página. Un toque
// es un clic en un enlace, botón o pestaña; el permiso de ubicación cuenta aparte y escribir no cuenta (el envío, sí).
import { expect, test, type Page } from "@playwright/test";
import { simularUbicacion } from "./ayudas";

const CERCA = ".cabecera .cerca-boton";

async function fichaDeSpot(page: Page) {
  const r = await page.request.get("/sitios?q=gollorio", { maxRedirects: 0 });
  const destino = r.headers()["location"];
  expect(destino).toMatch(/^\/luz\/spot\//);
  return destino;
}
const entrada = (page: Page, texto: string) =>
  page
    .locator(".barra-inferior a, .menu > a")
    .filter({ hasText: new RegExp(`^${texto}$`) })
    .locator("visible=true")
    .first();

test.describe("R1: dónde voy hoy cerca de mí", () => {
  test.beforeEach(async ({ page }) => simularUbicacion(page));
  for (const origen of ["/", "/fauna/hides", "ficha"]) {
    test(`1 toque (+ permiso) desde ${origen}`, async ({ page }) => {
      await page.goto(origen === "ficha" ? await fichaDeSpot(page) : origen);
      await page.locator(CERCA).click(); // toque 1
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator(".portada-cabecera .linea-zona")).toContainText(
        "Cerca de ti · lo mejor a menos de 100 km",
      );
    });
  }
  test("con la ubicación guardada, 0 toques: la portada, /luz y /fauna salen ordenadas por cercanía", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([{ name: "rasante_cerca", value: "40.4,-3.7", url: baseURL! }]);
    await page.addInitScript(() => localStorage.setItem("ubicacion", JSON.stringify({ lat: 40.417, lon: -3.704 })));
    await page.goto("/");
    await expect(page.locator(".linea-zona")).toContainText("ordenado por cercanía");
    await page.goto("/fauna");
    await expect(page.locator(".linea-zona")).toContainText("del más cercano al más lejano");
    await page.goto("/luz");
    await expect(page.locator(".linea-zona-luz")).toContainText("ordenado por cercanía");
  });
});

test.describe("R2: qué tal el atardecer en un sitio", () => {
  for (const origen of ["/", "/fauna/hides"]) {
    test(`2 toques desde ${origen}: Luz y el sitio de la lista`, async ({ page }) => {
      await page.goto(origen);
      await entrada(page, "Luz").click(); // 1
      await page.locator(".ranking a.fila").first().click(); // 2
      await expect(page).toHaveURL(/\/luz\/spot\//);
    });
    test(`2 toques desde ${origen}: escribir el nombre y Enter`, async ({ page }) => {
      await page.goto(origen);
      const buscador = page.getByRole("searchbox", { name: "Ir a un sitio" }).locator("visible=true");
      if (await buscador.count()) await buscador.first().fill("gollorio");
      else {
        await page
          .getByRole("button", { name: "Ir a un sitio" })
          .or(page.locator(".ir-sitio-lupa summary"))
          .first()
          .click(); // 1
        await page.getByRole("searchbox", { name: "Ir a un sitio" }).locator("visible=true").first().fill("gollorio");
      }
      await page.keyboard.press("Enter"); // 2
      await expect(page).toHaveURL(/\/luz\/spot\//);
    });
  }
});

test.describe("R3: dónde y cuándo veo la Vía Láctea desde un punto", () => {
  test.beforeEach(async ({ page }) => simularUbicacion(page));
  for (const origen of ["/", "/fauna/hides"]) {
    test(`2 toques desde ${origen}: Noche y «Usar mi ubicación»`, async ({ page }) => {
      await page.goto(origen);
      await entrada(page, "Noche").click(); // 1
      await expect(page).toHaveURL(/\/luz\/via-lactea/);
      await page.getByRole("button", { name: "⌖ Usar mi ubicación" }).click(); // 2 (+ permiso)
      await expect(page).toHaveURL(/punto=40\.417\d*%2C\+?-3\.704/);
      await expect(page.locator("#via-frase")).toBeVisible();
    });
  }
});

test.describe("R4: la luna o la Vía Láctea sobre un objeto", () => {
  for (const origen of ["/", "/fauna/hides"]) {
    test(`2 toques desde ${origen}: Noche y «Sobre un objeto»`, async ({ page }) => {
      await page.goto(origen);
      await entrada(page, "Noche").click(); // 1
      await page
        .getByRole("navigation", { name: "Pestañas de Noche" })
        .getByRole("link", { name: "Sobre un objeto" })
        .click(); // 2
      await expect(page).toHaveURL(/\/luz\/alinear/);
    });
  }
});

test.describe("R5: fauna este finde cerca", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([{ name: "rasante_cerca", value: "40.4,-3.7", url: baseURL! }]);
  });
  test("1 toque desde la portada: «Este finde» ya con tu ubicación", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "¿Cuándo?" }).getByRole("link", { name: "Este finde" }).click();
    await expect(page).toHaveURL(/cuando=finde/);
    await expect(page.locator(".linea-zona")).toContainText("Cerca de ti");
    await expect(page.locator(".inicio-fauna")).toBeVisible();
  });
  for (const origen of ["/", "/fauna/hides"]) {
    test(`2 toques desde ${origen}: Fauna y «Este finde», ya por cercanía`, async ({ page }) => {
      await page.goto(origen);
      await entrada(page, "Fauna").click(); // 1
      await expect(page).toHaveURL(/\/fauna$/);
      await page.getByRole("navigation", { name: "¿Cuándo?" }).getByRole("link", { name: "Este finde" }).click(); // 2
      await expect(page).toHaveURL(/\/fauna\?cuando=finde/);
      await expect(page.locator(".filtro-fauna .linea-zona")).toContainText("del más cercano al más lejano");
    });
  }
});

test.describe("R6: volver atrás o cambiar de modo", () => {
  for (const [texto, ruta] of [
    ["Luz", /\/luz\/dia\//],
    ["Noche", /\/luz\/via-lactea/],
    ["Fauna", /\/fauna$/],
  ] as const) {
    test(`1 toque a «${texto}» desde una ficha de fauna y desde una de luz`, async ({ page }) => {
      for (const origen of ["/fauna/hides", await fichaDeSpot(page)]) {
        await page.goto(origen);
        await entrada(page, texto).click();
        await expect(page).toHaveURL(ruta);
      }
    });
  }
  test("migas en la ficha de spot y el atrás del navegador vuelve al mismo estado", async ({ page }) => {
    const ficha = await fichaDeSpot(page);
    await page.goto("/fauna/hides");
    await page.goto(ficha);
    const migas = page.getByRole("navigation", { name: "Estás en" });
    await expect(migas.locator("li").first()).toHaveText("Luz");
    await migas.getByRole("link", { name: "Hoy" }).click();
    await expect(page).toHaveURL(/\/luz\/dia\//);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${ficha}$`));
  });
});
