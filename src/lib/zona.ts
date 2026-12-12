// Zona elegida, recordada en cookies (specs 030d y 031a). `rasante_ccaa`: la comunidad; la escribe el proxy cuando llega
// ?ccaa= (formulario sin JavaScript) y el navegador al cambiarla. `rasante_cerca`: «lat,lon» redondeado a UN decimal
// (~11 km; decisión 0036), para que las páginas dinámicas contesten «cerca de ti» sin JavaScript. El servidor la lee en
// cada petición y no la guarda. Lo leen la portada, /fauna y /luz/via-lactea.
export const COOKIE_CCAA = "rasante_ccaa";
export const COOKIE_CERCA = "rasante_cerca";
export const DURACION_COOKIE = 60 * 24 * 3600;

export interface Punto {
  lat: number;
  lon: number;
}

/** Un decimal (~11 km): lo único de la ubicación que sale del navegador. */
export const redondear1 = (n: number) => Math.round(n * 10) / 10;

/** «; Secure» en HTTPS (producción): `rasante_cerca` nunca viaja por HTTP. En HTTP (desarrollo, pruebas) se omite, o el
 * navegador la rechazaría. */
export const atributoSecure = (https: boolean) => (https ? "; Secure" : "");

/** El valor de la cookie `rasante_cerca` («41.5,-5.7») para una posición. */
export const valorCerca = (p: Punto) => `${redondear1(p.lat).toFixed(1)},${redondear1(p.lon).toFixed(1)}`;

/** Lee «lat,lon» (de la cookie o de ?cerca=) y lo redondea a un decimal; null si no es un punto de España. */
export function leerCerca(valor: string | undefined | null): Punto | null {
  if (!valor) return null;
  let v = valor;
  try {
    v = decodeURIComponent(valor);
  } catch {
    /* tal cual */
  }
  const [lat, lon] = v.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (!(lat > 26 && lat < 45 && lon > -20 && lon < 6)) return null;
  return { lat: redondear1(lat), lon: redondear1(lon) };
}

/** Solo rutas internas: empieza por «/» y no por «//» ni «/\». Cualquier otra cosa, la portada. */
export function rutaSegura(volver: string | null | undefined): string {
  if (!volver || volver.length > 300 || /[\u0000-\u001f]/.test(volver)) return "/";
  return volver.startsWith("/") && !volver.startsWith("//") && !volver.startsWith("/\\") ? volver : "/";
}
