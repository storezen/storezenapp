export interface ShipmentRequest {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  weight?: string;
  pieces?: number;
  codAmount: number;
  remarks?: string;
}

export interface ShipmentResponse {
  success: boolean;
  trackingNumber?: string;
  bookingId?: string;
  labelUrl?: string;
  error?: string;
}

export interface TrackingEvent {
  status: string;
  location: string;
  timestamp: string;
}

export interface TrackingInfo {
  trackingNumber: string;
  status: string;
  location?: string;
  timestamp: string;
  estimatedDelivery?: string;
  events: TrackingEvent[];
}

export interface ShippingProvider {
  readonly name: string;
  readonly code: string;

  createShipment(request: ShipmentRequest): Promise<ShipmentResponse>;

  trackShipment(trackingNumber: string): Promise<TrackingInfo>;

  cancelShipment(trackingNumber: string): Promise<{ success: boolean; error?: string }>;
}

export interface ProviderConfig {
  apiKey: string;
  apiUrl?: string;
  [key: string]: unknown;
}
