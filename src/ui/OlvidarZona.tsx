"use client";
// «Olvidar» de /mas (spec 031a): borra la ubicación y la comunidad (localStorage y las dos cookies).
import { useState } from "react";
import { useHidratado } from "@/lib/almacen";
import { olvidarZona } from "@/lib/ubicacion";

export default function OlvidarZona() {
  const js = useHidratado();
  const [hecho, setHecho] = useState(false);
  if (!js) return null;
  return (
    <p>
      <button
        type="button"
        className="boton"
        onClick={() => {
          olvidarZona();
          setHecho(true);
        }}
      >
        Olvidar mi ubicación y mi zona
      </button>
      {hecho && (
        <span role="status" className="estado-ubic">
          {" "}
          Olvidada.
        </span>
      )}
    </p>
  );
}
