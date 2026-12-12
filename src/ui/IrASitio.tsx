// «Ir a un sitio» (spec 031a): busca por nombre en los spots de Luz y los lugares de Fauna. Un formulario GET a /sitios:
// funciona sin JavaScript (un resultado lleva a su ficha; varios, a una lista).
export default function IrASitio({ id = "ir-sitio", className = "" }: { id?: string; className?: string }) {
  return (
    <form className={`ir-sitio ${className}`.trim()} action="/sitios" method="get" role="search">
      <label htmlFor={id} className="sr">
        Ir a un sitio
      </label>
      <input id={id} type="search" name="q" placeholder="Ir a un sitio…" autoComplete="off" maxLength={80} required />
    </form>
  );
}
