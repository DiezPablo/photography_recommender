// Navegación (spec 030c): sale en el HTML sin JavaScript, con la sección activa, y llega en dos toques a todo.
import { expect, test } from "@playwright/test";

const SECCIONES = {
  luz: ["Hoy", "Noche", "Calendario", "Más"],
  fauna: ["Dónde ir", "Mapa", "Calendario", "Más"],
};

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  const CASOS: [string, "luz" | "fauna", string, string][] = [
    ["/luz/calendario", "luz", "Calendario", "Luz"],
    ["/luz/noche", "luz", "Noche", "Luz"],
    ["/luz/dia/0/astro", "luz", "Noche", "Luz"],
    ["/luz/mas", "luz", "Más", "Luz"],
    ["/fauna", "fauna", "Dónde ir", "Fauna"],
    ["/fauna/carta", "fauna", "Mapa", "Fauna"],
    ["/fauna/hides", "fauna", "Más", "Fauna"],
    ["/fauna/calendario", "fauna", "Calendario", "Fauna"],
    ["/fauna/mas", "fauna", "Más", "Fauna"],
  ];
  for (const [ruta, modo, activa, mundo] of CASOS) {
    test(`${ruta}: conmutador y barra inferior en el HTML`, async ({ page, request }) => {
      // el HTML servido ya lleva la barra (no en un bloque aplazado que solo el navegador coloca)
      const html = await (await request.get(ruta)).text();
      expect(html).toContain('class="barra-inferior"');
      expect(html).not.toMatch(/<div hidden id="S:\d+"><nav class="(barra-inferior|mundos)"/);
      await page.goto(ruta);
      await expect(page.locator(".mundos a[aria-current=page]")).toHaveText(mundo);
      await expect(page.locator(".barra-inferior a")).toHaveText(SECCIONES[modo]);
      await expect(page.locator(".barra-inferior a[aria-current=page]")).toHaveCount(activa ? 1 : 0);
      if (activa) await expect(page.locator(".barra-inferior a[aria-current=page]")).toHaveText(activa);
      await expect(page.locator(".barra-inferior")).toBeVisible();
    });
  }

  test("la portada tiene conmutador y no tiene barra", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".mundos a")).toHaveText(["Luz", "Fauna"]);
    await expect(page.locator(".barra-inferior")).toHaveCount(0);
  });

  // dos toques: la barra lleva a Más y Más a cada destino
  const DESTINOS: [string, string, string, string][] = [
    ["/luz", "Noche", "/luz/via-lactea", "La Vía Láctea aquí"],
    ["/luz", "Noche", "/luz/alinear", "Sobre un objeto"],
    ["/luz", "Más", "/luz/alertas", "Avisos en tu calendario"],
    ["/luz", "Más", "/luz/metodo", "Cómo se puntúa"],
    ["/fauna/calendario", "Más", "/fauna/hides", "Hides"],
    ["/fauna/calendario", "Más", "/fauna/rarezas", "Rarezas de la semana"],
    ["/fauna/calendario", "Más", "/fauna/normas", "Normas"],
  ];
  for (const [desde, toque1, destino, toque2] of DESTINOS) {
    test(`${destino} a dos toques desde ${desde}`, async ({ page }) => {
      await page.goto(desde);
      await page.locator(".barra-inferior a", { hasText: toque1 }).click();
      await page.locator(`a.tarjeta-seccion[href="${destino}"]`, { hasText: toque2 }).click();
      await expect(page).toHaveURL(new RegExp(`${destino}$`));
    });
  }
});

test("con JavaScript: «Más» de escritorio es un details con sus enlaces", async ({ page }, info) => {
  test.skip(info.project.name !== "escritorio", "solo escritorio");
  await page.goto("/luz/calendario");
  const mas = page.locator(".menu details.menu-mas");
  await expect(page.locator(".menu > a")).toHaveText(["Hoy", "Noche", "Calendario"]);
  await expect(page.locator(".menu > a[aria-current=page]")).toHaveText("Calendario");
  await mas.locator("summary").click();
  await expect(mas.locator("a")).toContainText([
    "Avisos en tu calendario",
    "Lo habitual de cada mes",
    "Cómo se puntúa",
  ]);
  await expect(page.locator(".barra-inferior")).toBeHidden();
});

test("pie de una línea con tres enlaces", async ({ page }) => {
  await page.goto("/luz/mas");
  await expect(page.locator(".pie nav a")).toHaveText(["Fuentes y licencias", "Cómo se puntúa", "Avisos"]);
});
