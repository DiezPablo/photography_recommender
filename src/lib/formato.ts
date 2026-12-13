// Cifras para el texto que ve el usuario: coma decimal española (T10). El JSON publicado sigue con punto.

/** Número con `decimales` fijos y coma: dec(0.05, 2) → «0,05». */
export function dec(x: number, decimales = 1): string {
  return x.toFixed(decimales).replace(".", ",");
}

/** Número tal cual viene, con coma si es decimal: coma(5.2) → «5,2». */
export function coma(x: number | string): string {
  return String(x).replace(".", ",");
}

/** Nombre con mayúscula inicial al mostrarlo («la Platjola» → «La Platjola»); el dato no se toca (L6). */
export function mayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase("es-ES") + texto.slice(1);
}

/** Texto de un dato publicado con punto decimal («AOD 0.05», «0.9 %») pasado a coma, solo para mostrarlo (T10). */
export function comaTexto(texto: string): string {
  // no toca millares («4.000»: tres cifras tras el punto) ni versiones («1.2.3»)
  return texto.replace(/(?<![\d.])(\d{1,2})\.(\d{1,2})(?![\d.])/g, "$1,$2");
}
