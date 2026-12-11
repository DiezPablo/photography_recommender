// Envoltorio de los mapas de lista (spec 030d): en móvil, después de la lista y plegable (`<details>` abierto,
// funciona sin JavaScript); desde 1000 px el rótulo se oculta y el mapa queda siempre a la vista.
export default function MapaPlegable({ children, titulo = "Mapa" }: { children: React.ReactNode; titulo?: string }) {
  return (
    <details className="mapa-plegable" open>
      <summary>{titulo}</summary>
      {children}
    </details>
  );
}
