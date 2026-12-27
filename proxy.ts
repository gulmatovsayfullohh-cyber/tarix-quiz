import { type NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/" && !request.nextUrl.search) {
    const accept = request.headers.get("accept-language") || "";
    const savedLocale = request.cookies.get("app_lang")?.value;
    const locale = savedLocale === "ru" || savedLocale === "uz" || savedLocale === "en"
      ? savedLocale
      : accept.toLowerCase().startsWith("ru")
        ? "ru"
        : accept.toLowerCase().startsWith("uz")
          ? "uz"
          : "en";
    return NextResponse.redirect(new URL(`/${locale}`, request.url), 307);
  }

  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const knownAppRoutes = new Set([
    "grades",
    "league",
    "admin",
    "auth",
    "quiz",
    "natija",
    "privacy",
    "manifest.webmanifest",
    "api",
    "go",
  ]);
  if (segments.length === 1 && !["uz", "ru", "en"].includes(segments[0]) && !knownAppRoutes.has(segments[0])) {
    const subject = encodeURIComponent(decodeURIComponent(segments[0]));
    return NextResponse.redirect(new URL(`/grades/8/${subject}`, request.url), 308);
  }
  if (segments.length === 2 && !knownAppRoutes.has(segments[0]) && !["uz", "ru", "en"].includes(segments[0])) {
    const subject = encodeURIComponent(decodeURIComponent(segments[0]));
    const topic = encodeURIComponent(decodeURIComponent(segments[1]));
    return NextResponse.redirect(new URL(`/grades/8/${subject}/${topic}`, request.url), 308);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
