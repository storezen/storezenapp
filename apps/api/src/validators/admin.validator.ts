import { z } from "zod";

export const adminStoresQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const adminUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
});

export const updateStorePlanSchema = z.object({
  plan: z.string().min(1).max(50),
});

export const updateUserPlanSchema = z.object({
  plan: z.string().min(1).max(50),
});

export const updatePlatformSettingsSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export const createFeatureFlagSchema = z.object({
  key: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.enum(["beta", "experimental", "general", "deprecated", "infra"]).default("general"),
  enabled: z.boolean().default(false),
  rolloutPercent: z.coerce.number().int().min(0).max(100).default(0),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const updateFeatureFlagSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
  enabled: z.boolean().optional(),
  category: z.enum(["beta", "experimental", "general", "deprecated", "infra"]).optional(),
  rolloutPercent: z.coerce.number().int().min(0).max(100).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

