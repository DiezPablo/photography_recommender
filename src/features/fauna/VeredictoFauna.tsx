// Cabecera de las fichas de fauna (spec 030j): el mismo veredicto que Luz (`.veredicto`), con la escala de fauna (o
// ninguna, en un fenómeno) en lugar de la nota. Servidor.
import type { ReactNode } from "react";
import type { Peldano } from "@/features/escala";
import Escala from "@/ui/Escala";

export default function VeredictoFauna({
  rotulo,
  nombre,
  peldano,
  kicker,
  titulo,
  detalle,
  children,
}: {
  rotulo: ReactNode;
  nombre: string;
  peldano?: Peldano;
  /** «Ahora» */
  kicker: string;
  /** la frase del veredicto */
  titulo: string;
  detalle?: string | null;
  children?: ReactNode;
}) {
  return (
    <header className="veredicto veredicto-fauna">
      <p className="rotulo">{rotulo}</p>
      <div className="veredicto-nombre">
        <h1>{nombre}</h1>
      </div>
      <div className="veredicto-caja">
        {peldano && <Escala peldano={peldano} />}
        <div className="veredicto-texto">
          <small className="rotulo">{kicker}</small>
          <b>{titulo}</b>
          {detalle && <small>{detalle}</small>}
        </div>
      </div>
      {children}
    </header>
  );
}
