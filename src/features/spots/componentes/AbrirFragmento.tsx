"use client";
// Con JavaScript: al cargar o cambiar el fragmento (#d<d>-<m>), abre el <details> del día que lo contiene y
// centra la tarjeta. Sin JavaScript lo hace el navegador (spec 027a).
import { useEffect } from "react";

export default function AbrirFragmento() {
  useEffect(() => {
    function abrir() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const destino = document.getElementById(id);
      const dia = destino?.closest("details");
      if (!destino || !dia) return;
      if (!dia.open) dia.open = true;
      destino.scrollIntoView({ block: "start" });
    }
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);
  return null;
}
