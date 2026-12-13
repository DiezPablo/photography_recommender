// Pestañas de la segunda capa (spec 031a): calendario, lo habitual, por especie… dentro de cada entrada del menú.
// Son enlaces en el path (funcionan sin JavaScript); en el móvil se desplazan en horizontal.
import Link from "next/link";

export interface Pestana {
  href: string;
  texto: string;
}

export default function Pestanas({ items, activa, etiqueta }: { items: Pestana[]; activa: string; etiqueta: string }) {
  return (
    <nav className="subpestanas desliza" aria-label={etiqueta}>
      {items.map((p) => (
        <Link key={p.href} href={p.href} aria-current={p.href === activa ? "page" : undefined}>
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
