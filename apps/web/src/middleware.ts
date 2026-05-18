import { NextRequest, NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

async function verifyAdminToken(token: string): Promise<{ valid: boolean; isAdmin: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { valid: false, isAdmin: false };
    const data = await res.json().catch(() => null) as Record<string, unknown> | null;
    const user = data?.user as Record<string, unknown> | undefined;
    const isAdmin = user?.plan === "admin" || user?.isAdmin === true;
    return { valid: true, isAdmin };
  } catch {
    return { valid: false, isAdmin: false };
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const hostname = host.split(":")[0];

  // Resolve store slug
  const slug = resolveStoreSlug(hostname);

  const response = NextResponse.next();
  response.headers.set("x-store-slug", slug);
  response.cookies.set("store_slug", slug, {
    path: "/",
    maxAge: 60 * 60 * 24,
    sameSite: "lax",
  });

  // Protect admin routes — check admin-specific token
  if (pathname.startsWith("/admin")) {
    // Skip login page itself
    if (pathname === "/admin/login") return response;

    // Check for admin token first, then fall back to regular token
    const adminToken = request.cookies.get("admin_token")?.value;
    const regularToken = request.cookies.get("token")?.value;
    const token = adminToken || regularToken;

    if (!token) {
      const url = new URL("/admin/login", request.url);
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }

    const { valid, isAdmin } = await verifyAdminToken(token);
    if (!valid || !isAdmin) {
      const url = new URL("/admin/login", request.url);
      url.searchParams.set("redirect", pathname);
      const resp = NextResponse.redirect(url);
      resp.cookies.set("token", "", { path: "/", maxAge: 0 });
      resp.cookies.set("admin_token", "", { path: "/", maxAge: 0 });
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
