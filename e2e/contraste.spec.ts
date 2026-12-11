import { expect, test } from "@playwright/test";

// Spec 030a: contraste de los tokens de color en los tres temas (docs/diseno/sistema.md).

const FONDOS = ["--fondo", "--superficie", "--superficie-2"];
const PARES: { tokens: string[]; minimo: number }[] = [
  { tokens: ["--texto", "--texto-2", "--texto-3"], minimo: 4.5 },
  { tokens: ["--nivel-4", "--nivel-3", "--nivel-2", "--nivel-1"], minimo: 4.5 },
  { tokens: ["--estado-bien", "--estado-regular", "--estado-mal"], minimo: 4.5 },
  { tokens: ["--fauna", "--aviso"], minimo: 4.5 },
  { tokens: ["--borde-control", "--sol", "--luna", "--vl", "--foco"], minimo: 3 },
];

function luminancia([r, g, b]: number[]) {
  const c = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a: number[], b: number[]) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

for (const tema of ["claro", "oscuro", "rojo"]) {
  test(`contraste de los tokens en el tema ${tema}`, async ({ page }) => {
    await page.goto("/fuentes");
    const colores = await page.evaluate(
      ({ tema, tokens }) => {
        document.documentElement.dataset.tema = tema;
        const sonda = document.createElement("span");
        document.body.append(sonda);
        const salida: Record<string, number[]> = {};
        for (const t of tokens) {
          sonda.style.color = `var(${t})`;
          salida[t] = (getComputedStyle(sonda).color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        }
        sonda.remove();
        return salida;
      },
      { tema, tokens: [...FONDOS, ...PARES.flatMap((p) => p.tokens)] },
    );
    const fallos: string[] = [];
    for (const { tokens, minimo } of PARES)
      for (const t of tokens)
        for (const f of FONDOS) {
          const c = contraste(colores[t], colores[f]);
          if (c < minimo) fallos.push(`${t} sobre ${f}: ${c.toFixed(2)} < ${minimo}`);
        }
    expect(fallos).toEqual([]);
  });
}
