import { logger } from "./logger";

type EnvVar = {
  name: string;
  required: boolean;
  description: string;
};

const REQUIRED_VARS: EnvVar[] = [
  { name: "DATABASE_URL", required: true, description: "PostgreSQL connection string" },
  { name: "JWT_SECRET", required: true, description: "Secret key for signing JWTs" },
  { name: "PORT", required: true, description: "Server port" },
];

const OPTIONAL_VARS: EnvVar[] = [
  { name: "REDIS_URL", required: false, description: "Redis connection string (caching, queues, rate limiting)" },
  { name: "RESEND_API_KEY", required: false, description: "Resend API key for transactional emails" },
  { name: "FRONTEND_ORIGINS", required: false, description: "Comma-separated allowed CORS origins" },
  { name: "APP_URL", required: false, description: "Public app URL for email links" },
  { name: "EMAIL_FROM", required: false, description: "From address for transactional emails" },
  { name: "STRIPE_SECRET_KEY", required: false, description: "Stripe secret key for payments" },
  { name: "STRIPE_WEBHOOK_SECRET", required: false, description: "Stripe webhook signing secret" },
  { name: "CLOUDINARY_CLOUD_NAME", required: false, description: "Cloudinary cloud name for media uploads" },
  { name: "CLOUDINARY_API_KEY", required: false, description: "Cloudinary API key" },
  { name: "CLOUDINARY_API_SECRET", required: false, description: "Cloudinary API secret" },
  { name: "POSTEX_API_KEY", required: false, description: "PostEx API key for shipping" },
  { name: "LEOPARDS_API_KEY", required: false, description: "Leopards API key for shipping" },
  { name: "SENTRY_DSN", required: false, description: "Sentry DSN for error monitoring" },
  { name: "LOG_LEVEL", required: false, description: "Pino log level (debug, info, warn, error)" },
];

export function validateEnv(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const v of REQUIRED_VARS) {
    if (!process.env[v.name] && v.required) {
      missing.push(v.name);
    }
  }

  if (missing.length > 0) {
    logger.error(
      { missing },
      `Missing required environment variables: ${missing.join(", ")}`,
    );
    return { valid: false, missing };
  }

  const optionalMissing: string[] = [];
  for (const v of OPTIONAL_VARS) {
    if (!process.env[v.name]) {
      optionalMissing.push(v.name);
    }
  }

  if (optionalMissing.length > 0) {
    logger.warn(
      { optional: optionalMissing },
      "Optional environment variables not set — some features may be degraded",
    );
  }

  return { valid: true, missing: [] };
}
