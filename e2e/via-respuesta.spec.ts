// La respuesta de /luz/via-lactea (spec 031c): la frase, sus números y los casos límite, con valores de referencia
// fijos (Madrid, La Palma y Oviedo, con «hoy» = 12-12-2026). Funciones puras, sin servidor.
import { expect, test } from "@playwright/test";
import { posicionNucleo } from "../src/features/alinear/via";
import { type Horizonte, horizonteEn } from "../src/features/vialactea/cielo";
import { type Noche, noche, noches } from "../src/features/vialactea/noches";
import {
  fraseDe,
  otrasNoches,
  proximaNoche,
  respuestaVia,
  nocheEnCurso,
  resumenDe,
  rumboPalabras,
} from "../src/features/vialactea/respuesta";
import { hora10 } from "../src/features/vialactea/resumen";
import { centroDibujo } from "../src/features/vialactea/Dibujo";
import { conUbicacionGuardada, leerVia } from "../src/features/vialactea/consulta";

const HOY = "2026-12-12";
const MADRID = { lat: 40.4168, lon: -3.7038, tz: "Europe/Madrid" };
const PALMA = { lat: 28.45528, lon: -17.84341, tz: "Atlantic/Canary" };
const OVIEDO = { lat: 43.3614, lon: -5.8593, tz: "Europe/Madrid" };
const resp = (p: typeof MADRID, fecha: string | null, hz: Horizonte | null = null) =>
  respuestaVia(p.lat, p.lon, fecha, p.tz, hz, HOY);

test("referencia: la frase de una noche de junio en Madrid, La Palma y Oviedo", () => {
  expect(resp(MADRID, "2027-06-04").frase).toBe(
    "El núcleo se ve la noche del viernes 4 de junio, de 0:20 a 4:40, mirando al sur (180°) a 21° de altura; lo mejor, a las 3:10.",
  );
  expect(resp(PALMA, "2027-06-04").frase).toBe(
    "El núcleo se ve la noche del viernes 4 de junio, de 23:10 a 5:40, mirando al sur (181°) a 33° de altura; lo mejor, a las 3:10.",
  );
  expect(resp(OVIEDO, "2027-06-04").frase).toBe(
    "El núcleo se ve la noche del viernes 4 de junio, de 0:50 a 4:30, mirando al sur (180°) a 18° de altura; lo mejor, a las 3:20.",
  );
});

test("los números de la frase coinciden con noche() y posicionNucleo(); lo mejor es el máximo dentro de la ventana", () => {
  for (const p of [MADRID, PALMA, OVIEDO]) {
    const r = resp(p, "2027-06-04");
    const n = noche(p.lat, p.lon, "2027-06-04");
    const s = r.resumen!;
    // la ventana es un tramo de noche()
    expect(n.tramos).toContainEqual(s.tramo);
    // lo mejor cae dentro de la ventana y es su altura máxima (con la tolerancia del paso de 5 min)
    expect(s.mejor.t.getTime()).toBeGreaterThanOrEqual(s.tramo.ini.getTime());
    expect(s.mejor.t.getTime()).toBeLessThanOrEqual(s.tramo.fin.getTime());
    for (let t = s.tramo.ini.getTime(); t <= s.tramo.fin.getTime(); t += 60e3)
      expect(posicionNucleo(p.lat, p.lon, new Date(t)).alt).toBeLessThanOrEqual(s.mejor.alt + 0.3);
    // sus grados son los del cálculo en ese instante
    const pos = posicionNucleo(p.lat, p.lon, s.mejor.t);
    expect(r.frase).toContain(`(${Math.round(pos.az)}°) a ${Math.round(pos.alt)}° de altura`);
    expect(r.frase).toContain(`mirando al ${rumboPalabras(pos.az)}`);
    expect(r.frase).toContain(`lo mejor, a las ${hora10(s.mejor.t, p.tz)}.`);
    // el núcleo está a 10° o más (umbral del pipeline) en los tres instantes
    for (const h of [s.ini, s.mejor, s.fin]) expect(h.alt).toBeGreaterThanOrEqual(9.5);
  }
});

test("rumbos en palabras: ocho direcciones", () => {
  expect([0, 45, 90, 140, 180, 225, 270, 330, 359].map(rumboPalabras)).toEqual([
    "norte",
    "noreste",
    "este",
    "sureste",
    "sur",
    "suroeste",
    "oeste",
    "noroeste",
    "norte",
  ]);
});

test("Madrid en diciembre sin noche: salta a la próxima noche buena (abril) y lo dice", () => {
  const r = resp(MADRID, null);
  expect(r.fecha).toBe("2027-04-04");
  expect(r.aviso).toBe(
    "De diciembre a marzo el núcleo no se ve bien de noche aquí. Te enseñamos la próxima noche buena.",
  );
  expect(r.frase).toBe(
    "El núcleo se ve la noche del domingo 4 de abril, de 4:20 a 6:20, mirando al sur (168°) a 20° de altura; lo mejor, a las 6:20.",
  );
  expect(noche(MADRID.lat, MADRID.lon, "2027-04-04").clase).toBe("buena");
  // La Palma: marzo
  expect(resp(PALMA, null).fecha).toBe("2027-03-04");
});

test("una noche pedida sin núcleo: el aviso con su día y la próxima noche buena", () => {
  const r = resp(MADRID, "2026-12-20");
  expect(r.aviso).toBe(
    "El 20 de diciembre el núcleo no se ve de noche desde aquí: está bajo el horizonte (o el relieve) durante la noche cerrada. Te enseñamos la próxima noche buena.",
  );
  expect(r.fecha).toBe("2027-04-04");
});

test("luna llena pedida: «la luna lo tapa» y la próxima noche buena", () => {
  const r = resp(MADRID, "2027-03-28");
  expect(r.aviso).toBe("Esa noche la luna (60 %) lo tapa. Te enseñamos la próxima noche buena.");
  expect(r.fecha).toBe("2027-04-04");
  expect(resp(PALMA, "2027-07-20").aviso).toMatch(/^Esa noche la luna \(95 %\) lo tapa/);
});

test("la luna que sale a mitad de noche: la ventana es la parte libre y la frase lo dice", () => {
  const r = resp(OVIEDO, "2027-05-01");
  expect(r.frase).toContain("antes de que salga la luna (5:10)");
  const s = r.resumen!;
  expect(s.luna?.tipo).toBe("antes");
  expect(hora10(s.luna!.hora, OVIEDO.tz)).toBe("5:10");
  const n = resp(PALMA, "2027-06-15");
  expect(n.frase).toContain("después de que se ponga la luna (4:50)");
});

test("noche corta: «solo un rato»", () => {
  const r = resp(OVIEDO, "2027-03-31");
  expect(r.resumen!.clase).toBe("corta");
  expect(r.frase).toContain("El núcleo se ve solo un rato la noche del miércoles 31 de marzo");
});

test("dos tramos: la ventana es la más larga y la frase menciona el otro", () => {
  const n: Noche = {
    fecha: "2027-06-04",
    minutos: 200,
    altura: 30,
    clase: "buena",
    tramos: [
      { ini: new Date("2027-06-04T21:00:00Z"), fin: new Date("2027-06-04T22:00:00Z") },
      { ini: new Date("2027-06-05T00:30:00Z"), fin: new Date("2027-06-05T02:20:00Z") },
    ],
  };
  const s = resumenDe(MADRID.lat, MADRID.lon, n)!;
  expect(s.tramo).toBe(n.tramos[1]);
  expect(s.otro).toBe(n.tramos[0]);
  expect(fraseDe(s, MADRID.tz)).toMatch(/Es el tramo más largo; hay otro, más corto, de 23:00 a 0:00\.$/);
});

test("cambio de hora: las horas salen en hora local (marzo y octubre, Península y Canarias)", () => {
  // 28-03-2027 a la 01:00 UTC: Madrid pasa de CET a CEST (2:00 → 3:00); Canarias, de WET a WEST (1:00 → 2:00)
  expect(hora10(new Date("2027-03-28T00:20:00Z"), "Europe/Madrid")).toBe("1:20");
  expect(hora10(new Date("2027-03-28T01:20:00Z"), "Europe/Madrid")).toBe("3:20");
  expect(hora10(new Date("2027-03-28T00:20:00Z"), "Atlantic/Canary")).toBe("0:20");
  expect(hora10(new Date("2027-03-28T01:20:00Z"), "Atlantic/Canary")).toBe("2:20");
  // 31-10-2027 a la 01:00 UTC: Madrid, de CEST a CET (3:00 → 2:00)
  expect(hora10(new Date("2027-10-31T00:20:00Z"), "Europe/Madrid")).toBe("2:20");
  expect(hora10(new Date("2027-10-31T01:20:00Z"), "Europe/Madrid")).toBe("2:20");
  // una ventana que cruza el cambio de marzo sale con la hora de cada lado
  const n: Noche = {
    fecha: "2027-03-27",
    minutos: 220,
    altura: 20,
    clase: "buena",
    tramos: [{ ini: new Date("2027-03-28T00:20:00Z"), fin: new Date("2027-03-28T04:00:00Z") }],
  };
  expect(fraseDe(resumenDe(MADRID.lat, MADRID.lon, n)!, "Europe/Madrid")).toContain("de 1:20 a 6:00");
  expect(fraseDe(resumenDe(PALMA.lat, PALMA.lon, n)!, "Atlantic/Canary")).toContain("de 0:20 a 5:00");
  // y la de octubre
  const o: Noche = {
    fecha: "2027-10-30",
    minutos: 300,
    altura: 20,
    clase: "buena",
    tramos: [{ ini: new Date("2027-10-30T22:00:00Z"), fin: new Date("2027-10-31T03:00:00Z") }],
  };
  expect(fraseDe(resumenDe(MADRID.lat, MADRID.lon, o)!, "Europe/Madrid")).toContain("de 0:00 a 4:00");
});

test("Canarias va una hora por detrás de la Península para el mismo instante", () => {
  const t = new Date("2027-06-05T01:00:00Z");
  expect(hora10(t, "Europe/Madrid")).toBe("3:00");
  expect(hora10(t, "Atlantic/Canary")).toBe("2:00");
});

test("con el relieve de un spot, la ventana respeta el relieve", () => {
  // 30° de relieve entre el este y el sur (azimut 90°-200°)
  const hz: Horizonte = { angulos: Array.from({ length: 180 }, (_, i) => (i * 2 >= 90 && i * 2 <= 200 ? 300 : 0)) };
  const libre = resp(PALMA, "2027-06-04");
  const con = resp(PALMA, "2027-06-04", hz);
  const s = con.resumen!;
  for (const h of [s.ini, s.mejor, s.fin]) expect(h.alt).toBeGreaterThanOrEqual(horizonteEn(hz, h.az) - 0.5);
  expect(s.tramo.ini.getTime()).toBeGreaterThan(libre.resumen!.tramo.ini.getTime());
  expect(con.frase).not.toBe(libre.frase);
});

test("ninguna noche en doce meses con un relieve muy alto", () => {
  const muro: Horizonte = { angulos: Array.from({ length: 180 }, () => 800) };
  const r = resp(MADRID, null, muro);
  expect(r.fecha).toBeNull();
  expect(r.frase).toBe("En los próximos doce meses el núcleo no supera los 10° (o el relieve) de noche desde aquí.");
});

test("la próxima noche buena: buena en 30 días, si no corta, si no la primera buena del año", () => {
  const p = (d: string) => proximaNoche(MADRID.lat, MADRID.lon, d, null)!;
  expect(p("2027-06-01").clase).toBe("buena");
  expect(p("2027-06-01").fecha >= "2027-06-01").toBe(true);
  expect(p("2026-12-12").fecha).toBe("2027-04-04");
});

test("otras noches buenas: ocho, todas buenas, en orden y tras la noche mostrada; «ver más» suma ocho", () => {
  const o = otrasNoches(MADRID.lat, MADRID.lon, "2027-06-04", 8, null);
  expect(o).toHaveLength(8);
  for (const r of o) expect(r.clase).toBe("buena");
  expect(o.map((r) => r.fecha)).toEqual([...o.map((r) => r.fecha)].sort());
  expect(o[0].fecha > "2027-06-04").toBe(true);
  const mas = otrasNoches(MADRID.lat, MADRID.lon, "2027-06-04", 16, null);
  expect(mas).toHaveLength(16);
  expect(mas.slice(0, 8).map((r) => r.fecha)).toEqual(o.map((r) => r.fecha));
  // cada fila coincide con noche()
  expect(noches(MADRID.lat, MADRID.lon, o[0].fecha, 1)[0].tramos).toContainEqual(o[0].tramo);
});

test("el centro del dibujo: el sur, salvo que algún punto caiga fuera de 100°-260°", () => {
  expect(centroDibujo([140, 170, 200])).toBe(180);
  expect(centroDibujo([95, 150, 190])).toBe(142.5);
  expect(centroDibujo([200, 250, 270])).toBe(235);
});

test("leerVia: noche, mas y cambiar; y la ubicación guardada solo si no hay punto", () => {
  const c = leerVia({ punto: "40.4, -3.7", noche: "2027-06-04", mas: "16", cambiar: "1" });
  expect(c).toMatchObject({ noche: "2027-06-04", mas: 16, cambiar: true, deCookie: false });
  expect(leerVia({ mas: "99" }).mas).toBe(32);
  expect(leerVia({ mas: "x" }).mas).toBe(8);
  const g = conUbicacionGuardada(leerVia({}), "41.5,-5.7");
  expect(g).toMatchObject({ lat: 41.5, lon: -5.7, deCookie: true });
  expect(conUbicacionGuardada(leerVia({ punto: "40.4, -3.7" }), "41.5,-5.7")).toMatchObject({
    lat: 40.4,
    deCookie: false,
  });
  expect(conUbicacionGuardada(leerVia({ punto: "48.85, 2.29" }), "41.5,-5.7").lat).toBeNull();
  expect(conUbicacionGuardada(leerVia({}), "no es un punto").lat).toBeNull();
});

test("pasada la medianoche sigue siendo la noche de ayer", () => {
  // 5-03-2027 a la 1:30 en Madrid (00:30 UTC): la noche en curso es la del 4
  expect(nocheEnCurso(new Date("2027-03-05T00:30:00Z"), -3.7)).toBe("2027-03-04");
  expect(nocheEnCurso(new Date("2027-03-05T20:00:00Z"), -3.7)).toBe("2027-03-05");
  expect(nocheEnCurso(new Date("2027-03-05T00:30:00Z"), -17.8)).toBe("2027-03-04");
});

test("luna del 95 % pedida en La Palma: la luna lo tapa y salta a la noche siguiente buena", () => {
  const r = respuestaVia(PALMA.lat, PALMA.lon, "2027-07-20", PALMA.tz, null, HOY);
  expect(r.aviso).toMatch(/^Esa noche la luna \(95 %\) lo tapa/);
  expect(r.fecha).toBe("2027-07-25");
  expect(r.frase).toContain("domingo 25 de julio");
});
