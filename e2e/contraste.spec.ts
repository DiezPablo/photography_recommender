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

// Spec 032e (T7): el texto del pico de la barra anual sobre cada categoría y el chip de foto sobre su velo, en los tres temas.
for (const tema of ["claro", "oscuro", "rojo"]) {
  test(`contraste del pico y del chip de foto en el tema ${tema}`, async ({ page }) => {
    await page.goto("/fuentes");
    const medidas = await page.evaluate((tema) => {
      document.documentElement.dataset.tema = tema;
      // rgb(r g b / a) o color(srgb r g b / a), con canales de 0 a 1 (los de color-mix)
      const num = (v: string) => {
        const n = (v.match(/[\d.]+/g) ?? []).map(Number);
        return v.startsWith("color(") ? [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1] : n;
      };
      const picos: Record<string, number[][]> = {};
      for (const cat of ["flora", "otono", "fauna", "paisaje", "agua", "nieve"]) {
        const caja = document.createElement("div");
        caja.className = `cat-${cat}`;
        caja.innerHTML = '<div class="barra-anual"><span class="pico">D</span></div>';
        document.body.append(caja);
        const cs = getComputedStyle(caja.querySelector(".pico")!);
        picos[cat] = [num(cs.color), num(cs.backgroundColor)];
        caja.remove();
      }
      const chip = document.createElement("span");
      chip.className = "credito";
      document.body.append(chip);
      const cs = getComputedStyle(chip);
      const resultado = { picos, chip: [num(cs.color), num(cs.backgroundColor)] };
      chip.remove();
      return resultado;
    }, tema);
    const fallos: string[] = [];
    for (const [cat, [texto, fondo]] of Object.entries(medidas.picos)) {
      const c = contraste(texto.slice(0, 3), fondo.slice(0, 3));
      if (c < 4.5) fallos.push(`pico ${cat}: ${c.toFixed(2)} < 4.5`);
    }
    const [texto, velo] = medidas.chip;
    const alfa = velo[3] ?? 1;
    for (const base of [255, 0]) {
      const fondo = velo.slice(0, 3).map((v) => v * alfa + base * (1 - alfa));
      const c = contraste(texto.slice(0, 3), fondo);
      if (c < 4.5) fallos.push(`chip sobre ${base === 255 ? "blanco" : "negro"}: ${c.toFixed(2)} < 4.5`);
    }
    expect(fallos).toEqual([]);
  });
}

// Spec 030k: la poda. Sin colores sueltos fuera de los tokens, sin alias viejos y sin variables sin definir.
test("poda: los estilos solo usan tokens definidos y ningún color suelto", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const dir = "src/estilos";
  const ficheros = readdirSync(dir).filter((f) => f.endsWith(".css"));
  const css = Object.fromEntries(
    ficheros.map((f) => [f, readFileSync(`${dir}/${f}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")]),
  );
  const todo = Object.values(css).join("\n");
  const definidas = new Set([...todo.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  // variables que pone el código en línea o una librería
  const externas = new Set(["--f", "--f-ui", "--f-mono", "--p", "--ancho-barra"]);
  const sinDefinir = new Set<string>();
  for (const m of todo.matchAll(/var\((--[\w-]+)/g))
    if (!definidas.has(m[1]) && !externas.has(m[1])) sinDefinir.add(m[1]);
  expect([...sinDefinir]).toEqual([]);
  const viejos = [
    "--acento",
    "--acento-suave",
    "--enlace",
    "--suma",
    "--resta",
    "--n-top",
    "--n-buena",
    "--n-regular",
    "--n-floja",
    "--mezcla-nota",
    "--ocre",
    "--ocre-suave",
    "--c-fauna",
    "--sombra",
  ];
  const usados = viejos.filter((v) => new RegExp(`${v}(?![\\w-])`).test(todo));
  expect(usados).toEqual([]);
  const sueltos: string[] = [];
  for (const [f, texto] of Object.entries(css)) {
    if (f === "01-tokens.css") continue;
    for (const m of texto.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)) sueltos.push(`${f}: ${m[0]}`);
  }
  expect(sueltos).toEqual([]);
});

// En el tema rojo no queda nada que no sea negro o rojo en lo que se pinta con CSS (fotos y mapas van filtrados).
for (const ruta of [
  "/",
  "/plan?ccaa=Principado+de+Asturias&cuando=octubre&dias=3",
  "/buscar?cuando=hoy&que=luz",
  "/fauna",
]) {
  test(`tema rojo: ${ruta} solo pinta en negro y rojo`, async ({ page }) => {
    await page.goto(ruta);
    await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
    const fuera = await page.evaluate(() => {
      document.documentElement.dataset.tema = "rojo";
      const malos = new Set<string>();
      const rojo = ([r, g, b]: number[]) => Math.max(g, b) <= 0.35 * r + 2;
      for (const el of document.body.querySelectorAll("*")) {
        const e = el as HTMLElement;
        if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue;
        const cs = getComputedStyle(e);
        for (const p of ["color", "backgroundColor", "borderTopColor"] as const) {
          const v = cs[p];
          const n = (v.match(/[\d.]+/g) ?? []).map(Number);
          if (n.length < 3 || n[3] === 0 || (p === "borderTopColor" && cs.borderTopWidth === "0px")) continue;
          if (!rojo(n)) malos.add(`${e.tagName.toLowerCase()}.${String(e.className).split(" ")[0]} ${p} ${v}`);
        }
      }
      return [...malos].slice(0, 15);
    });
    expect(fuera).toEqual([]);
  });
}
