"use client";
// Tema (spec 030a): Automático · Claro · Oscuro · Rojo (noche de campo). Un <details> con cuatro radios.
// Sin JS, el CSS aplica el tema marcado en la página actual con :root:has(.tema input[value=…]:checked), sin
// recordarlo. Con JS se guarda en localStorage("tema") y el script del <head> (SCRIPT_TEMA) lo pone en
// data-tema antes de pintar, sin parpadeo.
import { useEffect } from "react";
import { useAlmacen, escribirAlmacen } from "@/lib/almacen";

const TEMAS = [
  { valor: "auto", texto: "Automático" },
  { valor: "claro", texto: "Claro" },
  { valor: "oscuro", texto: "Oscuro" },
  { valor: "rojo", texto: "Rojo (noche de campo)" },
] as const;

/** Pone `theme-color` según el tema (`#000000` con el rojo; con los demás, el de cada esquema de color). */
const PONER_COLOR = `function(t){var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){var e=m[i];if(e.dataset.orig===undefined)e.dataset.orig=e.getAttribute("content")||"";e.setAttribute("content",t==="rojo"?"#000000":e.dataset.orig)}}`;

export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("tema");if(t==="claro"||t==="oscuro"||t==="rojo"){document.documentElement.dataset.tema=t;(${PONER_COLOR})(t)}}catch(e){}})()`;

function aplicar(tema: string) {
  const html = document.documentElement;
  if (tema === "claro" || tema === "oscuro" || tema === "rojo") html.dataset.tema = tema;
  else delete html.dataset.tema;
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    if (m.dataset.orig === undefined) m.dataset.orig = m.content;
    m.content = tema === "rojo" ? "#000000" : m.dataset.orig;
  }
  window.dispatchEvent(new Event("tema")); // los mapas repintan sus capas
}

export default function Tema() {
  const guardado = useAlmacen("tema");
  const tema = guardado === "claro" || guardado === "oscuro" || guardado === "rojo" ? guardado : "auto";
  useEffect(() => aplicar(tema), [tema]);
  return (
    <details className="tema">
      <summary aria-label="Tema de color" title="Tema de color">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" />
        </svg>
      </summary>
      <fieldset>
        <legend>Tema</legend>
        {TEMAS.map((t) => (
          <label key={t.valor}>
            <input
              type="radio"
              name="tema"
              value={t.valor}
              checked={tema === t.valor}
              onChange={() => escribirAlmacen("tema", t.valor === "auto" ? null : t.valor)}
            />
            {t.texto}
          </label>
        ))}
      </fieldset>
    </details>
  );
}
