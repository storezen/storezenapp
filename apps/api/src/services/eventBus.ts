/**
 * EVENT BUS
 *
 * Central event system for all order events.
 * Handles event dispatching, storage, and WebSocket broadcasting.
 */

import { EventEmitter } from "events";
import { db, pool } from "../db";
import { orderEventsTable } from "../db/schema";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

// Event types
export type EventType =
  | "order_created"
  | "order_confirmed"
  | "order_status_updated"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "order_returned"
  | "order_refunded"
  // User events
  | "user_registered"
  | "password_reset_requested"
  | "password_reset_completed";

export interface EventRecord {
  id: string;
  orderId: string;
  storeId: string;
  eventType: EventType;
  previousStatus: string | null;
  newStatus: string | null;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

// Event payload for listeners
export interface EventPayload {
  orderId: string;
  storeId: string;
  eventType: EventType;
  previousStatus: string | null;
  newStatus: string | null;
  metadata?: Record<string, unknown>;
  timestamp: number;
}

type EventHandler = (payload: EventPayload) => Promise<void> | void;

/**
 * Event Bus - Singleton pattern
 */
class EventBus {
  private static instance: EventBus;
  private emitter: EventEmitter;
  private handlers: Map<string, EventHandler[]> = new Map();
  private wsClients: Map<string, Set<(event: EventPayload) => void>> = new Map();

  private constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(100);
  }

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  /**
   * Subscribe to specific event type
   */
  on(eventType: EventType, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }

  /**
   * Unsubscribe from event
   */
  off(eventType: EventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Register WebSocket client for store
   */
  registerWSClient(storeId: string, sendFn: (event: EventPayload) => void): void {
    if (!this.wsClients.has(storeId)) {
      this.wsClients.set(storeId, new Set());
    }
    this.wsClients.get(storeId)!.add(sendFn);
  }

  /**
   * Unregister WebSocket client
   */
  unregisterWSClient(storeId: string, sendFn: (event: EventPayload) => void): void {
    const clients = this.wsClients.get(storeId);
    if (clients) {
      clients.delete(sendFn);
    }
  }

  /**
   * Emit event - stores in DB and notifies all subscribers
   */
  async emit(payload: EventPayload): Promise<void> {
    const { orderId, storeId, eventType, previousStatus, newStatus, metadata, timestamp } = payload;

    // 1. Store event in database
    try {
      await pool.query(
        `INSERT INTO order_events (id, order_id, store_id, event_type, previous_status, new_status, metadata, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [randomUUID(), orderId, storeId, eventType, previousStatus, newStatus, JSON.stringify(metadata || {}), new Date(timestamp)],
      );
    } catch (error) {
      logger.error({ err: error, orderId, eventType }, "EventBus: Failed to store event");
    }

    // 2. Emit to local handlers (non-blocking)
    this.emitter.emit(eventType, payload);

    // Execute registered handlers
    const handlers = this.handlers.get(eventType) || [];
    for (const handler of handlers) {
      try {
        await handler(payload);
      } catch (error) {
        logger.error({ err: error, eventType }, "EventBus: Handler error");
      }
    }

    // 3. Broadcast to WebSocket clients (non-blocking)
    const clients = this.wsClients.get(storeId);
    if (clients) {
      const wsPayload = { ...payload, timestamp };
      for (const clientSend of clients) {
        try {
          clientSend(wsPayload);
        } catch (error) {
          logger.error({ err: error, storeId }, "EventBus: WebSocket send error");
        }
      }
    }

    // Also broadcast to all stores (for admin dashboard)
    const allClients = this.wsClients.get("*");
    if (allClients) {
      for (const clientSend of allClients) {
        try {
          clientSend(payload);
        } catch (error) {
          logger.error({ err: error }, "EventBus: Broadcast WebSocket error");
        }
      }
    }
  }

  /**
   * Get event history for an order
   */
  async getOrderEvents(orderId: string): Promise<EventRecord[]> {
    const events = await db
      .select()
      .from(orderEventsTable)
      .where(eq(orderEventsTable.orderId, orderId))
      .orderBy(orderEventsTable.createdAt);

    return events as EventRecord[];
  }

  /**
   * Get recent events for a store
   */
  async getStoreEvents(storeId: string, limit = 50): Promise<EventRecord[]> {
    const events = await db
      .select()
      .from(orderEventsTable)
      .where(eq(orderEventsTable.storeId, storeId))
      .orderBy(orderEventsTable.createdAt)
      .limit(limit);

    return (events as EventRecord[]).reverse();
  }
}

export const eventBus = EventBus.getInstance();

/**
 * Helper function to emit order event
 */
export function emitOrderEvent(
  orderId: string,
  storeId: string,
  eventType: EventType,
  previousStatus: string | null,
  newStatus: string | null,
  metadata?: Record<string, unknown>
): void {
  eventBus.emit({
    orderId,
    storeId,
    eventType,
    previousStatus,
    newStatus,
    metadata,
    timestamp: Date.now(),
  });
}

export function emitUserEvent(
  eventType: EventType,
  userId: string,
  metadata?: Record<string, unknown>
): void {
  eventBus.emit({
    orderId: userId,
    storeId: metadata?.storeId as string || "system",
    eventType,
    previousStatus: null,
    newStatus: null,
    metadata,
    timestamp: Date.now(),
  });
}