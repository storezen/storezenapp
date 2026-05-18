import { logger } from "../../lib/logger";
import { type ShippingProvider, type ShipmentRequest, type ShipmentResponse, type TrackingInfo, type ProviderConfig } from "./provider.types";

function mapStatus(raw: string): string {
  const value = raw.toLowerCase();
  if (value.includes("book") || value.includes("pickup")) return "booked";
  if (value.includes("transit") || value.includes("dispatch")) return "in_transit";
  if (value.includes("out for delivery")) return "out_for_delivery";
  if (value.includes("deliver")) return "delivered";
  if (value.includes("return") || value.includes("cancel") || value.includes("undeliver")) return "failed";
  return "booked";
}

export class PostExProvider implements ShippingProvider {
  readonly name = "PostEx";
  readonly code = "postex";

  private apiKey: string;
  private apiUrl: string;

  constructor(config: ProviderConfig) {
    this.apiKey = config.apiKey;
    this.apiUrl = config.apiUrl ?? "https://api.postex.pk";
  }

  async createShipment(request: ShipmentRequest): Promise<ShipmentResponse> {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const resp = await fetch(`${this.apiUrl}/services/integration/api/order/v3/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: this.apiKey,
        },
        body: JSON.stringify({
          orderRefNumber: request.orderId,
          orderDate: today,
          invoicePayment: request.codAmount,
          invoiceAmount: request.codAmount,
          mobileNumber: request.customerPhone,
          customerName: request.customerName,
          customerAddress: request.customerAddress,
          districtName: request.customerCity,
          weight: request.weight ?? "0.5",
        }),
      });
      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        throw new Error(`PostEx booking failed (${resp.status}): ${body}`);
      }
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      return {
        success: true,
        trackingNumber: String(data.trackingNumber ?? data.consignmentNumber ?? ""),
        bookingId: String(data.bookingId ?? data.orderRefNumber ?? request.orderId),
      };
    } catch (error) {
      logger.error({ err: error, orderId: request.orderId }, "PostExProvider: createShipment failed");
      return { success: false, error: String(error) };
    }
  }

  async trackShipment(trackingNumber: string): Promise<TrackingInfo> {
    try {
      const url = `${this.apiUrl}/services/integration/api/order/v1/track-order/${encodeURIComponent(trackingNumber)}`;
      const resp = await fetch(url, {
        headers: { token: this.apiKey },
      });
      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        throw new Error(`PostEx track failed (${resp.status}): ${body}`);
      }
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      return {
        trackingNumber,
        status: mapStatus(String(data.status ?? data.statusCode ?? "unknown")),
        location: String(data.location ?? data.cityName ?? ""),
        timestamp: String(data.timestamp ?? data.updatedAt ?? new Date().toISOString()),
        events: [],
      };
    } catch (error) {
      logger.error({ err: error, trackingNumber }, "PostExProvider: trackShipment failed");
      return {
        trackingNumber,
        status: "unknown",
        timestamp: new Date().toISOString(),
        events: [],
      };
    }
  }

  async cancelShipment(trackingNumber: string): Promise<{ success: boolean; error?: string }> {
    try {
      const resp = await fetch(`${this.apiUrl}/services/integration/api/order/v1/cancel-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: this.apiKey,
        },
        body: JSON.stringify({ trackingNumber }),
      });
      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        throw new Error(`PostEx cancel failed (${resp.status}): ${body}`);
      }
      return { success: true };
    } catch (error) {
      logger.error({ err: error, trackingNumber }, "PostExProvider: cancelShipment failed");
      return { success: false, error: String(error) };
    }
  }
}
