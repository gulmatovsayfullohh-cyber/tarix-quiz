import { type NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/" && !request.nextUrl.search) {
    const accept = request.headers.get("accept-language") || "";
    const locale = accept.toLowerCase().startsWith("ru")
      ? "ru"
      : accept.toLowerCase().startsWith("uz")
        ? "uz"
        : "en";
    return NextResponse.redirect(new URL(`/${locale}`, request.url));
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
