// La frase llana de la fila del ranking (spec 031d1): sale del factor que más pesa, con una tabla fija (sin IA).
// Los porcentajes y demás cifras siguen en «Por qué esta nota» de la ficha.
import { comaTexto } from "@/lib/formato";
import { calificacion, type Factor, motivos, type NotaMomento } from "@/features/spots/modelo";

type Estado = NonNullable<Factor["estado"]>;

interface Regla {
  nombre: string;
  /** prefijo de `texto`: solo donde un mismo nombre y estado tienen causas opuestas */
  empieza?: string;
  /** "*": cualquier estado */
  estado: Estado | "*";
  frase: string;
}

/** Reglas ordenadas: la primera que encaja gana. Todas ≤ 45 caracteres y sin cifras. */
export const FRASES: Regla[] = [
  { nombre: "Lienzo de nubes", empieza: "Buen lienzo", estado: "*", frase: "Nubes altas para dar color" },
  { nombre: "Lienzo de nubes", empieza: "Lienzo escaso", estado: "mal", frase: "Casi sin nubes que se tiñan" },
  { nombre: "Lienzo de nubes", empieza: "Lienzo escaso", estado: "*", frase: "Pocas nubes altas para dar color" },
  { nombre: "Lienzo de nubes", empieza: "Cielo muy cubierto", estado: "mal", frase: "Cielo tapado por arriba" },
  { nombre: "Lienzo de nubes", empieza: "Cielo muy cubierto", estado: "*", frase: "Demasiadas nubes arriba" },
  {
    nombre: "Lienzo de nubes",
    empieza: "Cielo casi sin",
    estado: "*",
    frase: "Cielo limpio, sin nubes que se tiñan",
  },
  { nombre: "Camino del sol", estado: "bien", frase: "El sol llega sin nubes delante" },
  { nombre: "Camino del sol", estado: "regular", frase: "Algunas nubes tapan el sol al final" },
  { nombre: "Camino del sol", estado: "mal", frase: "Nubes en el horizonte tapan el sol" },
  { nombre: "Nubes bajas", estado: "bien", frase: "Sin nubes bajas encima" },
  { nombre: "Nubes bajas", estado: "regular", frase: "Algunas nubes bajas tapan el cielo" },
  { nombre: "Nubes bajas", estado: "mal", frase: "Nubes bajas tapan el cielo" },
  { nombre: "Aire", estado: "bien", frase: "Aire limpio, colores vivos" },
  { nombre: "Aire", estado: "regular", frase: "Algo de calima o humedad" },
  { nombre: "Aire", estado: "mal", frase: "Calima: colores apagados" },
  { nombre: "Lluvia", estado: "bien", frase: "Sin lluvia prevista" },
  { nombre: "Lluvia", estado: "regular", frase: "Puede llover" },
  { nombre: "Lluvia", estado: "mal", frase: "Lluvia probable" },
  { nombre: "Visibilidad", estado: "bien", frase: "Buena visibilidad" },
  { nombre: "Visibilidad", estado: "regular", frase: "Algo de bruma" },
  { nombre: "Visibilidad", estado: "mal", frase: "Niebla o bruma en el sitio" },
  { nombre: "Relieve", estado: "bien", frase: "Horizonte despejado hacia el sol" },
  { nombre: "Relieve", estado: "regular", frase: "Una montaña quita algo de luz" },
  { nombre: "Relieve", estado: "mal", frase: "Una montaña tapa el sol" },
  { nombre: "Nubes en la ventana", estado: "bien", frase: "Noche despejada" },
  { nombre: "Nubes en la ventana", estado: "regular", frase: "Algunas nubes de noche" },
  { nombre: "Nubes en la ventana", estado: "mal", frase: "Noche nublada" },
  { nombre: "Luz de la luna en esa ventana", estado: "bien", frase: "Sin luna" },
  { nombre: "Luz de la luna en esa ventana", estado: "regular", frase: "Algo de luna" },
  { nombre: "Luz de la luna en esa ventana", estado: "mal", frase: "La luna aclara el cielo" },
  { nombre: "Luna", estado: "bien", frase: "Sin luna" },
  { nombre: "Luna", estado: "regular", frase: "Algo de luna" },
  { nombre: "Luna", estado: "mal", frase: "La luna aclara el cielo" },
  { nombre: "Transparencia", estado: "bien", frase: "Aire transparente" },
  { nombre: "Transparencia", estado: "regular", frase: "Algo de bruma o humedad" },
  { nombre: "Transparencia", estado: "mal", frase: "Aire turbio" },
  { nombre: "Contaminación lumínica", estado: "bien", frase: "Cielo oscuro" },
  { nombre: "Contaminación lumínica", estado: "regular", frase: "Algo de contaminación lumínica" },
  { nombre: "Contaminación lumínica", estado: "mal", frase: "Mucha contaminación lumínica" },
  { nombre: "Cúpula de luz", estado: "bien", frase: "Sin ciudades que alumbren" },
  { nombre: "Cúpula de luz", estado: "regular", frase: "Una ciudad alumbra el horizonte" },
  { nombre: "Cúpula de luz", estado: "mal", frase: "Una ciudad grande alumbra el cielo" },
  { nombre: "Rachas", estado: "bien", frase: "Poco viento" },
  { nombre: "Rachas", estado: "regular", frase: "Rachas de viento" },
  { nombre: "Rachas", estado: "mal", frase: "Viento fuerte" },
  { nombre: "Vía Láctea", estado: "bien", frase: "Horas de Vía Láctea sin luna" },
  { nombre: "Vía Láctea", estado: "regular", frase: "Poco rato de Vía Láctea sin luna" },
  { nombre: "Vía Láctea", estado: "mal", frase: "Casi sin Vía Láctea sin luna" },
];

function estadoDe(f: Factor): Estado {
  if (f.estado) return f.estado;
  return f.puntos >= 0.5 ? "bien" : f.puntos <= -0.5 ? "mal" : "regular";
}

/** El texto del factor hasta el primer « (» o «:», sin cifras. */
function textoLlano(texto: string): string {
  const corte = texto.search(/ \(|:/);
  const base = (corte >= 0 ? texto.slice(0, corte) : texto).trim();
  const cifra = base.search(/[\d%]/);
  return (cifra >= 0 ? base.slice(0, cifra) : base).trim();
}

function frase(f: Factor): string {
  if (f.nombre) {
    const nombre = f.nombre;
    const de = FRASES.filter((r) => r.nombre === nombre && (!r.empieza || f.texto.startsWith(r.empieza)));
    if (de.length) {
      const estado = estadoDe(f);
      const r =
        de.find((x) => x.estado === estado) ??
        de.find((x) => x.estado === "*") ??
        de.find((x) => x.estado === "regular") ??
        de[0];
      return r.frase;
    }
  }
  return textoLlano(f.texto);
}

/**
 * Frase corta y sin cifras del factor que más pesa de la nota; "" si no hay nada útil que decir. En una nota «Floja»
 * el motivo es el factor que más la baja (no un punto a favor que la deja en 3,4 igualmente; 032j).
 */
export function fraseFila(n: NotaMomento): string {
  let f = motivos(n, 1)[0];
  if (calificacion(n.nota).clase === "n-1") {
    const peor = [...n.desglose.slice(1)].sort((a, b) => a.puntos - b.puntos)[0];
    if (peor && peor.puntos < 0) f = { ...peor, texto: comaTexto(peor.texto) };
  }
  return f ? frase(f) : "";
}

/** Igual, sobre un factor suelto (para las pruebas). */
export function fraseFactor(f: Factor): string {
  return frase(f);
}
