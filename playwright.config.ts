import { existsSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { gunzipSync } from "node:zlib";
import { defineConfig, devices } from "@playwright/test";

// Sin BASE_URL se prueba la build local (npm run build && npm start).
// Con BASE_URL=https://photo-recommender.vercel.app se prueba producción.
//
// Si la salida a internet va por un proxy (HTTPS_PROXY, como en el contenedor de desarrollo), Chromium
// tiene que usarlo para cargar teselas y fotos; Playwright manda también localhost por el proxy, así que
// en ese caso el servidor local se sirve en la IP de la máquina y esa IP se excluye del proxy.
const proxy = process.env.HTTPS_PROXY;
const ipLocal =
  Object.values(networkInterfaces())
    .flat()
    .find((i) => i && i.family === "IPv4" && !i.internal)?.address ?? "127.0.0.1";
const host = proxy ? ipLocal : "localhost";
const base = process.env.BASE_URL ?? `http://${host}:3100`;
// Segundo servidor (spec 028c): la build `npm run build:prueba`, con sitios de noche de prueba añadidos a los datos
const basePrueba = `http://${host}:3101`;
const NOCHE = /((noche|paisaje)-sitios|diseno-estados)\.spec\.ts/;
// 032a: la medición de diseño corre en sus propios proyectos (iPhone 14 con Chromium, Pixel 7, 1366 y 1920)
const DISENO = /diseno\.spec\.ts/;
// 031d2: el medidor de escritorio corre en un proyecto por ancho (movil y escritorio son los de 412 y 1366)
const ANCHOS = /escritorio\.spec\.ts/;

// Para la E2E de la ficha de un sitio sin previsión: el servidor trata como sitio un spot del informe que tiene ficha
// de descubrimiento (el último, el que menos pesa en los rankings). Sin datos, no se fuerza ninguno.
function leer<T>(nombre: string): T | null {
  const gz = `datos/${nombre}.gz`;
  if (existsSync(gz)) return JSON.parse(gunzipSync(readFileSync(gz)).toString("utf8")) as T;
  const local = `public/datos/${nombre}`;
  return existsSync(local) ? (JSON.parse(readFileSync(local, "utf8")) as T) : null;
}
export function idSinPrevision(): string | null {
  const informe = leer<{ spots: { id: string }[] }>("informe.json");
  const geo = leer<{ features: { properties: { id: string } }[] }>("spots.geojson");
  const conFicha = new Set((geo?.features ?? []).map((f) => f.properties.id));
  return [...(informe?.spots ?? [])].reverse().find((s) => conFicha.has(s.id))?.id ?? null;
}

export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  retries: process.env.BASE_URL ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: base,
    trace: "off",
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    ...(proxy ? { proxy: { server: proxy, bypass: ipLocal } } : {}),
  },
  projects: [
    { name: "movil", testIgnore: [NOCHE, DISENO], use: { ...devices["Pixel 7"] } },
    {
      name: "escritorio",
      testIgnore: [NOCHE, DISENO],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 860 } },
    },
    ...[1440, 1920].map((ancho) => ({
      name: `escritorio-${ancho}`,
      testMatch: ANCHOS,
      use: { ...devices["Desktop Chrome"], viewport: { width: ancho, height: ancho === 1920 ? 1080 : 900 } },
    })),
    {
      name: "diseno-iphone",
      testMatch: DISENO,
      use: { ...devices["iPhone 14"], defaultBrowserType: "chromium" as const },
    },
    { name: "diseno-pixel", testMatch: DISENO, use: { ...devices["Pixel 7"] } },
    ...[1366, 1920].map((ancho) => ({
      name: `diseno-${ancho}`,
      testMatch: DISENO,
      use: { ...devices["Desktop Chrome"], viewport: { width: ancho, height: ancho === 1920 ? 1080 : 768 } },
    })),
    // con los sitios de noche de prueba (solo en local o en CI: en producción no existen)
    ...(process.env.BASE_URL
      ? []
      : [
          { name: "noche-movil", testMatch: NOCHE, use: { ...devices["Pixel 7"], baseURL: basePrueba } },
          {
            name: "noche-escritorio",
            testMatch: NOCHE,
            use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 860 }, baseURL: basePrueba },
          },
        ]),
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : [
        {
          // keep-alive de 60 s (Next deja el de Node, 5 s): el cliente de Playwright reutiliza conexiones que el
          // servidor acaba de cerrar y la petición se corta con ECONNRESET (spec 024, punto 3). Solo en local.
          command: "npx next start -H 0.0.0.0 -p 3100 --keepAliveTimeout 60000",
          url: base,
          env: { RASANTE_PRUEBA_SIN_PREVISION: idSinPrevision() ?? "" },
          reuseExistingServer: true,
          timeout: 60_000,
        },
        {
          command: "npx next start -H 0.0.0.0 -p 3101 --keepAliveTimeout 60000",
          url: basePrueba,
          env: { NEXT_DIST_DIR: ".next-prueba", RASANTE_PRUEBA_NOCHE: "1", RASANTE_PRUEBA_PREVISION_VIEJA: "1" },
          reuseExistingServer: true,
          timeout: 60_000,
        },
      ],
});
