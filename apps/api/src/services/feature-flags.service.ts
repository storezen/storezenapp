import {
  listFeatureFlags,
  getFeatureFlagById,
  getFeatureFlagByKey,
  createFeatureFlag,
  updateFeatureFlag,
  deleteFeatureFlag,
  upsertFeatureFlags,
  type FeatureFlag,
} from "../repositories/feature-flags.repository";

export async function getFeatureFlagsService(): Promise<FeatureFlag[]> {
  return listFeatureFlags();
}

export async function getFeatureFlagByIdService(id: string): Promise<FeatureFlag | null> {
  return getFeatureFlagById(id);
}

export async function createFeatureFlagService(data: {
  key: string;
  name: string;
  description?: string;
  enabled?: boolean;
  category?: string;
  rolloutPercent?: number;
}): Promise<FeatureFlag> {
  const existing = await getFeatureFlagByKey(data.key);
  if (existing) {
    throw new Error("FeatureFlagAlreadyExists");
  }
  return createFeatureFlag(data);
}

export async function updateFeatureFlagService(
  id: string,
  data: {
    name?: string;
    description?: string;
    enabled?: boolean;
    category?: string;
    rolloutPercent?: number;
  },
): Promise<FeatureFlag | null> {
  const flag = await getFeatureFlagById(id);
  if (!flag) {
    throw new Error("FeatureFlagNotFound");
  }
  return updateFeatureFlag(id, data);
}

export async function deleteFeatureFlagService(id: string): Promise<void> {
  const flag = await getFeatureFlagById(id);
  if (!flag) {
    throw new Error("FeatureFlagNotFound");
  }
  await deleteFeatureFlag(id);
}

export async function seedFeatureFlags() {
  const defaultFlags = [
    { key: "feature.ai_recommendations", name: "AI Product Recommendations", description: "Enable AI-powered product suggestions on storefronts", enabled: false, category: "beta", rolloutPercent: 10 },
    { key: "feature.multi_currency", name: "Multi-Currency Checkout", description: "Allow customers to pay in USD, PKR, INR", enabled: false, category: "experimental", rolloutPercent: 5 },
    { key: "feature.storefront_dark_mode", name: "Dark Mode Storefront", description: "Customer-facing dark mode toggle", enabled: true, category: "beta", rolloutPercent: 50 },
    { key: "feature.whatsapp_notifications", name: "WhatsApp Order Notifications", description: "Real-time order updates via WhatsApp", enabled: true, category: "general", rolloutPercent: 100 },
    { key: "feature.store_analytics", name: "Store Analytics Dashboard", description: "Analytics dashboard for store owners", enabled: true, category: "general", rolloutPercent: 100 },
    { key: "feature.bulk_import", name: "Bulk Product Import", description: "CSV/Excel product bulk import", enabled: true, category: "general", rolloutPercent: 100 },
    { key: "feature.subscriptions", name: "Subscription Plans", description: "Paid subscription tiers for stores", enabled: true, category: "general", rolloutPercent: 100 },
    { key: "feature.legacy_search", name: "Legacy Search Provider", description: "Old search engine (replaced by Algolia)", enabled: false, category: "deprecated", rolloutPercent: 0 },
    { key: "feature.new_checkout", name: "New Checkout Flow", description: "Redesigned checkout experience", enabled: false, category: "beta", rolloutPercent: 25 },
    { key: "infra.redis_cache", name: "Redis Caching Layer", description: "Enable Redis for API response caching", enabled: true, category: "infra", rolloutPercent: 100 },
  ];
  await upsertFeatureFlags(defaultFlags);
}