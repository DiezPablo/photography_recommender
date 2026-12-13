import { expect, test } from "@playwright/test";
import { medirDiseno } from "./util/diseno";

// Spec 032a (E1 y E2): estados que los datos reales no dan. Corre en el servidor de pruebas (build:prueba, puerto 3101,
// proyectos noche-*): ahí la previsión parece de hace 20 h (RASANTE_PRUEBA_PREVISION_VIEJA) y una consulta sin
// resultados es un punto en mitad del Atlántico.

test("previsión vieja: avisa y la maqueta aguanta", async ({ page }) => {
  await page.goto("/luz/dia/0/atardecer");
  const aviso = page.getByText(/Previsión de .* a las \d\d:\d\d; se actualiza en cuanto se pueda\./);
  await expect(aviso).toBeVisible();
  const medidas = await medirDiseno(page);
  // el aviso no añade solapes, cortes ni palabras partidas
  expect(medidas.solapes.filter((s) => /Previsión/.test(s))).toEqual([]);
  expect(medidas.cortados).toEqual([]);
  expect(medidas.partidas.filter((s) => /Previsión/.test(s))).toEqual([]);
});

for (const que of ["luz", "fauna"]) {
  test(`lista vacía (${que}): frase de vacío y sin romper la maqueta`, async ({ page }) => {
    await page.goto(`/buscar?que=${que}&cuando=hoy&lat=30&lon=-30&km=50`);
    await expect(page.locator(".vacio").first()).toBeVisible();
    await expect(page.locator(".resultados li, .fila, .fila-lugar")).toHaveCount(0);
    const medidas = await medirDiseno(page);
    expect(medidas.solapes).toEqual([]);
    expect(medidas.cortados).toEqual([]);
  });
}
