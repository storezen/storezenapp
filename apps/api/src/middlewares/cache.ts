import type { Request, Response, NextFunction } from "express";

export function cacheControl(maxAge: number, sMaxAge?: number) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const directives = [`public`, `max-age=${maxAge}`];
    if (sMaxAge !== undefined) directives.push(`s-maxage=${sMaxAge}`);
    directives.push("must-revalidate");
    res.set("Cache-Control", directives.join(", "));
    next();
  };
}

export function noCache(_req: Request, res: Response, next: NextFunction) {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
}
