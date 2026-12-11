import { expect, test } from "@playwright/test";

// Spec 030a: cuatro temas. Sin JS, el radio marcado aplica el tema en la página actual (:has); con JS se guarda.

const fondo = (page: import("@playwright/test").Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false, colorScheme: "light" });

  test("el radio «Rojo» pinta la página de rojo y «Claro» anula el oscuro del sistema", async ({ page }) => {
    await page.goto("/");
    expect(await fondo(page)).toBe("rgb(252, 252, 250)");
    await page.locator(".tema summary").click();
    await page.getByLabel("Rojo (noche de campo)").check({ force: true });
    expect(await fondo(page)).toBe("rgb(0, 0, 0)");
    const texto = await page.evaluate(() => getComputedStyle(document.body).color);
    expect(texto).toBe("rgb(255, 74, 54)");
    await page.getByLabel("Oscuro").check({ force: true });
    expect(await fondo(page)).toBe("rgb(21, 24, 22)");
  });

  test.describe("sistema oscuro", () => {
    test.use({ colorScheme: "dark" });
    test("Automático sigue al sistema y «Claro» lo anula", async ({ page }) => {
      await page.goto("/");
      expect(await fondo(page)).toBe("rgb(21, 24, 22)");
      await page.locator(".tema summary").click();
      await page.getByLabel("Claro").check({ force: true });
      expect(await fondo(page)).toBe("rgb(252, 252, 250)");
    });
  });
});

test.describe("con JavaScript", () => {
  test.use({ colorScheme: "light" });

  test("el tema se guarda, se aplica antes de pintar y se puede volver a Automático", async ({ page }) => {
    await page.goto("/");
    await page.locator(".tema summary").click();
    await page.getByLabel("Rojo (noche de campo)").check();
    await expect(page.locator("html")).toHaveAttribute("data-tema", "rojo");
    expect(await fondo(page)).toBe("rgb(0, 0, 0)");
    await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute("content", "#000000");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-tema", "rojo");
    expect(await fondo(page)).toBe("rgb(0, 0, 0)");
    await page.locator(".tema summary").click();
    await expect(page.getByLabel("Rojo (noche de campo)")).toBeChecked();
    await page.getByLabel("Oscuro").check();
    await expect(page.locator("html")).toHaveAttribute("data-tema", "oscuro");
    await page.getByLabel("Automático").check();
    await expect(page.locator("html")).not.toHaveAttribute("data-tema", /.+/);
    expect(await fondo(page)).toBe("rgb(252, 252, 250)");
  });
});
