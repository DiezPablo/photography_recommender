// Ayudas de las pruebas de «Cerca de mí» (spec 031a). La web de pruebas se sirve en la IP de la máquina (no es un contexto
// seguro, así que el navegador no da la ubicación): se simula el contexto seguro y la respuesta de la geolocalización.
import type { Page } from "@playwright/test";

export const MADRID = { latitude: 40.4168, longitude: -3.7038 };

/** El navegador da esta ubicación en cuanto se le pide. */
export async function simularUbicacion(page: Page, pos = MADRID) {
  await page.addInitScript((p) => {
    Object.defineProperty(window, "isSecureContext", { value: true });
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (ok: (x: unknown) => void) =>
          ok({ coords: { latitude: p.latitude, longitude: p.longitude, accuracy: 20 }, timestamp: Date.now() }),
      },
    });
  }, pos);
}

/** El usuario deniega el permiso. */
export async function denegarUbicacion(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(window, "isSecureContext", { value: true });
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (_ok: unknown, ko: (e: unknown) => void) =>
          ko({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }),
      },
    });
  });
}
