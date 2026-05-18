const BASE = process.env.NEXT_PUBLIC_API_URL;
const DEBUG = process.env.NEXT_PUBLIC_DEBUG_API === "1";

function logApiErr(method: string, path: string, status: number, errBody: string) {
  if (!DEBUG) return;
  console.warn("[api:err]", { method, path, status, errBody: errBody.length > 500 ? errBody.slice(0, 500) + "…" : errBody });
}

function parseErrorBody(body: string, status: number): string {
  const t = body.trim();
  if (t.startsWith("{")) {
    try {
      const p = JSON.parse(t) as Record<string, unknown>;
      if (typeof p.error === "string" && p.error) return p.error;
      if (Array.isArray(p.formErrors) && p.formErrors.length > 0) return p.formErrors.join("; ");
      if (p.fieldErrors && typeof p.fieldErrors === "object") {
        const msgs = Object.values(p.fieldErrors as Record<string, unknown[]>).flat().filter(Boolean).map(String);
        if (msgs.length > 0) return msgs.slice(0, 5).join("; ");
      }
      if (typeof p.message === "string" && p.message) return p.message;
      return JSON.stringify(p);
    } catch { }
  }
  if (t.length > 400) return `${t.slice(0, 200)}… (${status})`;
  return t || `Request failed (${status})`;
}

type FetchOpts = RequestInit & { skipAuth?: boolean };

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

function getRefreshToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refreshToken");
}

function setTokens(token: string, refreshToken: string) {
  localStorage.setItem("token", token);
  localStorage.setItem("refreshToken", refreshToken);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("auth:login"));
  }
}

function clearTokens() {
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  if (typeof document !== "undefined") {
    document.cookie = "admin_token=; path=/; max-age=0";
  }
}

async function refreshToken(): Promise<string | null> {
  const rt = getRefreshToken();
  if (!rt) return null;
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: rt }),
    });
    if (!res.ok) { clearTokens(); return null; }
    const data = await res.json() as { token: string; refreshToken: string };
    if (data.token && data.refreshToken) {
      setTokens(data.token, data.refreshToken);
      return data.token;
    }
    clearTokens();
    return null;
  } catch {
    clearTokens();
    return null;
  }
}

let refreshPromise: Promise<string | null> | null = null;

export async function apiFetch(url: string, opts: FetchOpts = {}) {
  const path = String(BASE) + url;
  const token = opts.skipAuth ? undefined : getToken();

  let res = await fetch(path, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers ?? {}),
    },
    ...opts,
  });

  if (res.status === 401 && token && !opts.skipAuth) {
    // Deduplicate concurrent refresh calls
    if (!refreshPromise) refreshPromise = refreshToken();
    const newToken = await refreshPromise;
    refreshPromise = null;

    if (newToken) {
      res = await fetch(path, {
        method: opts.method ?? "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${newToken}`,
          ...(opts.headers ?? {}),
        },
        ...opts,
      });
    } else {
      clearTokens();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:logout"));
      }
      throw new Error("Session expired. Please login again.");
    }
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    logApiErr(opts.method ?? "GET", path, res.status, body);
    throw new Error(parseErrorBody(body, res.status));
  }

  return res.json();
}

export async function authFetch(url: string, opts: FetchOpts = {}) {
  const token = getToken();
  if (!token) throw new Error("Please login first");
  return apiFetch(url, opts);
}

export { getToken, getRefreshToken, setTokens, clearTokens };
