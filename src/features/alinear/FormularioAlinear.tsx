// El formulario de «La luna o la Vía Láctea sobre un objeto» (specs 025 y 026): un GET a /luz/alinear, así que funciona
// sin JavaScript.
import { ALTURA_POR_DEFECTO, type ConsultaAlinear } from "@/features/alinear/alinear";

export default function FormularioAlinear({ c }: { c: ConsultaAlinear }) {
  return (
    <form action="/luz/alinear" method="get" className="consulta" aria-label="La luna o la Vía Láctea sobre un objeto">
      <fieldset className="selector-astro">
        <legend className="sr">Sobre el objeto</legend>
        <label>
          <input type="radio" name="astro" value="luna" defaultChecked={c.astro === "luna"} />
          Luna llena
        </label>
        <label>
          <input type="radio" name="astro" value="via" defaultChecked={c.astro === "via"} />
          Vía Láctea
        </label>
      </fieldset>
      <label>
        <span>Qué (opcional)</span>
        <input name="nombre" defaultValue={c.nombre} placeholder="Castillo, torre, pico…" maxLength={80} />
      </label>
      <label>
        <span>Dónde está (latitud, longitud)</span>
        <input name="punto" defaultValue={c.punto} placeholder="40.4773, -3.6874" required inputMode="decimal" />
      </label>
      <label>
        <span>Altura del objeto (m)</span>
        <input
          name="altura"
          type="number"
          min={5}
          max={1000}
          defaultValue={c.altura ?? (c.punto && !c.error ? ALTURA_POR_DEFECTO : "")}
          placeholder="249"
          required
        />
      </label>
      <label>
        <span>Su base, más alta que tú (m)</span>
        <input name="desnivel" type="number" min={-500} max={1500} defaultValue={c.desnivel || ""} placeholder="0" />
      </label>
      <label>
        <span>Desde</span>
        <input name="desde" type="date" defaultValue={c.desde} />
      </label>
      <p className="consulta-acciones">
        <button type="submit" className="boton boton-principal">
          Buscar fechas
        </button>
      </p>
    </form>
  );
}
