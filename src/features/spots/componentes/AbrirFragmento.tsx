"use client";
// Con JavaScript: al cargar o cambiar el fragmento (#d<d>-<m>), abre el <details> del día que lo contiene, centra la
// tarjeta y pone el veredicto de la cabecera en ese momento («Atardecer de mañana»). Sin JavaScript lo hace el
// navegador (spec 027a) y el veredicto sigue en lo mejor de hoy.
import { useEffect } from "react";

function veredicto(tarjeta: HTMLElement) {
  const caja = document.querySelector<HTMLElement>("[data-veredicto]");
  const titulo = tarjeta.dataset.vTitulo;
  const cifra = tarjeta.querySelector(".cifra");
  if (!caja || !titulo || !cifra) return;
  if (original === null) original = caja.innerHTML;
  const poner = (k: string, texto: string | undefined) => {
    const el = caja.querySelector<HTMLElement>(`[data-v="${k}"]`);
    if (el) el.textContent = texto ?? "";
  };
  const nueva = cifra.cloneNode(true) as HTMLElement;
  nueva.classList.replace("cifra-tarjeta", "cifra-veredicto");
  caja.querySelector('[data-v="cifra"]')?.replaceChildren(nueva);
  poner("kicker", "Seleccionado");
  poner("titulo", titulo);
  const hora = tarjeta.dataset.vHora;
  const mejor = caja.querySelector<HTMLElement>('[data-v="mejor"]');
  if (mejor) {
    mejor.replaceChildren();
    if (hora) {
      const span = document.createElement("span");
      span.className = "hora";
      span.textContent = hora;
      mejor.append("Mejor momento ", span);
    }
  }
  poner("prevision", tarjeta.dataset.vPrevision);
  const lista = caja.querySelector('[data-v="motivos"]');
  lista?.replaceChildren(
    ...(tarjeta.dataset.vMotivos ?? "")
      .split("|")
      .filter(Boolean)
      .map((m) => Object.assign(document.createElement("li"), { textContent: m })),
  );
}

// Lo que el servidor puso en la caja, guardado la primera vez para poder volver a ello.
let original: string | null = null;

function restablecer() {
  const caja = document.querySelector<HTMLElement>("[data-veredicto]");
  if (!caja || original === null) return;
  caja.innerHTML = original;
}

export default function AbrirFragmento() {
  useEffect(() => {
    function abrir() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const destino = id ? document.getElementById(id) : null;
      const dia = destino?.closest("details");
      if (!destino || !dia) {
        // el fragmento ya no es una tarjeta (o se quitó): el veredicto vuelve a lo mejor de hoy
        restablecer();
        return;
      }
      if (!dia.open) dia.open = true;
      veredicto(destino);
      destino.scrollIntoView({ block: "start" });
    }
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => {
      window.removeEventListener("hashchange", abrir);
      original = null;
    };
  }, []);
  return null;
}
