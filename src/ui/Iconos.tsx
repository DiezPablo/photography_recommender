// Iconos SVG en línea (sin librerías): heredan el color del texto.
import type { Filtro } from "@/features/spots/modelo";

type P = { size?: number; titulo?: string };

function Svg({ size = 18, titulo, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={titulo ? "img" : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconoAmanecer = (p: P) => (
  <Svg {...p}>
    <path d="M12 3v4M5.6 8.6l1.4 1.4M18.4 8.6 17 10M3 16h2M19 16h2M7 16a5 5 0 0 1 10 0M2 20h20M9 5l3-2 3 2" />
  </Svg>
);
export const IconoAtardecer = (p: P) => (
  <Svg {...p}>
    <path d="M12 9V3M5.6 8.6l1.4 1.4M18.4 8.6 17 10M3 16h2M19 16h2M7 16a5 5 0 0 1 10 0M2 20h20M9 6l3 3 3-3" />
  </Svg>
);
export const IconoNoche = (p: P) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    <path d="M17 3v3M15.5 4.5h3" />
  </Svg>
);
export const IconoNiebla = (p: P) => (
  <Svg {...p}>
    <path d="M4 9h12M7 13h13M3 17h11M8 21h10M17 5a3 3 0 0 0-5.6-1.5" />
  </Svg>
);
export const IconoTodo = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
);
export const IconoSol = IconoTodo;
export const IconoLuna = (p: P) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Svg>
);
export const IconoLunaLlena = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="10" r="5.5" />
    <path d="M2 20h20M6 17h12" />
  </Svg>
);
export const IconoClaro = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
  </Svg>
);
export const IconoOscuro = IconoLuna;
export const IconoOjoRojo = (p: P) => (
  <Svg {...p}>
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
    <circle cx="12" cy="12" r="2.5" fill="currentColor" />
  </Svg>
);
export const IconoUbicacion = (p: P) => (
  <Svg {...p}>
    <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" />
    <circle cx="12" cy="9" r="2.5" />
  </Svg>
);
export const IconoRuta = (p: P) => (
  <Svg {...p}>
    <path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    <path d="M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" />
  </Svg>
);
/** Una hoja de mapa con su cuadrícula: la carta. */
export const IconoCarta = (p: P) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="1" />
    <path d="M4 10h16M4 15h16M10 4v16M15 4v16" />
  </Svg>
);
export const IconoCalendario = (p: P) => (
  <Svg {...p}>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </Svg>
);
export const IconoPajaro = (p: P) => (
  <Svg {...p}>
    <path d="M3 13c3 0 5-1 7-4 1.5-2.3 4-3 6-2l3-1-1.5 3c.5 4-2.5 8-7.5 8H6" />
    <path d="M9 17l-2 3M12 17l1 3" />
    <circle cx="16" cy="8.5" r=".6" fill="currentColor" />
  </Svg>
);
export const IconoPrismaticos = (p: P) => (
  <Svg {...p}>
    <circle cx="7" cy="15" r="3.5" />
    <circle cx="17" cy="15" r="3.5" />
    <path d="M10.5 15h3M5 12l1.5-6h3l1 6M19 12l-1.5-6h-3l-1 6" />
  </Svg>
);
export const IconoMochila = (p: P) => (
  <Svg {...p}>
    <path d="M7 8a5 5 0 0 1 10 0v12H7z" />
    <path d="M10 4.5V3h4v1.5M9 13h6v4H9z" />
  </Svg>
);
export const IconoCamara = (p: P) => (
  <Svg {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Svg>
);
export const IconoInfo = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.5v.5" />
  </Svg>
);
export const IconoFlecha = (p: P) => (
  <Svg {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);

export const IconoBrujula = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" />
  </Svg>
);
export const IconoCoche = (p: P) => (
  <Svg {...p}>
    <path d="M4 16V11l2-5h9l3 5h2v5" />
    <path d="M4 11h16" />
    <circle cx="7.5" cy="16.5" r="1.8" />
    <circle cx="16.5" cy="16.5" r="1.8" />
  </Svg>
);
export const IconoAvion = (p: P) => (
  <Svg {...p}>
    <path d="M10.5 3.5 12 3l1.5.5v6l7 4v2l-7-2v4.5l2 1.5v1.5l-3.5-1-3.5 1V19.5l2-1.5V13l-7 2v-2l7-4z" />
  </Svg>
);
export const IconoMarcador = (p: P) => (
  <Svg {...p}>
    <path d="M7 3.5h10v17l-5-3.5-5 3.5z" />
  </Svg>
);
export const IconoManada = (p: P) => (
  <Svg {...p}>
    <path d="M3 17c2-4 4-4 6 0M9 17c2-4 4-4 6 0M15 17c2-4 4-4 6 0" />
    <path d="M2 20h20" />
  </Svg>
);
export const IconoLibro = (p: P) => (
  <Svg {...p}>
    <path d="M4 5.5c3-1.5 5.5-1.5 8 0v14c-2.5-1.5-5-1.5-8 0zM12 5.5c2.5-1.5 5-1.5 8 0v14c-3-1.5-5.5-1.5-8 0z" />
  </Svg>
);
export const IconoHuella = (p: P) => (
  <Svg {...p}>
    <ellipse cx="12" cy="15.5" rx="4" ry="3.5" />
    <circle cx="6.5" cy="9.5" r="1.6" />
    <circle cx="10" cy="6.5" r="1.6" />
    <circle cx="14" cy="6.5" r="1.6" />
    <circle cx="17.5" cy="9.5" r="1.6" />
  </Svg>
);

/** Sol rasante sobre el horizonte. */
export function IconoMomento({ momento, size }: { momento: Filtro; size?: number }) {
  switch (momento) {
    case "amanecer":
      return <IconoAmanecer size={size} />;
    case "atardecer":
      return <IconoAtardecer size={size} />;
    case "astro":
      return <IconoNoche size={size} />;
    case "niebla":
      return <IconoNiebla size={size} />;
    case "luna":
      return <IconoLunaLlena size={size} />;
    default:
      return <IconoTodo size={size} />;
  }
}

/** Sol rasante sobre el horizonte. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 16a7 7 0 0 1 14 0Z" fill="var(--sol)" />
      <path d="M1 16h22M4 19.5h16" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/* ✓ / ~ / ✗ de «Por qué esta nota» (spec 027d): tres formas distintas, se distinguen sin color */
export const IconoBien = (p: P) => (
  <Svg size={16} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7" />
  </Svg>
);
export const IconoRegular = (p: P) => (
  <Svg size={16} {...p}>
    <path d="M4 12c2-4 4-4 8 0s6 4 8 0" />
  </Svg>
);
export const IconoMal = (p: P) => (
  <Svg size={16} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

/* Spec 030b: estado «sin noche útil» (–), avisos, secciones y tema */
export const IconoNada = (p: P) => (
  <Svg size={16} {...p}>
    <path d="M6 12h12" />
  </Svg>
);
/** Triángulo de atención. */
export const IconoAviso = (p: P) => (
  <Svg {...p}>
    <path d="M12 4 2.5 20h19z" />
    <path d="M12 10v4.5M12 17.2v.3" />
  </Svg>
);
/** Hoja dentro de un escudo (especie o lugar protegido). */
export const IconoProtegido = (p: P) => (
  <Svg {...p}>
    <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z" />
    <path d="M8.5 15.5c0-4 3-6 7-6 0 4-2 7-7 6zM8.5 15.5l3.5-3.5" />
  </Svg>
);
/** Tres puntos: «Más». */
export const IconoMas = (p: P) => (
  <Svg {...p}>
    <circle cx="5.5" cy="12" r="1.3" fill="currentColor" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    <circle cx="18.5" cy="12" r="1.3" fill="currentColor" />
  </Svg>
);
/** Luna con estrellas: la sección Noche. */
export const IconoNocheSeccion = (p: P) => (
  <Svg {...p}>
    <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
    <path d="M16 3v3M14.5 4.5h3M20 8.5v2M19 9.5h2" />
  </Svg>
);
/** Casa: Inicio de la barra común (spec 031a). */
export const IconoInicio = (p: P) => (
  <Svg {...p}>
    <path d="M4 11.5 12 4l8 7.5V20H4z" />
    <path d="M10 20v-5h4v5" />
  </Svg>
);
/** Lupa: «Ir a un sitio». */
export const IconoLupa = (p: P) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Svg>
);
/** Medio círculo: el tema. */
export const IconoTema = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor" />
  </Svg>
);

// Categorías de eventos de naturaleza (calendarios): forma propia además del color.
export const IconoFlora = (p: P) => (
  <Svg {...p}>
    <path d="M12 12a3 3 0 1 0 0-.01M12 9c0-3 1-5 3-6 1 3 0 5-3 6ZM15 12c3 0 5 1 6 3-3 1-5 0-6-3ZM12 15c0 3-1 5-3 6-1-3 0-5 3-6ZM9 12c-3 0-5-1-6-3 3-1 5 0 6 3Z" />
  </Svg>
);
export const IconoOtono = (p: P) => (
  <Svg {...p}>
    <path d="M12 21V10M12 10c-5 0-8-3-8-7 5 0 8 2 8 7ZM12 14c4 0 7-2 8-6-5 0-8 2-8 6Z" />
  </Svg>
);
export const IconoPaisaje = (p: P) => (
  <Svg {...p}>
    <path d="M2 20 9 7l4 7 3-4 6 10ZM16 5.5a1.5 1.5 0 1 0 0-.01" />
  </Svg>
);
export const IconoAgua = (p: P) => (
  <Svg {...p}>
    <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z" />
  </Svg>
);
export const IconoNieve = (p: P) => (
  <Svg {...p}>
    <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
  </Svg>
);
