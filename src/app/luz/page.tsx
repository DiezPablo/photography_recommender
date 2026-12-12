// Respaldo: /luz lo redirige el proxy al momento que toca (spec 027a); si el proxy no actúa, el atardecer de hoy.
import VistaDia from "@/features/spots/componentes/VistaDia";

// «hoy / mañana» y el aviso de previsión vieja dependen de la hora: se regenera cada media hora
export const revalidate = 1800;

export default function Inicio() {
  return <VistaDia d={0} filtro="atardecer" />;
}
