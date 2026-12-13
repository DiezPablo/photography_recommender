import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="prosa">
      <h1>No encontrado</h1>
      <p>Esa página no existe o ha cambiado de dirección.</p>
      <p>
        <Link href="/luz">Ver Luz · hoy</Link>
        {" · "}
        <Link href="/fauna">Ver Fauna · dónde ir</Link>
      </p>
    </main>
  );
}
