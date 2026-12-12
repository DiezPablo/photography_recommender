// La consulta de /luz/via-lactea (spec 029b): `punto=lat,lon[&spot=<id>][&noche=AAAA-MM-DD]`. Puro.
import { enEspana, leerPunto } from "@/features/alinear/alinear";
import { leerCerca } from "@/lib/zona";

type Params = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim();

export interface ConsultaVia {
  punto: string;
  lat: number | null;
  lon: number | null;
  spot: string;
  noche: string | null;
  /** cuántas «otras noches buenas» (8, 16, 24 o 32) */
  mas: number;
  /** pide el selector de punto con la respuesta debajo */
  cambiar: boolean;
  /** el punto sale de la ubicación guardada (cookie `rasante_cerca`), no de la URL */
  deCookie: boolean;
  error: string | null;
}

export const EJEMPLOS = [
  { nombre: "El faro de Fuencaliente (La Palma, Bortle 2)", punto: "28.45528, -17.84341" },
  { nombre: "Un sitio regular cerca de Madrid (Navacerrada)", punto: "40.7, -4.0" },
];

export function leerVia(q: Params): ConsultaVia {
  const punto = uno(q.punto);
  const noche = /^\d{4}-\d{2}-\d{2}$/.test(uno(q.noche)) && !isNaN(Date.parse(uno(q.noche))) ? uno(q.noche) : null;
  const mas = Math.min(32, Math.max(8, Math.round((Number(uno(q.mas)) || 8) / 8) * 8));
  const cambiar = uno(q.cambiar) === "1";
  const base = {
    punto,
    lat: null,
    lon: null,
    spot: uno(q.spot).slice(0, 120),
    noche,
    mas,
    cambiar,
    deCookie: false,
    error: null,
  };
  if (!punto) return base;
  const p = leerPunto(punto);
  if (!p)
    return { ...base, error: "No entiendo las coordenadas. Pégalas como «28.4553, -17.8434» (latitud, longitud)." };
  if (!enEspana(p.lat, p.lon)) return { ...base, error: "Ese punto no está en España: solo sabemos calcularlo aquí." };
  return { ...base, lat: p.lat, lon: p.lon };
}

/** Sin `punto` en la URL, el de la ubicación guardada (cookie `rasante_cerca`, 1 decimal), si la hay. */
export function conUbicacionGuardada(c: ConsultaVia, cookie: string | undefined): ConsultaVia {
  if (c.punto || c.error) return c;
  const p = leerCerca(cookie);
  if (!p || !enEspana(p.lat, p.lon)) return c;
  return { ...c, punto: `${p.lat.toFixed(1)}, ${p.lon.toFixed(1)}`, lat: p.lat, lon: p.lon, deCookie: true };
}

export const urlVia = (c: { lat: number; lon: number; spot?: string; noche?: string; mas?: number }) => {
  const q = new URLSearchParams({ punto: `${c.lat.toFixed(4)}, ${c.lon.toFixed(4)}` });
  if (c.spot) q.set("spot", c.spot);
  if (c.noche) q.set("noche", c.noche);
  if (c.mas && c.mas > 8) q.set("mas", String(c.mas));
  return `/luz/via-lactea?${q.toString()}`;
};
