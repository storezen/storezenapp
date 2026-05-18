import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import { logger } from "../lib/logger";

type ValidateTarget = "body" | "query" | "params";

export function validate(schema: ZodSchema, target: ValidateTarget = "body") {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const issues = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
      logger.warn({ path: req.path, issues }, "Validation failed");
      res.status(400).json({ error: "VALIDATION_ERROR", message: issues });
      return;
    }
    req[target] = result.data;
    next();
  };
}
