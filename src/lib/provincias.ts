// Las 52 capitales de provincia (50 provincias, Ceuta y Melilla) con su posición, para quien no da la ubicación del
// navegador (spec 031a): elegir una provincia equivale a ponerse en su capital. Coordenadas del Nomenclátor del IGN
// (dominio público), a dos decimales; la cookie `rasante_cerca` las redondea a uno.
export interface Provincia {
  nombre: string;
  lat: number;
  lon: number;
}

export const PROVINCIAS: Provincia[] = [
  { nombre: "A Coruña", lat: 43.37, lon: -8.4 },
  { nombre: "Álava", lat: 42.85, lon: -2.67 },
  { nombre: "Albacete", lat: 38.99, lon: -1.86 },
  { nombre: "Alicante", lat: 38.35, lon: -0.48 },
  { nombre: "Almería", lat: 36.84, lon: -2.46 },
  { nombre: "Asturias", lat: 43.36, lon: -5.85 },
  { nombre: "Ávila", lat: 40.66, lon: -4.7 },
  { nombre: "Badajoz", lat: 38.88, lon: -6.97 },
  { nombre: "Barcelona", lat: 41.39, lon: 2.17 },
  { nombre: "Bizkaia", lat: 43.26, lon: -2.93 },
  { nombre: "Burgos", lat: 42.34, lon: -3.7 },
  { nombre: "Cáceres", lat: 39.47, lon: -6.37 },
  { nombre: "Cádiz", lat: 36.53, lon: -6.29 },
  { nombre: "Cantabria", lat: 43.46, lon: -3.81 },
  { nombre: "Castellón", lat: 39.99, lon: -0.04 },
  { nombre: "Ceuta", lat: 35.89, lon: -5.32 },
  { nombre: "Ciudad Real", lat: 38.99, lon: -3.93 },
  { nombre: "Córdoba", lat: 37.89, lon: -4.78 },
  { nombre: "Cuenca", lat: 40.07, lon: -2.14 },
  { nombre: "Gipuzkoa", lat: 43.32, lon: -1.98 },
  { nombre: "Girona", lat: 41.98, lon: 2.82 },
  { nombre: "Granada", lat: 37.18, lon: -3.6 },
  { nombre: "Guadalajara", lat: 40.63, lon: -3.17 },
  { nombre: "Huelva", lat: 37.26, lon: -6.95 },
  { nombre: "Huesca", lat: 42.14, lon: -0.41 },
  { nombre: "Islas Baleares", lat: 39.57, lon: 2.65 },
  { nombre: "Jaén", lat: 37.77, lon: -3.79 },
  { nombre: "La Rioja", lat: 42.47, lon: -2.45 },
  { nombre: "Las Palmas", lat: 28.12, lon: -15.43 },
  { nombre: "León", lat: 42.6, lon: -5.57 },
  { nombre: "Lleida", lat: 41.62, lon: 0.62 },
  { nombre: "Lugo", lat: 43.01, lon: -7.56 },
  { nombre: "Madrid", lat: 40.42, lon: -3.7 },
  { nombre: "Málaga", lat: 36.72, lon: -4.42 },
  { nombre: "Melilla", lat: 35.29, lon: -2.94 },
  { nombre: "Murcia", lat: 37.99, lon: -1.13 },
  { nombre: "Navarra", lat: 42.82, lon: -1.64 },
  { nombre: "Ourense", lat: 42.34, lon: -7.86 },
  { nombre: "Palencia", lat: 42.01, lon: -4.53 },
  { nombre: "Pontevedra", lat: 42.43, lon: -8.64 },
  { nombre: "Salamanca", lat: 40.97, lon: -5.66 },
  { nombre: "Santa Cruz de Tenerife", lat: 28.47, lon: -16.25 },
  { nombre: "Segovia", lat: 40.95, lon: -4.12 },
  { nombre: "Sevilla", lat: 37.39, lon: -5.98 },
  { nombre: "Soria", lat: 41.76, lon: -2.47 },
  { nombre: "Tarragona", lat: 41.12, lon: 1.25 },
  { nombre: "Teruel", lat: 40.34, lon: -1.11 },
  { nombre: "Toledo", lat: 39.86, lon: -4.02 },
  { nombre: "Valencia", lat: 39.47, lon: -0.38 },
  { nombre: "Valladolid", lat: 41.65, lon: -4.72 },
  { nombre: "Zamora", lat: 41.5, lon: -5.74 },
  { nombre: "Zaragoza", lat: 41.65, lon: -0.89 },
];

const sinAcentos = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function buscarProvincia(nombre: string): Provincia | null {
  const q = sinAcentos(nombre);
  return q ? (PROVINCIAS.find((p) => sinAcentos(p.nombre) === q) ?? null) : null;
}
