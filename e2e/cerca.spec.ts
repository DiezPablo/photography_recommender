// «Cerca de mí» (spec 031a, decisión 0036): ubicación simulada, denegada y sin JavaScript (/zona). La ubicación solo se
// guarda en el navegador: localStorage a 3 decimales y la cookie `rasante_cerca` a 1; ninguna URL la lleva con más.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { denegarUbicacion, simularUbicacion } from "./ayudas";

const CERCA = ".cabecera .cerca-boton";

async function cookie(ctx: BrowserContext, nombre: string) {
  return (await ctx.cookies()).find((c) => c.name === nombre)?.value;
}

test.describe("con ubicación simulada", () => {
  test.beforeEach(async ({ page }) => simularUbicacion(page));

  test("portada: un toque, cookie a 1 decimal y localStorage a 3", async ({ page, context }) => {
    await page.goto("/");
    await expect(page.locator(".portada-cabecera .linea-zona")).toContainText("En toda España");
    await page.locator(CERCA).click();
    await expect(page.locator(".portada-cabecera .linea-zona")).toContainText(
      "Cerca de ti · lo mejor a menos de 100 km · ordenado por cercanía",
    );
    expect(decodeURIComponent((await cookie(context, "rasante_cerca")) ?? "")).toBe("40.4,-3.7");
    const guardada = await page.evaluate(() => JSON.parse(localStorage.getItem("ubicacion") ?? "null"));
    expect(guardada).toEqual({ lat: 40.417, lon: -3.704 });
    await expect(page.locator(CERCA)).toContainText("Cerca de ti");
  });

  test("Luz: la línea dice que ordena por cercanía, con pastillas, y las filas llevan la distancia", async ({
    page,
  }) => {
    await page.goto("/luz");
    await expect(page).toHaveURL(/\/luz\/dia\//);
    await page.locator(CERCA).click();
    const linea = page.locator(".linea-zona-luz");
    await expect(linea).toContainText("Cerca de ti · a menos de 100 km · ordenado por cercanía");
    await expect(linea.getByRole("button", { name: "Por cercanía" })).toHaveAttribute("aria-pressed", "true");
    await linea.getByRole("button", { name: "Por nota" }).click();
    await expect(linea).toContainText("ordenado por nota");
    await linea.getByRole("button", { name: "Por cercanía" }).click();
    await expect(linea).toContainText("ordenado por cercanía");
    await expect(page.locator(".ranking .fila .dist").first()).toContainText("km");
  });

  test("Fauna: ?cerca= a un decimal y la línea explica el orden", async ({ page }) => {
    await page.goto("/fauna");
    await page.locator(CERCA).click();
    await expect(page).toHaveURL(/\/fauna\?cerca=40\.4,-3\.7$/);
    await expect(page.locator(".filtro-fauna .linea-zona")).toContainText(
      "Cerca de ti · a menos de 100 km, del más cercano al más lejano · Cambiar zona",
    );
  });

  test("desde otra página lleva a la portada ya ordenada por cercanía", async ({ page }) => {
    await page.goto("/fauna/hides");
    await page.locator(CERCA).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".portada-cabecera .linea-zona")).toContainText("Cerca de ti");
  });

  test("«Olvidar ubicación» borra localStorage y las dos cookies", async ({ page, context, baseURL }) => {
    await page.goto("/");
    await page.locator(CERCA).click();
    await expect(page.locator(CERCA)).toContainText("Cerca de ti");
    await context.addCookies([{ name: "rasante_ccaa", value: "Asturias", url: baseURL! }]);
    await page.locator(CERCA).click(); // el summary abre el menú
    await page.getByRole("button", { name: "Olvidar ubicación" }).click();
    await expect(page.locator(".portada-cabecera .linea-zona")).toContainText("En toda España");
    expect(await cookie(context, "rasante_cerca")).toBeFalsy();
    expect(await cookie(context, "rasante_ccaa")).toBeFalsy();
    expect(await page.evaluate(() => localStorage.getItem("ubicacion"))).toBeNull();
  });

  test("ninguna petición lleva la ubicación con más de un decimal (ni va a un tercero)", async ({ page, baseURL }) => {
    const urls: string[] = [];
    page.on("request", (r) => urls.push(r.url()));
    await page.goto("/");
    await page.locator(CERCA).click();
    await expect(page.locator(CERCA)).toContainText("Cerca de ti");
    for (const ruta of ["/fauna", "/luz"]) {
      await page.goto(ruta);
      await page.waitForLoadState("networkidle");
    }
    const con = urls.filter((u) => /40\.41\d|-3\.70[34]\d?|40\.417|-3\.704/.test(decodeURIComponent(u)));
    expect(con).toEqual([]);
    const terceros = urls.filter((u) => !u.startsWith(baseURL!) && /[?&;/](cerca|lat|lon|ubicacion)=/i.test(u));
    expect(terceros).toEqual([]);
  });
});

test.describe("permiso denegado", () => {
  test("sale el formulario de provincia abierto y elegir una te pone en su capital", async ({ page, context }) => {
    await denegarUbicacion(page);
    await page.goto("/fauna");
    await page.locator(CERCA).click();
    await expect(page.getByRole("status")).toContainText("Ubicación bloqueada. Elige tu provincia.");
    const provincia = page.locator(".cerca-panel select[name=provincia]");
    await expect(provincia).toBeVisible();
    await provincia.selectOption("Zamora");
    await page.locator(".cerca-panel").getByRole("button", { name: "Usar esta zona" }).click();
    await expect(page).toHaveURL(/\/fauna\?cerca=41\.5,-5\.7$/);
    expect(decodeURIComponent((await cookie(context, "rasante_cerca")) ?? "")).toBe("41.5,-5.7");
  });
});

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("/zona?provincia=Zamora&volver=/fauna pone la cookie y redirige", async ({ page, context }) => {
    await page.goto("/zona?provincia=Zamora&volver=/fauna");
    await expect(page).toHaveURL(/\/fauna$/);
    expect(await cookie(context, "rasante_cerca")).toBe("41.5,-5.7");
    await expect(page.locator(".filtro-fauna .linea-zona")).toContainText("Cerca de ti");
  });

  test("volver a otro sitio se ignora", async ({ page, baseURL }) => {
    await page.goto("/zona?provincia=Zamora&volver=//otro.sitio");
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
    expect(new URL(page.url()).pathname).toBe("/");
  });

  test("en Luz la zona lleva a la consulta común (las páginas de día son estáticas)", async ({ page }) => {
    await page.goto("/zona?provincia=Zamora&volver=/luz/dia/0/atardecer");
    await expect(page).toHaveURL(/\/buscar\?que=luz&lat=41\.5&lon=-5\.7$/);
  });

  test("una comunidad pone la cookie de comunidad", async ({ page, context }) => {
    await page.goto("/zona?ccaa=Asturias&volver=/");
    expect(await cookie(context, "rasante_ccaa")).toBeTruthy();
    expect(await cookie(context, "rasante_cerca")).toBeFalsy();
  });

  test("volver a «toda España» (ccaa vacío) borra la comunidad y la cercanía recordadas", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "rasante_ccaa", value: "Asturias", url: baseURL! },
      { name: "rasante_cerca", value: "41.5,-5.7", url: baseURL! },
    ]);
    await page.goto("/zona?ccaa=&volver=/fauna");
    await expect(page).toHaveURL(/\/fauna$/);
    expect(await cookie(context, "rasante_ccaa")).toBeFalsy();
    expect(await cookie(context, "rasante_cerca")).toBeFalsy();
    await expect(page.locator(".filtro-fauna .linea-zona")).toContainText("En toda España");
  });

  test("una comunidad no válida no toca las cookies", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "rasante_cerca", value: "41.5,-5.7", url: baseURL! }]);
    await page.goto(`/zona?ccaa=${"x".repeat(80)}&volver=/fauna`);
    await expect(page).toHaveURL(/\/fauna$/);
    expect(await cookie(context, "rasante_cerca")).toBe("41.5,-5.7");
    expect(await cookie(context, "rasante_ccaa")).toBeFalsy();
  });

  test("el formulario de /zona lista las 52 capitales", async ({ page }: { page: Page }) => {
    await page.goto("/zona?volver=/");
    await expect(page.locator("select[name=provincia] option")).toHaveCount(53); // + «Elige una provincia»
    await expect(page.locator("main a.cerca-boton, .cabecera a.cerca-boton")).toHaveCount(1);
  });
});
