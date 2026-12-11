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
