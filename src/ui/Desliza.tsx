"use client";
// Filas que se desplazan en horizontal (spec 032d): lleva el elemento activo a la vista al cargar y quita la
// máscara del lado que ya llegó al final (`data-desliza`). Sin JavaScript la fila sigue desplazándose y conserva
// la máscara fija a la derecha (`.desliza`, en 12-diseno.css).
import { usePathname } from "next/navigation";
import { useEffect } from "react";

function estado(el: HTMLElement) {
  const max = el.scrollWidth - el.clientWidth;
  const ini = el.scrollLeft > 1;
  const fin = el.scrollLeft < max - 1;
  el.dataset.desliza = ini && fin ? "medio" : ini ? "fin" : fin ? "inicio" : "ninguno";
}

function centrarActivo(el: HTMLElement) {
  const a = el.querySelector<HTMLElement>("[aria-current], .activo");
  if (!a || el.scrollWidth <= el.clientWidth + 1) return;
  const c = el.getBoundingClientRect();
  const r = a.getBoundingClientRect();
  el.scrollLeft += r.left - c.left - (c.width - r.width) / 2;
}

export default function Desliza() {
  const ruta = usePathname();
  useEffect(() => {
    const filas = () => [...document.querySelectorAll<HTMLElement>(".desliza")];
    const raf = requestAnimationFrame(() => {
      for (const el of filas()) {
        centrarActivo(el);
        estado(el);
      }
    });
    const alMover = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.classList.contains("desliza")) estado(e.target);
    };
    const alCambiarTamano = () => filas().forEach(estado);
    document.addEventListener("scroll", alMover, { capture: true, passive: true });
    window.addEventListener("resize", alCambiarTamano);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("scroll", alMover, { capture: true });
      window.removeEventListener("resize", alCambiarTamano);
    };
  }, [ruta]);
  return null;
}
