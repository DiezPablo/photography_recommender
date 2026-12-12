// Los tres grupos de «Más» (spec 031a): los usan /mas y el menú de escritorio.
import type { Pestana } from "@/ui/Pestanas";

export const GRUPOS_MAS: { titulo: string; id: string; enlaces: Pestana[] }[] = [
  {
    titulo: "Luz",
    id: "luz",
    enlaces: [
      { href: "/luz/alertas", texto: "Avisos en tu calendario" },
      { href: "/plan", texto: "Plan de varios días" },
      { href: "/luz/metodo", texto: "Cómo se puntúa" },
    ],
  },
  {
    titulo: "Fauna",
    id: "fauna",
    enlaces: [
      { href: "/fauna/hides", texto: "Hides" },
      { href: "/fauna/rarezas", texto: "Rarezas de la semana" },
      { href: "/fauna/normas", texto: "Normas" },
      { href: "/fauna/aqui", texto: "Qué veo aquí un día" },
    ],
  },
  { titulo: "General", id: "general", enlaces: [{ href: "/fuentes", texto: "Fuentes y licencias" }] },
];
