import { expect, test } from "@playwright/test";
import { FRASES, fraseFactor, fraseFila } from "../src/features/spots/frase";
import type { Factor, NotaMomento } from "../src/features/spots/modelo";

// Spec 031d1: la frase llana de la fila sale de una tabla fija, sin cifras y siempre igual para la misma nota.

const nota = (desglose: Factor[]): NotaMomento => ({ nota: 5, desglose, avisos: [] }) as unknown as NotaMomento;
const base: Factor = { texto: "Base: luz rasante del sol al atardecer", puntos: 3 };

test("el lienzo escaso en regular da su frase llana", () => {
  const f: Factor = {
    texto: "Lienzo escaso de nubes altas/medias (29 % sobre ti y hacia el sol)",
    puntos: 2,
    nombre: "Lienzo de nubes",
    valor: "29 %",
    estado: "regular",
  };
  expect(fraseFactor(f)).toBe("Pocas nubes altas para dar color");
  expect(fraseFila(nota([base, f]))).toBe("Pocas nubes altas para dar color");
});

test("el mismo nombre y estado con causas opuestas dan frases distintas", () => {
  const lienzo = (texto: string, estado: Factor["estado"]): Factor => ({
    texto,
    puntos: 1,
    nombre: "Lienzo de nubes",
    estado,
  });
  expect(fraseFactor(lienzo("Cielo muy cubierto por arriba de nubes altas/medias (90 %)", "regular"))).toBe(
    "Demasiadas nubes arriba",
  );
  expect(fraseFactor(lienzo("Buen lienzo de nubes altas/medias (50 %)", "bien"))).toBe("Nubes altas para dar color");
});

test("cada regla tiene 45 caracteres como mucho y ninguna cifra ni «%»", () => {
  expect(FRASES.length).toBeGreaterThan(30);
  for (const r of FRASES) {
    expect(r.frase.length, r.frase).toBeLessThanOrEqual(45);
    expect(r.frase, r.frase).not.toMatch(/[\d%]/);
  }
});

test("es determinista", () => {
  const n = nota([base, { texto: "Lluvia: 70 % de probabilidad", puntos: -2, nombre: "Lluvia", estado: "mal" }]);
  expect(fraseFila(n)).toBe(fraseFila(n));
  expect(fraseFila(n)).toBe("Lluvia probable");
});

test("sin estado se decide por los puntos", () => {
  const f = (puntos: number): Factor => ({ texto: "Aire: calima", puntos, nombre: "Aire" });
  expect(fraseFactor(f(1))).toBe("Aire limpio, colores vivos");
  expect(fraseFactor(f(0))).toBe("Algo de calima o humedad");
  expect(fraseFactor(f(-1))).toBe("Calima: colores apagados");
});

test("sin nombre, el texto hasta el primer « (» o «:» y sin cifras", () => {
  expect(fraseFactor({ texto: "Niebla probable: 80 %", puntos: -1 })).toBe("Niebla probable");
  expect(fraseFactor({ texto: "Luna casi llena (95 %): aclara el cielo", puntos: -1 })).toBe("Luna casi llena");
  expect(fraseFactor({ texto: "Nombre desconocido", puntos: 1, nombre: "Otro" })).toBe("Nombre desconocido");
});

test("sin nombre ni texto útil, cadena vacía", () => {
  expect(fraseFactor({ texto: "80 %", puntos: -1 })).toBe("");
  expect(fraseFila(nota([base]))).toBe("");
});
