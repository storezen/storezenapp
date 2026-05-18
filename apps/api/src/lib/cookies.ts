import type { CookieOptions } from "express";

const isProduction = process.env.NODE_ENV === "production";

export const TOKEN_COOKIE = "token";
export const REFRESH_COOKIE = "refresh_token";

function baseCookie(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "lax" : "lax",
    path: "/",
  };
}

export function tokenCookie(token: string): [string, string, CookieOptions] {
  return [TOKEN_COOKIE, token, { ...baseCookie(), maxAge: 7 * 24 * 60 * 60 * 1000 }];
}

export function refreshCookie(token: string): [string, string, CookieOptions] {
  return [REFRESH_COOKIE, token, { ...baseCookie(), maxAge: 30 * 24 * 60 * 60 * 1000 }];
}

export function clearAuthCookies(): Array<[string, string, CookieOptions]> {
  const opts: CookieOptions = { ...baseCookie(), maxAge: 0 };
  return [
    [TOKEN_COOKIE, "", opts],
    [REFRESH_COOKIE, "", opts],
  ];
}
