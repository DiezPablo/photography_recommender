// La consulta de /luz/via-lactea (spec 029b): `punto=lat,lon[&spot=<id>][&noche=AAAA-MM-DD]`. Puro.
import { enEspana, leerPunto } from "@/features/alinear/alinear";

type Params = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim();

export interface ConsultaVia {
  punto: string;
  lat: number | null;
  lon: number | null;
  spot: string;
  noche: string | null;
  error: string | null;
}

export const EJEMPLOS = [
  { nombre: "El faro de Fuencaliente (La Palma, Bortle 2)", punto: "28.45528, -17.84341" },
  { nombre: "Un sitio regular cerca de Madrid (Navacerrada)", punto: "40.7, -4.0" },
];

export function leerVia(q: Params): ConsultaVia {
  const punto = uno(q.punto);
  const noche = /^\d{4}-\d{2}-\d{2}$/.test(uno(q.noche)) && !isNaN(Date.parse(uno(q.noche))) ? uno(q.noche) : null;
  const base = { punto, lat: null, lon: null, spot: uno(q.spot).slice(0, 120), noche, error: null };
  if (!punto) return base;
  const p = leerPunto(punto);
  if (!p)
    return { ...base, error: "No entiendo las coordenadas. Pégalas como «28.4553, -17.8434» (latitud, longitud)." };
  if (!enEspana(p.lat, p.lon)) return { ...base, error: "Ese punto no está en España: solo sabemos calcularlo aquí." };
  return { ...base, lat: p.lat, lon: p.lon };
}

export const urlVia = (c: { lat: number; lon: number; spot?: string; noche?: string }) => {
  const q = new URLSearchParams({ punto: `${c.lat.toFixed(4)}, ${c.lon.toFixed(4)}` });
  if (c.spot) q.set("spot", c.spot);
  if (c.noche) q.set("noche", c.noche);
  return `/luz/via-lactea?${q.toString()}`;
};
