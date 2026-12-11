import Link from "next/link";
import { IconoFlecha } from "@/ui/Iconos";

/** Enlace-bloque con icono, título y una línea (las secciones de Noche y de Más). */
export default function TarjetaSeccion({
  href,
  icono,
  titulo,
  children,
}: {
  href: string;
  icono: React.ReactNode;
  titulo: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={href} className="tarjeta-seccion">
      <span className="tarjeta-seccion-icono" aria-hidden="true">
        {icono}
      </span>
      <span className="tarjeta-seccion-txt">
        <b>{titulo}</b>
        {children && <small>{children}</small>}
      </span>
      <span className="tarjeta-seccion-flecha" aria-hidden="true">
        <IconoFlecha />
      </span>
    </Link>
  );
}
