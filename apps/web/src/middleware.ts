import { NextRequest, NextResponse } from "next/server";

/**
 * Storezen Multi-Tenant Middleware
 *
 * Resolves store subdomain from host header:
 *   myshop.zorvik.pk  →  store_slug = "myshop"
 *   localhost:3001     →  store_slug = "demo" (fallback)
 *
 * Sets x-store-slug header + store_slug cookie for downstream consumption.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const hostname = host.split(":")[0]; // strip port

  // Resolve store slug from subdomain
  const slug = resolveStoreSlug(hostname);

  // Clone the response so we can set headers + cookie
  const response = NextResponse.next();

  // Set response header (readable by server components)
  response.headers.set("x-store-slug", slug);

  // Set cookie (readable by client components)
  response.cookies.set("store_slug", slug, {
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
    sameSite: "lax",
  });

  return response;
}

/**
 * Extract store slug from hostname.
 *
 * Priority:
 * 1. Subdomain of known domains (e.g. myshop.zorvik.pk)
 * 2. x-store-slug query param (for dev/testing)
 * 3. Fallback to "demo"
 */
function resolveStoreSlug(hostname: string): string {
  if (!hostname || hostname === "localhost") {
    return "demo";
  }

  const parts = hostname.split(".");

  // Single domain like "zorvik.pk" or "localhost"
  if (parts.length < 3) {
    return "demo";
  }

  const subdomain = parts[0];

  // Skip non-store subdomains
  if (subdomain === "www" || subdomain === "api" || subdomain === "admin") {
    return "demo";
  }

  return subdomain;
}

// Only run on storefront routes, not API, static files, or admin
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - /api (API routes)
     * - /_next (Next.js internals)
     * - /static (static files)
     * - /favicon.ico, /robots.txt (SEO files)
     * - /admin (admin dashboard — authenticated separately)
     */
    "/((?!api|_next|static|favicon.ico|robots.txt|admin).*)",
  ],
};
