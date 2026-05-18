import { logger } from "../../lib/logger";
import { type ShippingProvider, type ShipmentRequest, type ShipmentResponse, type TrackingInfo, type ProviderConfig } from "./provider.types";

function mapStatus(raw: string): string {
  const value = raw.toLowerCase();
  if (value.includes("book") || value.includes("pick")) return "booked";
  if (value.includes("transit") || value.includes("dispatch")) return "in_transit";
  if (value.includes("out for delivery")) return "out_for_delivery";
  if (value.includes("deliver")) return "delivered";
  if (value.includes("return") || value.includes("cancel") || value.includes("undeliver")) return "failed";
  return "booked";
}

export class LeopardsProvider implements ShippingProvider {
  readonly name = "Leopards";
  readonly code = "leopards";

  private apiKey: string;
  private apiUrl: string;

  constructor(config: ProviderConfig) {
    this.apiKey = config.apiKey;
    this.apiUrl = config.apiUrl ?? "https://merchantapi.leopardscourier.com";
  }

  async createShipment(request: ShipmentRequest): Promise<ShipmentResponse> {
    try {
      const resp = await fetch(`${this.apiUrl}/api/bookPacket/format/json/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: this.apiKey,
          booked_packet_reference: request.orderId,
          cod_amount: request.codAmount,
          consignee_name: request.customerName,
          consignee_phone: request.customerPhone,
          consignee_address: request.customerAddress,
          destination_city_name: request.customerCity,
          weight: request.weight ?? "0.5",
        }),
      });
      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        throw new Error(`Leopards booking failed (${resp.status}): ${body}`);
      }
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      const packetList = Array.isArray(data.packet_list) ? (data.packet_list as Record<string, unknown>[]) : [];
      const firstPacket = packetList[0] ?? {};
      return {
        success: true,
        trackingNumber: String(data.track_number ?? firstPacket.track_number ?? ""),
        bookingId: String(data.booked_packet_no ?? firstPacket.booked_packet_no ?? request.orderId),
      };
    } catch (error) {
      logger.error({ err: error, orderId: request.orderId }, "LeopardsProvider: createShipment failed");
      return { success: false, error: String(error) };
    }
  }

  async trackShipment(trackingNumber: string): Promise<TrackingInfo> {
    try {
      const resp = await fetch(`${this.apiUrl}/api/trackBookedPacket/format/json/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: this.apiKey,
          track_numbers: trackingNumber,
        }),
      });
      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        throw new Error(`Leopards track failed (${resp.status}): ${body}`);
      }
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      const item = (Array.isArray(data.packet_list) ? data.packet_list[0] : null) as Record<string, unknown> | null;
      return {
        trackingNumber,
        status: mapStatus(String(item?.booked_packet_status ?? data.status ?? "unknown")),
        location: String(item?.destination_city_name ?? item?.consignee_city ?? ""),
        timestamp: String(item?.last_status_datetime ?? new Date().toISOString()),
        events: [],
      };
    } catch (error) {
      logger.error({ err: error, trackingNumber }, "LeopardsProvider: trackShipment failed");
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
      const resp = await fetch(`${this.apiUrl}/api/cancelPacket/format/json/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: this.apiKey,
          track_number: trackingNumber,
        }),
      });
      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        throw new Error(`Leopards cancel failed (${resp.status}): ${body}`);
      }
      return { success: true };
    } catch (error) {
      logger.error({ err: error, trackingNumber }, "LeopardsProvider: cancelShipment failed");
      return { success: false, error: String(error) };
    }
  }
}
