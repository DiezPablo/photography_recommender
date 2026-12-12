// Marcadores comunes de todos los mapas (decisión 0037): numerado (nota de la escala), hueco (sin previsión),
// punto (un lugar, una salida) y elegido (anillo de foco). Los estilos están en `estilos/06-mapa.css`.
import type { DivIcon } from "leaflet";
import type { Nivel } from "@/features/escala";
import type { Leaflet } from "@/ui/mapa/useMapaBase";
import { escaparHtml as esc } from "@/ui/mapa/useMapaBase";

/** Lado del marcador numerado: 28 px en las listas, 30 solo (ficha). */
export const LADO_NUMERADO = 26;

interface Comun {
  /** `data-<atributo>` para localizarlo (en las listas, el id de la fila) */
  clave?: { atributo: string; valor: string };
}

function atributo(c: Comun): string {
  return c.clave ? ` data-${c.clave.atributo}="${esc(c.clave.valor)}"` : "";
}

function icono(L: Leaflet, html: string, lado: number): DivIcon {
  return L.divIcon({ className: "", html, iconSize: [lado, lado], iconAnchor: [lado / 2, lado / 2] });
}

/** Círculo con el número de su fila; el peldaño de la escala da el color. Sin nivel, neutro. */
export function iconoNumerado(L: Leaflet, o: Comun & { numero?: number | string; nivel: Nivel | null }): DivIcon {
  const clase = o.nivel ? `n-${o.nivel}` : "neutro";
  return icono(
    L,
    `<div${atributo(o)} class="marcador ${clase}" style="width:${LADO_NUMERADO}px;height:${LADO_NUMERADO}px">${o.numero ?? ""}</div>`,
    LADO_NUMERADO,
  );
}

/** Marcador hueco, en contorno: un sitio sin nota (sin previsión). */
export function iconoHueco(L: Leaflet, o: Comun = {}): DivIcon {
  return icono(
    L,
    `<div${atributo(o)} class="marcador hueco" style="width:${LADO_NUMERADO}px;height:${LADO_NUMERADO}px"></div>`,
    LADO_NUMERADO,
  );
}

/** Punto de 12 px con el borde del color del texto: un lugar con nombre, una salida de ruta, tu ubicación. */
export function iconoPunto(L: Leaflet, o: Comun & { nivel?: Nivel | null } = {}): DivIcon {
  const clase = o.nivel ? `n-${o.nivel}` : "neutro";
  return icono(L, `<div${atributo(o)} class="marcador punto ${clase}"></div>`, 12);
}

/** El punto elegido (p. ej. el de la Vía Láctea): un punto con un anillo de 3 px del color de foco. */
export function iconoElegido(L: Leaflet, o: Comun = {}): DivIcon {
  return icono(L, `<div${atributo(o)} class="marcador punto elegido"></div>`, 20);
}
