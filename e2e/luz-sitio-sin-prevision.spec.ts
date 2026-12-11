// Spec 028a: la ficha de un sitio que no está en el informe responde 200 (sin «Lo habitual») y /fuentes lleva la
// línea genérica de los mapas de fotógrafos, sin nombrar mapas ni autores.
import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

function leer<T>(nombre: string): T | null {
  const gz = `datos/${nombre}.gz`;
  if (existsSync(gz)) return JSON.parse(gunzipSync(readFileSync(gz)).toString("utf8")) as T;
  const local = `public/datos/${nombre}`;
  return existsSync(local) ? (JSON.parse(readFileSync(local, "utf8")) as T) : null;
}

test("/fuentes: línea genérica de los mapas, sin nombres de mapas ni autores", async ({ page }) => {
  await page.goto("/fuentes");
  await expect(page.getByText("Algunas localizaciones vienen de mapas colaborativos de fotógrafos")).toBeVisible();
  const texto = (await page.locator("main").innerText()).toLowerCase();
  for (const prohibido of ["my maps", "processingraw", "rbg", "escuela"]) expect(texto).not.toContain(prohibido);
});

test("la ficha de un sitio sin previsión responde 200, sin «Lo habitual» ni previsión", async ({ page }) => {
  const informe = leer<{ spots: { id: string }[] }>("informe.json");
  const geo = leer<{ features: { properties: { id: string; nombre: string } }[] }>("spots.geojson");
  const enInforme = new Set((informe?.spots ?? []).map((s) => s.id));
  // sitios añadidos (prevision: false) o cualquier spot del catálogo que el informe no traiga; aún no hay ninguno
  // hasta la primera publicación de `sitios unir`
  const sitio = (geo?.features ?? []).find((f) => !enInforme.has(f.properties.id))?.properties;
  if (!sitio) return;
  const r = await page.goto(`/luz/spot/${sitio.id}`);
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(sitio.nombre);
  const texto = await page.locator("main").innerText();
  for (const ausente of ["Lo habitual", "Previsión día a día", "Para las nubes"]) expect(texto).not.toContain(ausente);
});

// Spec 028c: fichas y lista de noche. Con datos publicados que traigan sitios de noche sin previsión se ejercitan
// todas las comprobaciones; si no hay ninguno (antes de la primera publicación de `sitios unir`), la lista no sale.
type Lugar = {
  id: string;
  nombre: string;
  catalogo: string;
  luz?: { noche?: boolean; prevision?: boolean; nota_noche?: unknown };
};

test("ficha de un sitio de noche sin previsión: bloque «Noche en este sitio», sin meteo ni «nubes»", async ({
  page,
}) => {
  const lugares = leer<{ lugares: Lugar[] }>("lugares.json")?.lugares ?? [];
  const sitio = lugares.find(
    (l) => l.catalogo === "luz" && l.luz?.noche && l.luz.prevision === false && l.luz.nota_noche,
  );
  if (!sitio) return;
  await page.goto(`/luz/spot/${sitio.id}`);
  const bloque = page.getByRole("region", { name: "Noche en este sitio" });
  await expect(bloque).toBeVisible();
  await expect(bloque).toContainText("Sin previsión del tiempo: es lo que da de sí el sitio");
  await expect(bloque.getByRole("region", { name: "Por qué esta nota" }).locator("li")).toHaveCount(3);
  await expect(bloque.getByRole("link", { name: "La Vía Láctea aquí" })).toHaveAttribute(
    "href",
    /^\/luz\/via-lactea\?punto=.+&spot=/,
  );
  await expect(bloque.getByRole("link", { name: "Sobre un objeto" })).toHaveAttribute(
    "href",
    /^\/luz\/alinear\?astro=via&.*punto=/,
  );
  const texto = await page.locator("main").innerText();
  for (const ausente of ["Lo habitual", "Previsión día a día", "nubes", "Nubes"]) expect(texto).not.toContain(ausente);
  const enlaces = await page.locator("main a").allInnerTexts();
  expect(enlaces.filter((t) => /nubes/i.test(t))).toEqual([]);
  // «La Vía Láctea aquí» responde 200 con el punto del sitio
  const hrefVia = (await bloque.getByRole("link", { name: "La Vía Láctea aquí" }).getAttribute("href")) ?? "";
  expect((await page.request.get(hrefVia)).status()).toBe(200);
  // el enlace a «Sobre un objeto» abre el formulario relleno, sin error por la falta de altura
  await bloque.getByRole("link", { name: "Sobre un objeto" }).click();
  await expect(page.locator('input[name="punto"]')).not.toHaveValue("");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("/luz/dia/0/astro lista «Sitios para la noche (sin previsión)» con los mismos data-spot", async ({ page }) => {
  const lugares = leer<{ lugares: Lugar[] }>("lugares.json")?.lugares ?? [];
  const hay = lugares.some(
    (l) => l.catalogo === "luz" && l.luz?.noche && l.luz.prevision === false && l.luz.nota_noche,
  );
  if (!hay) return;
  await page.goto("/luz/dia/0/astro");
  const lista = page.getByRole("region", { name: "Sitios para la noche" });
  await expect(lista.getByRole("heading", { name: "Sitios para la noche (sin previsión)" })).toBeVisible();
  const n = await lista.locator("a[data-spot]").count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(10);
});
