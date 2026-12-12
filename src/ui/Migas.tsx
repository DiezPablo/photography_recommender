// Migas (spec 031a): «Luz › Hoy › Boira del valle del Ebro». La entrada y la pestaña son enlaces; la página actual, no.
// Sustituyen al rótulo suelto de las fichas y hacen de «subir» (el atrás del navegador vuelve al mismo estado).
import Link from "next/link";

export interface Miga {
  texto: string;
  href?: string;
}

export default function Migas({ items }: { items: Miga[] }) {
  return (
    <nav className="migas" aria-label="Estás en">
      <ol>
        {items.map((m, i) => (
          <li key={`${i}-${m.texto}`}>
            {m.href && i < items.length - 1 ? (
              <Link href={m.href}>{m.texto}</Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined}>{m.texto}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
