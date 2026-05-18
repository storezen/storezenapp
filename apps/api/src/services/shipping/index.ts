import { logger } from "../../lib/logger";
import { type ShippingProvider, type ShipmentRequest, type ShipmentResponse, type TrackingInfo, type ProviderConfig } from "./provider.types";
import { PostExProvider } from "./postex.provider";
import { LeopardsProvider } from "./leopards.provider";

export type { ShippingProvider, ShipmentRequest, ShipmentResponse, TrackingInfo, ProviderConfig };
export { PostExProvider } from "./postex.provider";
export { LeopardsProvider } from "./leopards.provider";

export class ShippingService {
  private providers: Map<string, ShippingProvider> = new Map();
  private defaultProvider: string = "postex";

  constructor() {
    this.registerProvider(new PostExProvider({ apiKey: "" }));
    this.registerProvider(new LeopardsProvider({ apiKey: "" }));
  }

  registerProvider(provider: ShippingProvider): void {
    this.providers.set(provider.code, provider);
    logger.info({ code: provider.code, name: provider.name }, "ShippingService: provider registered");
  }

  registerProviderWithConfig(code: string, config: ProviderConfig): void {
    switch (code) {
      case "postex":
        this.registerProvider(new PostExProvider(config));
        break;
      case "leopards":
        this.registerProvider(new LeopardsProvider(config));
        break;
      default:
        logger.warn({ code }, "ShippingService: unknown provider");
    }
  }

  getProvider(code: string): ShippingProvider | undefined {
    return this.providers.get(code);
  }

  getRegisteredProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  setDefaultProvider(code: string): void {
    if (this.providers.has(code)) {
      this.defaultProvider = code;
    }
  }

  getDefaultProvider(): string {
    return this.defaultProvider;
  }

  async createShipment(providerName: string, request: ShipmentRequest): Promise<ShipmentResponse> {
    const provider = this.providers.get(providerName) || this.providers.get(this.defaultProvider);
    if (!provider) {
      return { success: false, error: `Shipping provider "${providerName}" not registered` };
    }
    try {
      return await provider.createShipment(request);
    } catch (error) {
      logger.error({ err: error, provider: providerName, orderId: request.orderId }, "ShippingService: createShipment error");
      return { success: false, error: String(error) };
    }
  }

  async trackShipment(providerName: string, trackingNumber: string): Promise<TrackingInfo | null> {
    const provider = this.providers.get(providerName);
    if (!provider) return null;
    try {
      return await provider.trackShipment(trackingNumber);
    } catch (error) {
      logger.error({ err: error, provider: providerName, trackingNumber }, "ShippingService: trackShipment error");
      return null;
    }
  }

  async cancelShipment(providerName: string, trackingNumber: string): Promise<{ success: boolean; error?: string }> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return { success: false, error: `Shipping provider "${providerName}" not registered` };
    }
    try {
      return await provider.cancelShipment(trackingNumber);
    } catch (error) {
      logger.error({ err: error, provider: providerName, trackingNumber }, "ShippingService: cancelShipment error");
      return { success: false, error: String(error) };
    }
  }
}

let instance: ShippingService | null = null;

export function getShippingService(): ShippingService {
  if (!instance) {
    instance = new ShippingService();
  }
  return instance;
}

export function initializeShippingService(config: {
  postexApiKey?: string;
  postexApiUrl?: string;
  leopardsApiKey?: string;
  leopardsApiUrl?: string;
  defaultProvider?: string;
}): ShippingService {
  const svc = getShippingService();

  if (config.postexApiKey) {
    svc.registerProviderWithConfig("postex", {
      apiKey: config.postexApiKey,
      apiUrl: config.postexApiUrl,
    });
  }
  if (config.leopardsApiKey) {
    svc.registerProviderWithConfig("leopards", {
      apiKey: config.leopardsApiKey,
      apiUrl: config.leopardsApiUrl,
    });
  }
  if (config.defaultProvider) {
    svc.setDefaultProvider(config.defaultProvider);
  }

  logger.info({ providers: svc.getRegisteredProviders() }, "ShippingService initialized");
  return svc;
}

export const shippingService = getShippingService();
