import { NextResponse, type NextRequest } from "next/server";

/* Barreira rápida: sem cookie de sessão → /login. A validação real (banco, expiração, RBAC) acontece no servidor. */
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-kovaro.sid" : "kovaro.sid";

export function proxy(req: NextRequest) {
  if (!req.cookies.get(COOKIE)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*"] };
