// Respaldo: /luz lo redirige el proxy al momento que toca (spec 027a); si el proxy no actúa, el atardecer de hoy.
import VistaDia from "@/features/spots/componentes/VistaDia";

export default function Inicio() {
  return <VistaDia d={0} filtro="atardecer" />;
}
