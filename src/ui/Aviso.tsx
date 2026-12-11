import { IconoAviso, IconoInfo, IconoProtegido } from "@/ui/Iconos";

export type TipoAviso = "atencion" | "protegido" | "info";

const ICONO = { atencion: IconoAviso, protegido: IconoProtegido, info: IconoInfo };
const NOMBRE = { atencion: "Atención", protegido: "Protegido", info: "Nota" };

/** Borde izquierdo de 3 px + icono por tipo (triángulo, hoja en escudo, «i»). El tipo también va en texto oculto. */
export default function Aviso({ tipo = "info", children }: { tipo?: TipoAviso; children: React.ReactNode }) {
  const Icono = ICONO[tipo];
  return (
    <div className={`aviso-caja aviso-${tipo}`} role="note">
      <span className="aviso-icono">
        <Icono />
      </span>
      <div className="aviso-texto">
        <span className="sr">{NOMBRE[tipo]}: </span>
        {children}
      </div>
    </div>
  );
}
