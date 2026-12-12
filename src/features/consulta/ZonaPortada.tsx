"use client";
// «Elige tu zona» de la portada (spec 030e): el filtro de zona de las listas; con JavaScript, al cambiarla se vuelve
// a pedir la portada (la zona va en la cookie `rasante_ccaa`, que la portada lee en el servidor).
import { useRouter } from "next/navigation";
import FiltroZona from "@/features/consulta/FiltroZona";

export default function ZonaPortada({ comunidades }: { comunidades: string[] }) {
  const router = useRouter();
  return <FiltroZona comunidades={comunidades} onCambiaZona={() => router.refresh()} />;
}
