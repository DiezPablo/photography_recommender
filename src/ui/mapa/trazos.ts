// Trazos de las líneas del mapa (spec 030d): cada línea tiene un trazo propio, para que no se distinga solo por el
// color. El mapa y la leyenda leen la misma tabla.
export type Trazo = "continua" | "larga" | "punteada" | "corta";

/** `stroke-dasharray` de cada trazo (undefined = continua). Con extremos redondos, «2 6» son puntos. */
export const TRAZO_DASH: Record<Trazo, string | undefined> = {
  continua: undefined,
  larga: "14 8",
  punteada: "1 7",
  corta: "5 4",
};
