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

export default function AbrirFragmento() {
  useEffect(() => {
    function abrir() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const destino = document.getElementById(id);
      const dia = destino?.closest("details");
      if (!destino || !dia) return;
      if (!dia.open) dia.open = true;
      veredicto(destino);
      destino.scrollIntoView({ block: "start" });
    }
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);
  return null;
}
