// Proxy de Next 16 limitado a /luz, /luz/dia/:d/:m, /buscar, /fauna y /zona (specs 027a, 030d y 031a; decisión 0029). No guarda nada: elige el momento y
// redirige (/luz) o recuerda el último momento elegido en una cookie (/luz/dia/<d>/<m>), sin JavaScript.
import { NextResponse, type NextRequest } from "next/server";
import { buscarProvincia } from "@/lib/provincias";
import {
  atributoSecure,
  COOKIE_CCAA,
  COOKIE_CERCA,
  DURACION_COOKIE,
  redondear1,
  rutaSegura,
  valorCerca,
} from "@/lib/zona";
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

  if (pathname === "/zona") return zona(req);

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

/** `/zona?provincia=…|ccaa=…&volver=/ruta` (spec 031a, sin JavaScript): pone la cookie de zona y redirige (303) a una ruta
 * interna. Sin parámetros, deja pasar a la página (el formulario). Es un manejador sin estado: no guarda nada. */
function zona(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const provincia = buscarProvincia(q.get("provincia") ?? "");
  const ccaa = (q.get("ccaa") ?? "").trim();
  // `ccaa=` vacío es «toda España» (se borra la zona); sin `provincia` ni `ccaa`, la página (el formulario)
  if (!provincia && !q.has("ccaa")) return NextResponse.next();
  const ccaaValida = ccaa.length <= 60 && !/[\u0000-\u001f]/.test(ccaa);
  const volver = rutaSegura(q.get("volver"));
  const opciones = { maxAge: DURACION_COOKIE, sameSite: "lax" as const, path: "/" };
  let destino = volver;
  let cookieAlBorrar = COOKIE_CERCA;
  const res = (url: string) => NextResponse.redirect(new URL(url, req.url), 303);
  // /luz/dia/* es estática y no lee cookies: en Luz, la zona lleva a la consulta común
  const enLuz = /^\/luz(\/dia\/.*)?$/.test(volver.split("?")[0]);
  const viaLactea = volver.split("?")[0] === "/luz/via-lactea";
  let r: NextResponse;
  if (provincia) {
    cookieAlBorrar = COOKIE_CCAA;
    if (enLuz) destino = `/buscar?que=luz&lat=${redondear1(provincia.lat)}&lon=${redondear1(provincia.lon)}`;
    else if (viaLactea) destino = `/luz/via-lactea?punto=${provincia.lat},${provincia.lon}`;
    r = res(destino);
  } else {
    if (enLuz) destino = `/buscar?que=luz&ccaa=${encodeURIComponent(ccaaValida ? ccaa : "")}`;
    r = res(destino);
    // una comunidad no válida no toca ninguna cookie
    if (!ccaaValida) {
      r.headers.set("Cache-Control", "no-store");
      return r;
    }
    // vacía: toda España, sin zona recordada (ni comunidad ni cercanía)
    if (ccaa) r.cookies.set(COOKIE_CCAA, ccaa, opciones);
    else r.cookies.delete(COOKIE_CCAA);
  }
  // una zona sustituye a la otra; con la comunidad vacía, `delete` ya quitó la suya
  r.cookies.delete(cookieAlBorrar);
  // sin codificar la coma (rasante_cerca=41.5,-5.7); después de `delete`, que reescribe las cabeceras Set-Cookie
  if (provincia)
    r.headers.append(
      "Set-Cookie",
      `${COOKIE_CERCA}=${valorCerca(provincia)}; Path=/; Max-Age=${DURACION_COOKIE}; SameSite=Lax${atributoSecure(req.nextUrl.protocol === "https:")}`,
    );
  r.headers.set("Cache-Control", "no-store");
  return r;
}

export const config = { matcher: ["/luz", "/luz/dia/:d/:m", "/buscar", "/fauna", "/zona"] };
