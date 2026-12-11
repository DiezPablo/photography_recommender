// Proxy de Next 16 limitado a /luz, /luz/dia/:d/:m, /buscar y /fauna (spec 027a, decisión 0029; la comunidad, 030d). No guarda nada: elige el momento y
// redirige (/luz) o recuerda el último momento elegido en una cookie (/luz/dia/<d>/<m>), sin JavaScript.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_CCAA } from "@/lib/zona";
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

  if (pathname === "/buscar" || pathname === "/fauna") {
    // el formulario de comunidad sin JavaScript llega con ?ccaa=: se recuerda en una cookie (vacía = toda España)
    const res = NextResponse.next();
    const ccaa = req.nextUrl.searchParams.get("ccaa");
    if (ccaa !== null && ccaa.length <= 60 && !/[\u0000-\u001f]/.test(ccaa)) {
      res.cookies.set(COOKIE_CCAA, ccaa, { maxAge: 60 * 24 * 3600, sameSite: "lax", path: "/" });
    }
    return res;
  }

  const momento = pathname.split("/")[4];
  const res = NextResponse.next();
  if (esMomentoSelector(momento)) {
    res.cookies.set(COOKIE_MOMENTO, momento, { maxAge: 60 * 24 * 3600, sameSite: "lax", path: "/" });
  }
  return res;
}

export const config = { matcher: ["/luz", "/luz/dia/:d/:m", "/buscar", "/fauna"] };
