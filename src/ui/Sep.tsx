// Separador « · » de líneas de datos (spec 032b): va pegado a lo anterior con un espacio duro, así que el salto de
// línea cae después del punto y nunca queda al inicio de una línea. Uso: `Ana<Sep />Bea`.
export default function Sep() {
  return <>{" · "}</>;
}
