import RegistrarSW from "@/ui/RegistrarSW";
import Desliza from "@/ui/Desliza";
import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import { SITIO } from "@/lib/sitio";
import { Logo } from "@/ui/Iconos";
import Tema, { SCRIPT_TEMA } from "@/ui/Tema";
import CercaDeMi, { PanelUbicacion } from "@/ui/CercaDeMi";
import IrASitio from "@/ui/IrASitio";
import { IconoLupa } from "@/ui/Iconos";
import { BarraInferior, MenuPrincipal, SubNavegacion } from "@/ui/Navegacion";
import "./globals.css";

// Tipografías autoalojadas en el build (sin peticiones a Google desde el navegador)
const ui = Archivo({ subsets: ["latin"], variable: "--f-ui", display: "swap", axes: ["wdth"] });
const mono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--f-mono", display: "swap", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Rasante · dónde ir a fotografiar naturaleza en España", template: "%s · Rasante" },
  description:
    "Dónde y cuándo ir a fotografiar en España: la mejor luz de amanecer, atardecer y noche en cada spot, y la fauna que se ve en cada lugar y época. Datos abiertos, gratis.",
  metadataBase: new URL(SITIO),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfa" },
    { media: "(prefers-color-scheme: dark)", color: "#151816" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning className={`${ui.variable} ${mono.variable}`}>
      <head>
        {/* el tema elegido (claro, oscuro o rojo), antes de pintar: sin parpadeo */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <a href="#contenido" className="saltar">
          Ir al contenido
        </a>
        <header className="cabecera">
          <div className="cabecera-in">
            <Link href="/" className="marca" aria-label="Rasante, inicio">
              <Logo />
              <span className="marca-texto">Rasante</span>
            </Link>
            <MenuPrincipal />
            <div className="cabecera-acciones">
              <CercaDeMi />
              <IrASitio id="ir-sitio-cabecera" className="ir-sitio-ancho" />
              <details className="ir-sitio-lupa">
                <summary aria-label="Ir a un sitio" title="Ir a un sitio">
                  <IconoLupa size={20} />
                </summary>
                <IrASitio id="ir-sitio-lupa" />
              </details>
              <Tema />
            </div>
          </div>
        </header>
        <SubNavegacion />
        <PanelUbicacion />
        <div id="contenido">{children}</div>
        <BarraInferior />
        <footer className="pie">
          <div className="pie-in">
            <p>Rasante · dónde fotografiar naturaleza en España · sin cuentas ni publicidad</p>
            <nav aria-label="Pie">
              <Link href="/fuentes">Fuentes y licencias</Link>
              <Link href="/luz/metodo">Cómo se puntúa</Link>
              <Link href="/luz/alertas">Avisos</Link>
            </nav>
          </div>
        </footer>
        <RegistrarSW />
        <Desliza />
      </body>
    </html>
  );
}
