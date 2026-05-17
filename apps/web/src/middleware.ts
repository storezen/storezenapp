import { NextRequest, NextResponse } from "next/server";

const ADMIN_LOGIN_URL = "/login";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

async function verifyToken(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const hostname = host.split(":")[0];

  // Resolve store slug
  const slug = resolveStoreSlug(hostname);

  // Clone response for header + cookie
  const response = NextResponse.next();
  response.headers.set("x-store-slug", slug);
  response.cookies.set("store_slug", slug, {
    path: "/",
    maxAge: 60 * 60 * 24,
    sameSite: "lax",
  });

  // Protect admin routes
  if (pathname.startsWith("/admin") && pathname !== ADMIN_LOGIN_URL) {
    const token = request.cookies.get("token")?.value;

    if (!token) {
      const url = new URL(ADMIN_LOGIN_URL, request.url);
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }

    const valid = await verifyToken(token);
    if (!valid) {
      const url = new URL(ADMIN_LOGIN_URL, request.url);
      url.searchParams.set("redirect", pathname);
      const resp = NextResponse.redirect(url);
      resp.cookies.set("token", "", { path: "/", maxAge: 0 });
      resp.cookies.set("refreshToken", "", { path: "/", maxAge: 0, secure: true, sameSite: "none" });
      return resp;
    }
  }

  return response;
}

function resolveStoreSlug(hostname: string): string {
  if (!hostname || hostname === "localhost") return "demo";

  const parts = hostname.split(".");
  if (parts.length < 3) return "demo";

  const subdomain = parts[0];
  if (subdomain === "www" || subdomain === "api" || subdomain === "admin") return "demo";

  return subdomain;
}

export const config = {
  matcher: [
    "/((?!api|_next|static|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
