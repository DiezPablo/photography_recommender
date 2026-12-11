// Proxy de Next 16 limitado a /luz y /luz/dia/:d/:m (spec 027a, decisión 0029). No guarda nada: elige el momento y
// redirige (/luz) o recuerda el último momento elegido en una cookie (/luz/dia/<d>/<m>), sin JavaScript.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_MOMENTO, elegirMomento, esMomentoSelector } from "@/lib/momento";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/luz" || pathname === "/luz/") {
    // constantes del build (next.config.ts): sin ellas, /luz se sirve tal cual (respaldo)
    const fecha = process.env.RASANTE_FECHA_INFORME;
    if (!fecha) return NextResponse.next();
    const { d, momento } = elegirMomento(
      new Date(),
      req.cookies.get(COOKIE_MOMENTO)?.value,
      fecha,
      Number(process.env.RASANTE_N_FECHAS) || 7,
    );
    const r = NextResponse.redirect(new URL(`/luz/dia/${d}/${momento}`, req.url), 307);
    r.headers.set("Cache-Control", "no-store");
    return r;
  }

  const momento = pathname.split("/")[4];
  const res = NextResponse.next();
  if (esMomentoSelector(momento)) {
    res.cookies.set(COOKIE_MOMENTO, momento, { maxAge: 60 * 24 * 3600, sameSite: "lax", path: "/" });
  }
  return res;
}

export const config = { matcher: ["/luz", "/luz/dia/:d/:m"] };
