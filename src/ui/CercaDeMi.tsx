"use client";
// «Cerca de mí» (spec 031a, decisión 0036): un solo botón en la cabecera de todas las páginas y en la línea de zona de la
// portada, /luz y /fauna. Sin JavaScript es un enlace a /zona (provincia o comunidad). Con JavaScript pide la ubicación,
// la guarda solo en el navegador (localStorage a 3 decimales y la cookie `rasante_cerca` a 1) y aplica la cercanía donde
// estás. Si se deniega, abre el formulario de zona. También lleva «Olvidar ubicación».
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RADIO_DEFECTO, useFiltroCerca } from "@/features/spots/filtro";
import { escribirAlmacen, useHidratado } from "@/lib/almacen";
import { PROVINCIAS, buscarProvincia } from "@/lib/provincias";
import {
  guardarUbicacion,
  leerUbicacion,
  olvidarZona,
  pedirUbicacion,
  useUbicacion,
  type Ubicacion,
} from "@/lib/ubicacion";
import { COOKIE_CCAA, COOKIE_CERCA, DURACION_COOKIE, leerCerca, valorCerca } from "@/lib/zona";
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
    /** tras elegir una comunidad (o quitar la zona) */
    ccaa(ruta: string, c: string) {
      const sola = ruta.split("?")[0].replace(/\/$/, "") || "/";
      escribirAlmacen("ccaa", c || null);
      document.cookie = `${COOKIE_CCAA}=${encodeURIComponent(c)}; max-age=${DURACION_COOKIE}; path=/; samesite=lax`;
      document.cookie = `${COOKIE_CERCA}=; max-age=0; path=/; samesite=lax`;
      if (sola === "/fauna") router.push(`/fauna?ccaa=${encodeURIComponent(c)}`);
      else if (sola === "/") router.refresh();
      else if (sola.startsWith("/luz/dia/")) router.refresh();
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

/** Provincia (su capital) o comunidad: el formulario de /zona, el mismo con y sin JavaScript. */
export function FormularioZona({
  comunidades,
  volver,
  abierto = true,
}: {
  comunidades: string[];
  volver: string;
  abierto?: boolean;
}) {
  const js = useHidratado();
  const aplicar = useAplicar();
  const router = useRouter();
  const enviar = (campo: "provincia" | "ccaa") => (e: React.FormEvent<HTMLFormElement>) => {
    if (!js) return;
    const valor = String(new FormData(e.currentTarget).get(campo) ?? "");
    if (!valor) return e.preventDefault();
    e.preventDefault();
    if (campo === "provincia") {
      const p = buscarProvincia(valor);
      if (!p) return;
      guardarUbicacion({ lat: p.lat, lon: p.lon });
      const sola = volver.split("?")[0];
      if (sola === "/" || sola === "/fauna" || sola === "/luz/via-lactea" || sola.startsWith("/luz"))
        aplicar.cerca(volver, p);
      else router.push(volver);
    } else aplicar.ccaa(volver, valor);
  };
  return (
    <div className="formulario-zona" data-abierto={abierto || undefined}>
      <form action="/zona" method="get" onSubmit={enviar("provincia")}>
        <input type="hidden" name="volver" value={volver} />
        <label>
          <span>Provincia</span>
          <select name="provincia" className="boton" defaultValue="">
            <option value="">Elige una provincia</option>
            {PROVINCIAS.map((p) => (
              <option key={p.nombre} value={p.nombre}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="boton">
          Ir a su capital
        </button>
      </form>
      {comunidades.length > 1 && (
        <form action="/zona" method="get" onSubmit={enviar("ccaa")}>
          <input type="hidden" name="volver" value={volver} />
          <label>
            <span>Comunidad</span>
            <select name="ccaa" className="boton" defaultValue="">
              <option value="">Elige una comunidad</option>
              {comunidades.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="boton">
            Ver mi comunidad
          </button>
        </form>
      )}
    </div>
  );
}

export default function CercaDeMi({
  comunidades,
  variante = "cabecera",
}: {
  comunidades: string[];
  variante?: "cabecera" | "linea";
}) {
  const ruta = usePathname();
  const js = useHidratado();
  const ubic = useUbicacion();
  const aplicar = useAplicar();
  const [estado, setEstado] = useState("");
  const [formulario, setFormulario] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  // tras navegar, el menú «Cerca de ti» se cierra; también al elegir una de sus opciones (la ruta puede no cambiar)
  useEffect(() => menu.current?.removeAttribute("open"), [ruta]);

  // la provincia elegida sin JavaScript llega como cookie: se pasa también al navegador (distancias de Luz)
  useEffect(() => {
    if (leerUbicacion()) return;
    const c = leerCerca(cookie(COOKIE_CERCA));
    if (c) guardarUbicacion(c);
  }, []);

  async function pedir(e?: React.MouseEvent) {
    e?.preventDefault();
    setFormulario(false);
    setEstado("Buscando tu ubicación…");
    const r = await pedirUbicacion();
    if (!r.ok) {
      setEstado(r.error);
      setFormulario(true);
      return;
    }
    setEstado("");
    aplicar.cerca(ruta, r.ubic);
  }

  const panel = (estado || formulario) && (
    <div className="cerca-panel">
      {estado && (
        <p role="status" className="estado-ubic">
          {estado}
        </p>
      )}
      {formulario && <FormularioZona comunidades={comunidades} volver={ruta} />}
    </div>
  );

  if (js && ubic) {
    return (
      <div className={`cerca cerca-${variante}`}>
        <details ref={menu} className="cerca-menu">
          <summary className="boton cerca-boton">
            <IconoUbicacion size={18} />
            <span>Cerca de ti</span>
          </summary>
          <div className="cerca-lista" onClick={() => menu.current?.removeAttribute("open")}>
            <button type="button" onClick={() => aplicar.cerca(ruta, ubic)}>
              Ver lo cercano
            </button>
            <button type="button" onClick={() => pedir()}>
              Actualizar mi ubicación
            </button>
            <Link href={`/zona?volver=${encodeURIComponent(ruta)}`}>Elegir provincia</Link>
            <button type="button" onClick={() => aplicar.olvidar(ruta)}>
              Olvidar ubicación
            </button>
          </div>
        </details>
        {panel}
      </div>
    );
  }
  return (
    <div className={`cerca cerca-${variante}`}>
      <Link
        href={`/zona?volver=${encodeURIComponent(ruta)}`}
        className="boton cerca-boton"
        onClick={js ? pedir : undefined}
      >
        <IconoUbicacion size={18} />
        <span>Cerca de mí</span>
      </Link>
      {panel}
    </div>
  );
}

/** «Cerca de mí» dentro de un formulario de consulta o de plan: pone `lat` y `lon` (1 decimal, ~11 km) y lo envía. */
export function CercaEnFormulario() {
  const hidratado = useHidratado();
  const [estado, setEstado] = useState("");
  if (!hidratado) return null;
  async function buscar(boton: HTMLButtonElement) {
    setEstado("Buscando tu ubicación…");
    const r = await pedirUbicacion();
    if (!r.ok) return setEstado(r.error);
    const form = boton.form;
    if (!form) return;
    const [lat, lon] = valorCerca(r.ubic).split(",");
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
      {estado && (
        <span role="status" className="estado-ubic">
          {estado}
        </span>
      )}
    </>
  );
}
