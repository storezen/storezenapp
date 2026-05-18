import { eventBus, type EventPayload } from "./eventBus";
import { io } from "../app";

const registeredSenders = new Map<string, Set<(event: EventPayload) => void>>();

export function initializeWebSocket() {
  io.on("connection", (socket) => {
    const storeId = socket.handshake.query.storeId as string;
    const socketUser = (socket as any).user;

    if (storeId) {
      const sendFn = (event: EventPayload) => {
        socket.emit("order_event", event);
      };
      eventBus.registerWSClient(storeId, sendFn);

      if (!registeredSenders.has(storeId)) {
        registeredSenders.set(storeId, new Set());
      }
      registeredSenders.get(storeId)!.add(sendFn);

      socket.on("disconnect", () => {
        eventBus.unregisterWSClient(storeId, sendFn);
        const senders = registeredSenders.get(storeId);
        if (senders) {
          senders.delete(sendFn);
          if (senders.size === 0) registeredSenders.delete(storeId);
        }
      });
    }

    socket.on("subscribe_order", (orderId: string) => {
      if (!socketUser) return;
      socket.join(`order:${orderId}`);
    });

    socket.on("unsubscribe_order", (orderId: string) => {
      socket.leave(`order:${orderId}`);
    });

    socket.on("ping", () => {
      socket.emit("pong", { timestamp: Date.now() });
    });
  });

  eventBus.on("order_status_updated", (payload: EventPayload) => {
    io.to(`order_${payload.orderId}`).emit("order_event", payload);
  });
}

export function getStoreClientCount(storeId: string): number {
  const room = io.sockets.adapter.rooms.get(`store:${storeId}`);
  return room?.size ?? 0;
}

export function getActiveStores(): string[] {
  const rooms = io.sockets.adapter.rooms;
  const stores: string[] = [];
  for (const [key] of rooms) {
    if (key.startsWith("store:")) stores.push(key.slice(6));
  }
  return stores;
}

export function broadcastToAllStores(event: EventPayload) {
  io.emit("order_event", event);
}

export function sendToClient(storeId: string, clientId: string, event: EventPayload) {
  const sockets = io.sockets.adapter.rooms.get(`store:${storeId}`);
  if (!sockets) return;
  for (const socketId of sockets) {
    if (socketId === clientId) {
      io.to(socketId).emit("order_event", event);
      break;
    }
  }
}
