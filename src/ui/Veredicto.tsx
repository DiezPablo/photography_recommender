// Cabecera de ficha (spec 030h): tipo y provincia, nombre (con miniatura) y una caja con la cifra, el momento, el
// mejor momento y tres motivos. Sin foto de fondo: la foto, si hay, va en miniatura al lado del nombre.
// Los elementos `data-v` los cambia AbrirFragmento al entrar por #d<d>-<m> (con JavaScript).
import type { ReactNode } from "react";
import { mayuscula } from "@/lib/formato";
import Cifra from "@/ui/Cifra";

export default function Veredicto({
  rotulo,
  nombre,
  miniatura,
  nota,
  kicker = "Lo mejor de hoy",
  titulo,
  hora,
  etiquetaHora = "Mejor momento",
  prevision,
  motivos = [],
  vacio,
}: {
  rotulo: string;
  nombre: string;
  /** decorativa (`alt` vacío): el nombre ya está al lado; el crédito de Commons va visible bajo la foto */
  miniatura?: { src: string; credito?: { autor: string; licencia: string; enlace: string } } | null;
  nota?: number;
  kicker?: string;
  /** «Atardecer de hoy» */
  titulo?: string;
  /** «Mejor momento 18:02–18:40» o la hora del sol */
  hora?: string | null;
  /** «Mejor momento», o «Hora» si solo se conoce la del sol */
  etiquetaHora?: string;
  prevision?: string | null;
  motivos?: string[];
  /** sin nota (sitio sin previsión, spot sin hoy): la frase que dice qué hacer */
  vacio?: ReactNode;
}) {
  return (
    <header className="veredicto">
      <p className="rotulo">{rotulo}</p>
      <div className="veredicto-nombre">
        <h1>{mayuscula(nombre)}</h1>
        {miniatura && (
          <figure className="veredicto-foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={miniatura.src} alt="" width={72} height={72} fetchPriority="high" />
          </figure>
        )}
      </div>
      {miniatura?.credito && (
        <p className="veredicto-credito">
          Foto:{" "}
          <a href={miniatura.credito.enlace} target="_blank" rel="noopener">
            {miniatura.credito.autor}
          </a>{" "}
          · {miniatura.credito.licencia || "ver licencia"}
        </p>
      )}
      {nota !== undefined && titulo ? (
        <div className="veredicto-caja" data-veredicto>
          <span data-v="cifra">
            <Cifra nota={nota} variante="veredicto" />
          </span>
          <div className="veredicto-texto">
            <small className="rotulo" data-v="kicker">
              {kicker}
            </small>
            <b data-v="titulo">{titulo}</b>
            <p className="veredicto-hora" data-v="mejor">
              {hora ? (
                <>
                  {etiquetaHora} <span className="hora">{hora}</span>
                </>
              ) : null}
            </p>
            {prevision && <small data-v="prevision">{prevision}</small>}
            <ul data-v="motivos">
              {motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="veredicto-vacio">{vacio}</p>
      )}
    </header>
  );
}
