// La escala de cuatro peldaños de Rasante (spec 030b, decisión 0033): un solo lenguaje para valorar.
// Cada valoración (nota, lo habitual, cielo, fauna, fila de días) se traduce a un nivel 1-4 y una palabra.

export type Nivel = 1 | 2 | 3 | 4;

export interface Peldano {
  nivel: Nivel;
  palabra: string;
}

const NOTA: Record<Nivel, string> = { 4: "Excelente", 3: "Buena", 2: "Regular", 1: "Floja" };
const CIELO: Record<Nivel, string> = { 4: "Muy bien", 3: "Bien", 2: "Regular", 1: "Mal" };
const FAUNA: Record<Nivel, string> = { 4: "Mucha fauna", 3: "Bastante fauna", 2: "Poca fauna", 1: "Muy poca fauna" };
const DIAS: Record<Nivel, string> = { 4: "Mucho", 3: "Bastante", 2: "Poco", 1: "Nada" };

/** Nota de luz (0-10) y nota fija de noche: ≥ 8, ≥ 6,5, ≥ 4,5. */
export function escalaNota(nota: number): Peldano {
  const nivel: Nivel = nota >= 8 ? 4 : nota >= 6.5 ? 3 : nota >= 4.5 ? 2 : 1;
  return { nivel, palabra: NOTA[nivel] };
}

/** Lo habitual: porcentaje de días buenos del mes. ≥ 60, ≥ 40, ≥ 20. */
export function escalaHabitual(porcentaje: number): Peldano {
  const nivel: Nivel = porcentaje >= 60 ? 4 : porcentaje >= 40 ? 3 : porcentaje >= 20 ? 2 : 1;
  return { nivel, palabra: NOTA[nivel] };
}

/** Cielo de «La Vía Láctea aquí»: la valoración ya viene en cuatro. */
export function escalaCielo(nivel: Nivel): Peldano {
  return { nivel, palabra: CIELO[nivel] };
}

/** Fauna del mes en un lugar: el cuartil (1-4) del lugar entre los de su mes. */
export function escalaCuartil(cuartil: Nivel): Peldano {
  return { nivel: cuartil, palabra: FAUNA[cuartil] };
}

/** Fila de días: valor respecto al máximo de la fila (> 60 %, > 25 %, > 0, 0). */
export function escalaFilaDias(valor: number, max: number): Peldano {
  const r = max > 0 ? valor / max : 0;
  const nivel: Nivel = r > 0.6 ? 4 : r > 0.25 ? 3 : valor > 0 ? 2 : 1;
  return { nivel, palabra: DIAS[nivel] };
}

/** «Buena (3 de 4)» */
export function textoEscala(p: Peldano): string {
  return `${p.palabra} (${p.nivel} de 4)`;
}
