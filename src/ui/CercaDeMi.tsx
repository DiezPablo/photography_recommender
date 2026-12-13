"use client";
// «Cerca de mí» (spec 032c, decisiones 0036 y 0041): un solo botón, en la cabecera. Sin JavaScript es un enlace a /zona
// (un selector de provincia). Con JavaScript pide la ubicación,
// la guarda solo en el navegador (localStorage a 3 decimales y la cookie `rasante_cerca` a 1) y aplica la cercanía donde
// estás. Si se deniega, abre el formulario de zona. También lleva «Olvidar ubicación».
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { RADIO_DEFECTO, useFiltroCerca } from "@/features/spots/filtro";
import { useHidratado } from "@/lib/almacen";
import { abrirPanel, cerrarPanel, panelAbierto, usePanelUbicacion, versionPanel } from "@/lib/panelUbicacion";
import { PROVINCIAS, buscarProvincia } from "@/lib/provincias";
import {
  guardarUbicacion,
  leerUbicacion,
  olvidarZona,
  pedirUbicacion,
  useUbicacion,
  type Ubicacion,
} from "@/lib/ubicacion";
import { COOKIE_CERCA, leerCerca, valorCerca } from "@/lib/zona";
import { IconoUbicacion } from "@/ui/Iconos";

const cookie = (nombre: string) =>
  document.cookie
    .split("; ")
    .find((c) => c.startsWith(nombre + "="))
    ?.slice(nombre.length + 1);

/** Lo que hace «cerca de mí» según dónde estás (spec 031a). */
function useAplicar() {
  const router = useRouter();
  const { cambiarRadio, guardarOrden } = useFiltroCerca();
  return {
    /** con una ubicación nueva o ya guardada */
    cerca(ruta: string, u: Ubicacion) {
      const sola = ruta.split("?")[0].replace(/\/$/, "") || "/";
      if (sola === "/") router.refresh();
      else if (sola.startsWith("/luz/dia/") || sola === "/luz") {
        cambiarRadio(RADIO_DEFECTO);
        guardarOrden("distancia");
        if (sola === "/luz") router.push("/luz");
      } else if (sola === "/fauna") {
        const cuando = new URLSearchParams(window.location.search).get("cuando");
        router.push(`/fauna?${cuando ? `cuando=${cuando}&` : ""}cerca=${valorCerca(u)}`);
      } else if (sola === "/luz/via-lactea") router.push(`/luz/via-lactea?punto=${u.lat},${u.lon}`);
      else router.push("/");
    },
    olvidar(ruta: string) {
      olvidarZona();
      const sola = ruta.split("?")[0];
      if (sola === "/fauna") router.push("/fauna");
      else router.refresh();
    },
  };
}

/** «Tu zona»: un selector de provincia (equivale a estar en su capital), el mismo con y sin JavaScript (decisión 0041). */
export function FormularioZona({ volver }: { volver: string }) {
  const js = useHidratado();
  const aplicar = useAplicar();
  const router = useRouter();
  const enviar = (e: React.FormEvent<HTMLFormElement>) => {
    if (!js) return;
    e.preventDefault();
    const valor = String(new FormData(e.currentTarget).get("provincia") ?? "");
    const p = buscarProvincia(valor);
    if (!p) return;
    guardarUbicacion({ lat: p.lat, lon: p.lon });
    cerrarPanel();
    document.querySelector<HTMLElement>(".cabecera .cerca-boton")?.focus();
    if (volver.split("?")[0].startsWith("/luz") || ["/", "/fauna"].includes(volver.split("?")[0]))
      aplicar.cerca(volver, p);
    else router.push(volver);
  };
  return (
    <div className="formulario-zona">
      <form action="/zona" method="get" onSubmit={enviar}>
        <input type="hidden" name="volver" value={volver} />
        <label>
          <span>Provincia</span>
          <select name="provincia" className="boton" defaultValue="" required>
            <option value="">Tu provincia</option>
            {PROVINCIAS.map((p) => (
              <option key={p.nombre} value={p.nombre}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="boton">
          Usar esta zona
        </button>
      </form>
    </div>
  );
}

/** El panel de zona, en el flujo de la página (debajo de la cabecera, con los márgenes del contenido): solo existe si se
 *  abrió con «Cerca de mí». Se cierra al navegar, al elegir provincia, con Escape, con su botón y al pulsar fuera. */
export function PanelUbicacion() {
  const ruta = usePathname();
  const { estado, formulario, denegada } = usePanelUbicacion();
  const caja = useRef<HTMLDivElement>(null);
  const abierto = panelAbierto({ estado, formulario, denegada });
  const enZona = ruta === "/zona"; // la página ya es el formulario: no se duplica

  // al navegar no queda nada abierto; el foco vuelve al botón solo si estaba dentro del panel
  useEffect(() => {
    if (caja.current?.contains(document.activeElement)) botonCabecera()?.focus();
    cerrarPanel();
  }, [ruta]);

  // al abrir o cambiar de contenido: se muestra (la cabecera es fija y el panel va en el flujo) y recibe el foco, el
  // selector si hay formulario y el propio panel en «Buscando…», en el error y en «¿Cómo activarla?»
  useEffect(() => {
    if (!abierto || enZona || !caja.current) return;
    caja.current.scrollIntoView({ block: "start", behavior: "instant" }); // sin el scroll suave de la página
    (caja.current.querySelector<HTMLElement>("select") ?? caja.current).focus({ preventScroll: true });
  }, [abierto, enZona, estado, formulario, denegada]);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      cerrarPanel();
      botonCabecera()?.focus();
    };
    const fuera = (e: Event) => {
      const t = e.target as Element | null;
      if (t?.closest(".cerca-panel, .cerca-boton")) return;
      cerrarPanel();
      // el foco vuelve al botón salvo que el clic fuera ya lleve a otro control
      if (!t?.closest("a,button,input,select,summary,textarea")) botonCabecera()?.focus();
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", fuera);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("pointerdown", fuera);
    };
  }, [abierto]);

  if (!abierto || enZona) return null;
  // solo se pinta tras pulsar el botón (en el navegador): la ruta con su query
  const volver = window.location.pathname + window.location.search;
  return (
    <div className="cerca-zona">
      <div className="cerca-panel" id="panel-ubicacion" ref={caja} tabIndex={-1} role="region" aria-label="Tu zona">
        <button
          type="button"
          className="cerca-cerrar"
          aria-label="Cerrar"
          onClick={() => {
            cerrarPanel();
            botonCabecera()?.focus();
          }}
        >
          <span aria-hidden="true">✕</span>
        </button>
        {estado && (
          <p role="status" className="estado-ubic">
            {estado}
          </p>
        )}
        {formulario && <FormularioZona volver={volver} />}
        {denegada && (
          <details className="cerca-ayuda">
            <summary>¿Cómo activarla?</summary>
            <p>Permite la ubicación para esta web en los ajustes del navegador o del móvil y vuelve a pulsar.</p>
          </details>
        )}
      </div>
    </div>
  );
}

const botonCabecera = () => document.querySelector<HTMLElement>(".cabecera .cerca-boton");

export default function CercaDeMi() {
  const ruta = usePathname();
  const js = useHidratado();
  const ubic = useUbicacion();
  const aplicar = useAplicar();
  const menu = useRef<HTMLDetailsElement>(null);
  const { estado, formulario } = usePanelUbicacion();
  // marca que la página ya está hidratada (las pruebas esperan a esto antes de pulsar)
  useEffect(() => {
    document.documentElement.dataset.js = "1";
  }, []);
  // tras navegar, el menú «Cerca de mí» se cierra; también al elegir una de sus opciones (la ruta puede no cambiar)
  useEffect(() => menu.current?.removeAttribute("open"), [ruta]);

  // la provincia elegida sin JavaScript llega como cookie: se pasa también al navegador (distancias de Luz)
  useEffect(() => {
    if (leerUbicacion()) return;
    const c = leerCerca(cookie(COOKIE_CERCA));
    if (c) guardarUbicacion(c);
  }, []);

  async function pedir(e?: React.MouseEvent) {
    e?.preventDefault();
    const v = abrirPanel({ estado: "Buscando tu ubicación…" });
    const r = await pedirUbicacion();
    if (versionPanel() !== v) return; // se cerró o se cambió de página mientras tanto
    if (!r.ok) {
      abrirPanel({ estado: r.error, formulario: true, denegada: !!r.denegada });
      return;
    }
    cerrarPanel();
    aplicar.cerca(ruta, r.ubic);
  }

  if (js && ubic) {
    return (
      <div className="cerca cerca-cabecera">
        <details ref={menu} className="cerca-menu">
          <summary className="boton cerca-boton">
            <IconoUbicacion size={18} />
            <span>Cerca de mí</span>
          </summary>
          <div className="cerca-lista" onClick={() => menu.current?.removeAttribute("open")}>
            <button type="button" onClick={() => aplicar.cerca(ruta, ubic)}>
              Ver lo de mi zona
            </button>
            <button type="button" onClick={() => pedir()}>
              Actualizar mi ubicación
            </button>
            <Link href={`/zona?volver=${encodeURIComponent(ruta)}`}>Cambiar zona</Link>
            <button type="button" onClick={() => aplicar.olvidar(ruta)}>
              Olvidar ubicación
            </button>
          </div>
        </details>
      </div>
    );
  }
  return (
    <div className="cerca cerca-cabecera">
      <Link
        href={`/zona?volver=${encodeURIComponent(ruta)}`}
        className="boton cerca-boton"
        onClick={js && ruta !== "/zona" ? pedir : undefined}
        aria-expanded={!!(estado || formulario)}
        aria-controls="panel-ubicacion"
      >
        <IconoUbicacion size={18} />
        <span>Cerca de mí</span>
      </Link>
    </div>
  );
}

/** «Cerca de mí» en un formulario de consulta o de plan, solo si hay ubicación guardada (032c): pone `lat` y `lon` (1 decimal, ~11 km) y lo envía. */
export function CercaEnFormulario() {
  const hidratado = useHidratado();
  const ubic = useUbicacion();
  if (!hidratado || !ubic) return null;
  function buscar(boton: HTMLButtonElement) {
    const form = boton.form;
    if (!form || !ubic) return;
    const [lat, lon] = valorCerca(ubic).split(",");
    for (const [k, v] of [
      ["lat", lat],
      ["lon", lon],
    ]) {
      let campo = form.elements.namedItem(k) as HTMLInputElement | null;
      if (!campo) {
        campo = document.createElement("input");
        campo.type = "hidden";
        campo.name = k;
        form.appendChild(campo);
      }
      campo.value = v;
    }
    const ccaa = form.elements.namedItem("ccaa") as HTMLSelectElement | null;
    if (ccaa) ccaa.value = "";
    form.requestSubmit();
  }
  return (
    <>
      <button type="button" className="boton" onClick={(e) => buscar(e.currentTarget)}>
        Cerca de mí
      </button>
    </>
  );
}
