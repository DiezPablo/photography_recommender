// Las URLs antiguas de /fauna (spec 030j): la carta pasó a /fauna/carta y la herramienta de cliente a /fauna/aqui.
import { MESES } from "@/lib/fechas";

type Q = Record<string, string | string[] | undefined>;
const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// parámetros de la carta (antes en /fauna): llevan a /fauna/carta
const DE_LA_CARTA = ["especie", "celda", "mes", "fecha", "c", "z", "sin"];

/** Las URLs antiguas de /fauna llevan a su sitio; devuelve null si la URL es de la lista. */
export function redireccion(q: Q): string | null {
  const modo = un(q.modo);
  const resto = (quitar: string[]) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(q)) if (!quitar.includes(k) && un(v) !== undefined) p.set(k, un(v)!);
    return p;
  };
  if (modo === "donde") {
    const p = new URLSearchParams();
    const k = un(q.k);
    if (k && /^\d+$/.test(k)) p.set("especie", k);
    const mes = Number(un(q.mes));
    if (un(q.mes) !== undefined && Number.isInteger(mes) && mes >= 0 && mes < 12) p.set("mes", MESES[mes]);
    return p.size ? `/fauna/carta?${p}` : "/fauna/carta";
  }
  if (modo === "finde") {
    // un punto (?lat=&lon=) pasa a «cerca de mí»; si no, la lista del finde
    const lat = Number(un(q.lat));
    const lon = Number(un(q.lon));
    if (un(q.lat) && un(q.lon) && Number.isFinite(lat) && Number.isFinite(lon))
      return `/fauna?cuando=finde&cerca=${lat.toFixed(2)},${lon.toFixed(2)}`;
    return "/fauna?cuando=finde";
  }
  if (modo === "aqui" || q.lat !== undefined || q.zona !== undefined) {
    const p = resto(["modo"]);
    return p.size ? `/fauna/aqui?${p}` : "/fauna/aqui";
  }
  if (DE_LA_CARTA.some((k) => q[k] !== undefined)) {
    const p = resto([]);
    return `/fauna/carta?${p}`;
  }
  return null;
}
