// Spec 030i: agenda por fecha, ficha de evento con «Dónde verlo» primero, avisos con el botón primero y método con
// índice y sin desbordamiento horizontal en móvil.
import { expect, test } from "@playwright/test";
import { agendaDelMes, tituloSemana } from "../src/features/eventos/agenda";
import type { EventoNaturaleza } from "../src/features/eventos/modelo";

const ev = (id: string, desde: string, hasta: string): EventoNaturaleza => ({
  id,
  nombre: id,
  categoria: "flora",
  desde,
  hasta,
  pico: desde,
  lugar: "x",
  provincia: null,
  ccaa: null,
  lat: 40,
  lon: -3,
  radio_km: 5,
  descripcion: "",
  consejo: "",
});

test("la agenda ordena por fecha, agrupa por semana y pone antes los que ya estaban en marcha", () => {
  const grupos = agendaDelMes(
    [ev("c", "10-20", "11-02"), ev("a", "10-03", "10-10"), ev("antes", "09-15", "10-12"), ev("b", "10-04", "10-30")],
    9,
    2026,
  );
  expect(grupos.map((g) => g.titulo)).toEqual([
    "Ya en marcha",
    "Semana del 28 de septiembre al 4 de octubre",
    "Semana del 19 al 25 de octubre",
  ]);
  expect(grupos.flatMap((g) => g.items.map((i) => i.evento.id))).toEqual(["antes", "a", "b", "c"]);
  expect(tituloSemana("2026-10-12")).toBe("Semana del 12 al 18 de octubre");
});

test("calendario de luz: eventos por fecha, cada uno con icono y nombre de categoría", async ({ page }) => {
  await page.goto("/luz/calendario/octubre");
  const items = page.locator(".agenda-evento");
  expect(await items.count()).toBeGreaterThan(0);
  const fechas = await items.evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.fecha!));
  expect(fechas).toEqual([...fechas].sort());
  for (const item of await items.all()) {
    await expect(item.locator(".agenda-cat svg")).toHaveCount(1);
    await expect(item.locator(".agenda-cat")).toHaveText(/\S/);
    await expect(item.locator(".agenda-donde")).toContainText("Dónde verlo");
  }
});

test("calendario de fauna: la agenda de cada mes sale por fecha", async ({ page }) => {
  await page.goto("/fauna/calendario");
  const items = page.locator("#septiembre .agenda-evento");
  expect(await items.count()).toBeGreaterThan(0);
  const fechas = await items.evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.fecha!));
  expect(fechas).toEqual([...fechas].sort());
});

test("ficha de evento: «Dónde verlo» antes que «Para la foto»", async ({ page }) => {
  await page.goto("/luz/evento/otono-irati");
  const titulos = await page.locator("main h2").allInnerTexts();
  const donde = titulos.findIndex((t) => /Dónde verlo/i.test(t));
  const foto = titulos.findIndex((t) => /Para la foto/i.test(t));
  expect(donde).toBeGreaterThanOrEqual(0);
  expect(donde).toBeLessThan(foto);
});

test("avisos: el botón «Suscribirse» está en la primera pantalla del móvil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/luz/alertas");
  const boton = page.locator(".lista-zonas a.boton").first();
  await expect(boton).toBeVisible();
  const caja = (await boton.boundingBox())!;
  expect(caja.y + caja.height).toBeLessThanOrEqual(844);
});

test("método: índice con enlaces a sus secciones y sin desbordamiento horizontal en móvil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/luz/metodo");
  const enlaces = page.getByRole("navigation", { name: "En esta página" }).getByRole("link");
  expect(await enlaces.count()).toBeGreaterThanOrEqual(5);
  for (const href of await enlaces.evaluateAll((l) => l.map((a) => a.getAttribute("href")!)))
    await expect(page.locator(href)).toHaveCount(1);
  const { ancho, visible } = await page.evaluate(() => ({
    ancho: document.documentElement.scrollWidth,
    visible: document.documentElement.clientWidth,
  }));
  expect(ancho).toBeLessThanOrEqual(visible);
});
