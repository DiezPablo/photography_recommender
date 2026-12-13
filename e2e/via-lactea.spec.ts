// Vía Láctea desde aquí (spec 029b): el cálculo (funciones puras, astronomía real) y la página sin JavaScript.
import { expect, test } from "@playwright/test";
import { Body, Illumination } from "astronomy-engine";
import { posicion } from "../src/features/alinear/calculo";
import { posicionNucleo } from "../src/features/alinear/via";
import { cupula, valorar } from "../src/features/vialactea/cielo";
import { leerVia } from "../src/features/vialactea/consulta";
import { buscarOscuro } from "../src/features/vialactea/oscuro";
import { colorDe, detalle, noche, noches } from "../src/features/vialactea/noches";
import { readFileSync } from "node:fs";
import { type DocPoblaciones, bortleEstimado, brillo, cieloDelPunto } from "../src/features/vialactea/estimacion";
import { calendario, fraseNubes, fraseVentana, mejoresVentanas } from "../src/features/vialactea/resumen";

const MADRID = { lat: 40.4168, lon: -3.7038 };
const PALMA = { lat: 28.45528, lon: -17.84341 };
const OVIEDO = { lat: 43.3614, lon: -5.8593 };

/** noche (fecha de la tarde) con la luna más nueva o más llena de un mes */
function fasePorMes(lat: number, lon: number, desde: string, dias: number, nueva: boolean) {
  const fs = noches(lat, lon, desde, dias).map((n) => ({
    f: n.fecha,
    i: Illumination(Body.Moon, new Date(`${n.fecha}T23:00:00Z`)).phase_fraction,
  }));
  return fs.reduce((m, x) => ((nueva ? x.i < m.i : x.i > m.i) ? x : m)).f;
}

test("Madrid en julio de 2027: la noche de luna nueva es buena y la de luna llena, nada", () => {
  const nueva = fasePorMes(MADRID.lat, MADRID.lon, "2027-07-01", 31, true);
  const llena = fasePorMes(MADRID.lat, MADRID.lon, "2027-07-01", 31, false);
  expect(noche(MADRID.lat, MADRID.lon, nueva).clase).toBe("buena");
  expect(noche(MADRID.lat, MADRID.lon, llena).clase).toBe("nada");
});

test("Madrid: ninguna noche de diciembre tiene minutos útiles, y en las útiles los extremos cumplen", () => {
  for (const n of noches(MADRID.lat, MADRID.lon, "2027-12-01", 31)) expect(n.minutos).toBe(0);
  const n = noche(MADRID.lat, MADRID.lon, fasePorMes(MADRID.lat, MADRID.lon, "2027-07-01", 31, true));
  expect(n.tramos.length).toBeGreaterThan(0);
  for (const x of n.tramos)
    for (const t of [x.ini, x.fin]) {
      // ±2 min: dentro de los extremos se cumple todo; justo fuera, deja de cumplirse algo
      for (const dentro of [new Date(t.getTime() + (t === x.ini ? 120e3 : -120e3))]) {
        expect(posicionNucleo(MADRID.lat, MADRID.lon, dentro).alt).toBeGreaterThanOrEqual(9.9);
        expect(posicion("sol", MADRID.lat, MADRID.lon, dentro).alt).toBeLessThanOrEqual(-17.9);
      }
    }
});

test("en un año, La Palma tiene más noches buenas que Oviedo", () => {
  const buenas = (p: { lat: number; lon: number }) =>
    noches(p.lat, p.lon, "2027-01-01", 365).filter((n) => n.clase === "buena").length;
  expect(buenas(PALMA)).toBeGreaterThan(buenas(OVIEDO));
});

test("los 365 días de un punto se calculan en menos de 3 s (holgura para CI; en local, ~0,3 s)", () => {
  const t = performance.now();
  noches(MADRID.lat, MADRID.lon, "2027-01-01", 365);
  expect(performance.now() - t).toBeLessThan(3000);
});

const MODELO = {
  exponente: 2.5,
  km_max: 150,
  hab_km2: 15000,
  k: 0.05,
  fondo: 0,
  cortes: [0.06, 0.19, 0.33, 1, 3, 5.2, 15.6, 46.8],
};
const doc = (puntos: [number, number, number][], modelo = MODELO): DocPoblaciones => ({ modelo, puntos });

test("la estimación da lo mismo que Python en los casos compartidos", () => {
  const casos = JSON.parse(readFileSync("tests/fixtures/cielo_estimacion_casos.json", "utf-8"));
  const d = doc(casos.puntos, casos.modelo);
  expect(casos.casos.length).toBeGreaterThan(0);
  for (const c of casos.casos) {
    expect(brillo(d, c.lat, c.lon)).toBeCloseTo(c.s, 4);
    expect(bortleEstimado(d, c.lat, c.lon)).toBe(c.bortle);
  }
});

test("estimación y cúpula de un punto en menos de 50 ms con 6 000 núcleos", () => {
  const puntos: [number, number, number][] = Array.from({ length: 6000 }, (_, i) => [
    36 + ((i * 7919) % 800) / 100,
    -9 + ((i * 104729) % 1300) / 100,
    1000 + ((i * 31) % 50000),
  ]);
  const d = doc(puntos);
  const t = performance.now();
  const b = bortleEstimado(d, 40, -4);
  cupula((la, lo) => bortleEstimado(d, la, lo), 40, -4, b);
  expect(performance.now() - t).toBeLessThan(50);
});

test("el nivel sale del Bortle, la cúpula baja uno y el relieve al sur tapa el núcleo", () => {
  const e = { origen: "", lat: 40, lon: -4, bortleEn: null, horizonte: null, conSpot: false };
  const nivel = (b: number) => valorar({ ...e, bortle: b }).nivel;
  expect([2, 3, 4, 6].map(nivel)).toEqual(["muy bien", "bien", "regular", "mal"]);
  // una ciudad de ≈ Bortle 8 a 35 km al sur baja un nivel; a 90 km no (la zona sin otros núcleos es Bortle 1-2)
  const ciudad = (km: number) => doc([[40 - km / 111.195, -4, 3_000_000]], { ...MODELO, k: 0.01, fondo: 0.05 });
  const cerca = ciudad(35);
  const bEn = (d: DocPoblaciones) => (la: number, lo: number) => bortleEstimado(d, la, lo);
  expect(cupula(bEn(cerca), 40, -4)?.bortle).toBeGreaterThanOrEqual(8);
  expect(valorar({ ...e, bortle: 2, bortleEn: bEn(cerca) }).nivel).toBe("bien");
  const lejos = ciudad(90);
  expect(cupula(bEn(lejos), 40, -4)).toBeNull();
  expect(valorar({ ...e, bortle: 2, bortleEn: bEn(lejos) }).nivel).toBe("muy bien");
  // un horizonte de 25° al sur
  const hz = { angulos: Array.from({ length: 180 }, (_, i) => (i * 2 >= 140 && i * 2 <= 220 ? 250 : 0)) };
  const v = valorar({ ...e, bortle: 2, horizonte: hz, conSpot: true });
  expect(v.nivel).toBe("mal");
  expect(v.motivos.map((m) => m.texto).join(" ")).toContain("el relieve tapa el núcleo");
});

test("de dónde sale el Bortle: el spot, el spot a ≤ 15 km, la estimación o nada", () => {
  const d = doc([[40.1, -4, 200_000]]);
  const est = bortleEstimado(d, 40, -4);
  const spot = { nombre: "Cumbre", bortle: 2 };
  const base = { doc: d, lat: 40, lon: -4, spot: null, cercano: null };
  // el punto es el spot: manda su Bortle aunque la estimación diga otro
  expect(est).not.toBe(2);
  expect(cieloDelPunto({ ...base, spot })).toMatchObject({
    bortle: 2,
    origen: expect.stringContaining("en este spot"),
  });
  // spot a 5 km: manda su Bortle
  expect(cieloDelPunto({ ...base, cercano: { spot, km: 5 } })).toMatchObject({
    bortle: 2,
    origen: expect.stringContaining("a 5 km"),
  });
  // sin spot cerca: la estimación
  expect(cieloDelPunto(base)).toEqual({ bortle: est, origen: expect.stringContaining("no una medición") });
  // sin fichero ni spot: nada; sin fichero y con spot cercano: el spot
  expect(cieloDelPunto({ ...base, doc: null }).bortle).toBeNull();
  expect(cieloDelPunto({ ...base, doc: null, cercano: { spot, km: 9 } }).bortle).toBe(2);
});

test("cielo más oscuro cerca: el spot de Bortle ≤ 3 más cercano y su rumbo; sin ninguno, nada", () => {
  const spots = [
    { id: "a", nombre: "Ciudad", lat: 40.5, lon: -3.7, bortle: 7 },
    { id: "b", nombre: "Sierra lejana", lat: 41.5, lon: -3.7, bortle: 2 },
    { id: "c", nombre: "Páramo", lat: 40.9, lon: -3.7, bortle: 3 },
    { id: "d", nombre: "Muy lejos", lat: 28.4, lon: -17.8, bortle: 1 },
  ];
  const o = buscarOscuro(spots, 40.4, -3.7)!;
  expect(o.spot.id).toBe("c");
  expect(o.hacia).toBe("norte");
  expect(Math.round(o.km)).toBe(56);
  expect(buscarOscuro(spots, 37, -5)).toBeNull();
});

test("sin poblaciones la valoración funciona (sin cúpula) y sin ningún dato dice que no sabe", () => {
  const e = { origen: "", lat: 40, lon: -4, bortleEn: null, horizonte: null, conSpot: false };
  expect(valorar({ ...e, bortle: 3 }).nivel).toBe("bien");
  const sin = valorar({ ...e, bortle: null });
  expect(sin.nivel).toBeNull();
  expect(sin.motivos[0].texto).toMatch(/No sabemos/);
});

test("sin noches verdes salen las rachas amarillas con «regular»", () => {
  const m = calendario(PALMA.lat, PALMA.lon, "2027-01-15", "regular");
  const v = mejoresVentanas(m);
  expect(v.length).toBeGreaterThan(0);
  for (const x of v) expect(x.color).toBe("amarillo");
  expect(fraseVentana(v[0], "regular", "Atlantic/Canary")).toMatch(/, regular$/);
});

test("el color mezcla noche y sitio", () => {
  expect(colorDe("buena", "bien")).toBe("verde");
  expect(colorDe("buena", "regular")).toBe("amarillo");
  expect(colorDe("buena", "mal")).toBe("gris");
  expect(colorDe("corta", "muy bien")).toBe("amarillo");
  expect(colorDe("nada", "muy bien")).toBe("gris");
  expect(colorDe("buena", null)).toBe("verde");
});

test("las ventanas salen por fecha, con la frase y las horas de la noche central; las nubes, a décimas", () => {
  const m = calendario(PALMA.lat, PALMA.lon, "2027-01-15", "muy bien");
  const v = mejoresVentanas(m);
  expect(v.length).toBeGreaterThan(0);
  expect(v.length).toBeLessThanOrEqual(3);
  expect(v.map((x) => x.inicio)).toEqual([...v.map((x) => x.inicio)].sort());
  const frase = fraseVentana(v[0], "muy bien", "Atlantic/Canary");
  expect(frase).toMatch(
    /^Del \d+ (al \d+ de [a-z]+|de [a-z]+ al \d+ de [a-z]+), de \d+:[0-5]0 a \d+:[0-5]0, muy bien$/,
  );
  expect(fraseNubes(68, 5)).toBe("7 de cada 10 noches de junio suelen estar despejadas");
  expect(fraseNubes(null, 5)).toBeNull();
});

test("el detalle de una noche da aparición, máximo, fin y luna", () => {
  const f = fasePorMes(PALMA.lat, PALMA.lon, "2027-06-01", 30, true);
  const d = detalle(PALMA.lat, PALMA.lon, f, "Atlantic/Canary");
  expect(d.cerrada).not.toBeNull();
  expect(d.aparece!.t.getTime()).toBeLessThan(d.maximo!.t.getTime());
  expect(d.maximo!.t.getTime()).toBeLessThan(d.deja!.t.getTime());
  expect(d.maximo!.alt).toBeGreaterThan(15);
  expect(d.luna).toMatch(/no molesta/);
});

test("leerVia: punto, fuera de España y noche", () => {
  expect(leerVia({ punto: "28.45, -17.84", noche: "2027-06-04" })).toMatchObject({ lat: 28.45, noche: "2027-06-04" });
  expect(leerVia({ punto: "48.85, 2.29" }).error).toMatch(/España/);
  expect(leerVia({}).error).toBeNull();
});

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("sin punto: el formulario y los ejemplos", async ({ page }) => {
    await page.goto("/luz/via-lactea");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Desde dónde?");
    await expect(page.getByLabel(/Dónde estás/)).toBeVisible();
    // sin punto, nada más: ni frase ni calendario
    await expect(page.locator("#via-frase")).toHaveCount(0);
    await expect(page.locator(".via-calendario")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Fuencaliente/ })).toBeVisible();
    // los ejemplos van arriba, antes del formulario
    const ejemplo = await page.getByRole("link", { name: /Fuencaliente/ }).boundingBox();
    const campo = await page.getByLabel(/Dónde estás/).boundingBox();
    expect(ejemplo!.y).toBeLessThan(campo!.y);
  });

  test("los 7 días de una semana caben sin desplazamiento horizontal en 390 px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/luz/via-lactea?punto=28.45528,-17.84341");
    await page.locator(".via-calendario > summary").click();
    const r = page.locator(".noches-rejilla").first();
    const { sw, cw } = await r.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
    const horizontal = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(horizontal).toBe(true);
  });

  test("Noche: luna, esta noche, herramientas y próximas noches", async ({ page }) => {
    await page.goto("/luz/noche");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Noche");
    await expect(page.locator(".entradilla")).toContainText(/Luna al \d+ %/);
    await expect(page.getByRole("link", { name: /Vía Láctea desde aquí/ })).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /Sobre un objeto/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Próximas noches señaladas" })).toBeVisible();
  });

  test("fuera de España: aviso", async ({ page }) => {
    await page.goto("/luz/via-lactea?punto=48.85,2.29");
    await expect(page.getByRole("alert")).toContainText("no está en España");
  });

  test("ejemplo de Fuencaliente: frase, dibujo, cielo, otras noches, objeto y calendario plegado", async ({
    page,
  }, info) => {
    await page.goto("/luz/via-lactea?punto=28.45528,-17.84341");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("La Vía Láctea desde 28,46 N · 17,84 O");
    const frase = page.locator("#via-frase");
    await expect(frase).toHaveText(
      /^El núcleo se ve (solo un rato )?la noche del \w+ \d+ de \w+, de \d+:[0-5]0 a \d+:[0-5]0.*mirando al \w+ \(\d+°\) a \d+° de altura; lo mejor, a las \d+:[0-5]0\./,
    );
    // el dibujo dice lo mismo que la frase y tiene los tres puntos con su hora
    const dibujo = page.locator("svg.via-dibujo");
    await expect(dibujo).toHaveAttribute("aria-label", (await frase.textContent())!);
    await expect(dibujo).toHaveAttribute("role", "img");
    await expect(dibujo.locator("circle")).toHaveCount(3);
    // tres puntos; si lo mejor coincide con el final (misma hora y sitio) la hora se pinta una vez
    expect(await dibujo.locator("text.via-hora").count()).toBeGreaterThanOrEqual(2);
    // la luna y la noche cerrada
    await expect(page.locator(".via-pie")).toContainText("Luna:");
    await expect(page.locator(".via-pie")).toContainText("Noche cerrada de");
    // el cielo va aparte, después de la respuesta
    await expect(page.getByRole("heading", { name: "Cómo se ve aquí" })).toBeVisible();
    const yFrase = (await frase.boundingBox())!.y;
    expect((await page.getByRole("heading", { name: "Cómo se ve aquí" }).boundingBox())!.y).toBeGreaterThan(yFrase);
    // otras noches buenas: ocho filas con día, ventana, rumbo y altura
    await expect(page.getByRole("heading", { name: "Otras noches buenas" })).toBeVisible();
    await expect(page.locator(".via-otras li")).toHaveCount(8);
    await expect(page.locator(".via-fila").first()).toContainText(/\d+:[0-5]0–\d+:[0-5]0/);
    await page.getByRole("link", { name: "Ver más noches" }).click();
    await expect(page).toHaveURL(/mas=16/);
    await expect(page.locator(".via-otras li")).toHaveCount(16);
    // el calendario, plegado, con la noche mostrada marcada
    const calendario = page.locator("details.via-calendario");
    await expect(calendario).not.toHaveAttribute("open", "");
    await page.screenshot({ path: `capturas/via-lactea-${info.project.name}.png`, fullPage: true });
    await calendario.locator(":scope > summary").click();
    await expect(calendario.getByRole("heading", { name: "Los próximos doce meses" })).toBeVisible();
    await expect(calendario.locator(".noche-marcada").first()).toHaveAttribute("aria-label", /la noche mostrada/);
    // sin caracteres ✓ ~ ✗ – como símbolo: iconos con aria-label en cada casilla
    const html = await page.locator(".noches-rejilla").first().innerHTML();
    expect(html).not.toMatch(/[✓✗]/);
    const celda = page.locator(".noches-rejilla [role=listitem]").first();
    await expect(celda).toHaveAttribute("aria-label", /de .*: /);
    await expect(celda.locator("svg")).toHaveCount(1);
    await expect(page.locator(".noches-resto summary")).toHaveText("Ver los 12 meses");
    // una noche del calendario: la frase habla de esa noche y el pie de la luna se queda
    await page.locator(".noches-rejilla a.noche-buena").first().click();
    await expect(page).toHaveURL(/noche=\d{4}-\d{2}-\d{2}/);
    await expect(page.locator("#via-frase")).toContainText(/la noche del \w+ \d+ de \w+/);
    await expect(page.locator(".via-pie")).toContainText("Luna:");
    await expect(page.getByRole("link", { name: "‹ Noche anterior" })).toBeVisible();
    await expect(page.getByRole("link", { name: "La próxima noche buena" })).toBeVisible();
    // «Sobre un objeto desde aquí» abre alinear con el punto y astro=via
    const href = await page.getByRole("link", { name: /Sobre un objeto desde aquí/ }).getAttribute("href");
    expect(href).toContain("astro=via");
    expect(href).toContain("punto=");
  });

  test("el Bortle dice su procedencia: el spot (atlas) o la estimación propia; sin llamadas a Open-Meteo", async ({
    page,
  }, info) => {
    const llamadas: string[] = [];
    page.on("request", (r) => {
      if (/open-meteo/i.test(r.url())) llamadas.push(r.url());
    });
    // un spot del catálogo: su Bortle del atlas
    await page.goto("/luz/via-lactea?punto=28.45528,-17.84341");
    await expect(page.getByText(/Cielo ≈ Bortle \d \(atlas de D\. Lorenz, en este spot\)/)).toBeVisible();
    // un punto sin spot a ≤ 15 km: la estimación, dicha como tal
    await page.goto("/luz/via-lactea?punto=41.4,-0.4");
    await expect(
      page.getByText(/Cielo ≈ Bortle \d \(estimación propia a partir de la población cercana, no una medición\)/),
    ).toBeVisible();
    await page.screenshot({ path: `capturas/via-lactea-estimacion-${info.project.name}.png`, fullPage: true });
    expect(llamadas).toEqual([]);
  });

  test("Madrid contesta aunque su cielo sea «mal» y enlaza al oscuro más cerca", async ({ page }) => {
    await page.goto("/luz/via-lactea?punto=40.4168,-3.7038");
    await expect(page.locator("#via-frase")).toHaveText(
      /^El núcleo se ve (solo un rato )?la noche del \w+ \d+ de \w+, de \d+:[0-5]0 a \d+:[0-5]0.*mirando al \w+ \(\d+°\) a \d+° de altura; lo mejor, a las \d+:[0-5]0\./,
    );
    await expect(page.locator(".via-nivel")).toContainText("Se ve mal");
    await expect(page.getByText("Cielo más oscuro cerca:")).toBeVisible();
    const oscuro = page.locator("p", { hasText: "Cielo más oscuro cerca:" }).getByRole("link");
    // el cielo no decide el cuándo: la noche mostrada no sale gris en el calendario
    await page.locator(".via-calendario > summary").click();
    await expect(page.locator(".noche-marcada").first()).not.toHaveClass(/noche-nada/);
    await expect(oscuro).toHaveAttribute("href", /\/luz\/via-lactea\?punto=.*&spot=/);
  });

  test("una noche de diciembre sin núcleo lo dice y enseña la próxima buena", async ({ page }) => {
    await page.goto("/luz/via-lactea?punto=40.4168,-3.7038&noche=2026-12-20");
    await expect(page.locator(".via-aviso")).toContainText("El 20 de diciembre el núcleo no se ve de noche desde aquí");
    await expect(page.locator("#via-frase")).toContainText("domingo 4 de abril");
    await expect(page.locator("svg.via-dibujo")).toBeVisible();
  });

  test("una noche de luna llena: «la luna lo tapa»", async ({ page }) => {
    await page.goto("/luz/via-lactea?punto=40.4168,-3.7038&noche=2027-03-28");
    await expect(page.locator(".via-aviso")).toContainText("Esa noche la luna (60 %) lo tapa");
  });

  test("con la ubicación guardada y sin punto, contesta para ella y lo dice", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "rasante_cerca", value: "40.4,-3.7", url: baseURL! }]);
    await page.goto("/luz/via-lactea");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("La Vía Láctea desde 40,40 N · 3,70 O");
    await expect(page.locator(".via-origen")).toContainText("Desde tu ubicación aproximada");
    await expect(page.locator("#via-frase")).toContainText("El núcleo se ve");
    await page.getByRole("link", { name: "Cambiar" }).click();
    await expect(page).toHaveURL(/cambiar=1/);
    await expect(page.getByLabel(/Dónde estás/)).toBeVisible();
  });
});

test("la ficha de un spot y la vista Noche enlazan a la página con el punto", async ({ page }) => {
  // desde 030f la vista de Noche del día ya no la enlaza: está en la sección Noche
  await page.goto("/luz/noche");
  await expect(page.locator('#contenido a[href="/luz/via-lactea"]').first()).toBeVisible();
  await page.goto("/luz/dia/0/astro");
  const spot = await page.locator('#contenido a[href^="/luz/spot/"]').first().getAttribute("href");
  await page.goto(spot!);
  const enlace = page.getByRole("link", { name: "Vía Láctea desde aquí", exact: true });
  await expect(enlace).toHaveAttribute("href", /^\/luz\/via-lactea\?punto=-?[\d.]+,-?[\d.]+&spot=/);
  await enlace.click();
  await expect(page.getByRole("heading", { name: "Cómo se ve aquí" })).toBeVisible();
});

test("con JavaScript aparecen el mapa y «Usar mi ubicación»", async ({ page }) => {
  await page.goto("/luz/via-lactea");
  await expect(page.getByRole("button", { name: "⌖ Usar mi ubicación" })).toBeVisible();
  await expect(page.locator(".via-mapa .leaflet-container, .via-mapa.leaflet-container")).toBeVisible();
});
