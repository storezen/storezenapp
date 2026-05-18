import { Queue, Worker, type WorkerOptions } from "bullmq";
import Redis from "ioredis";
import { logger } from "./logger";

let connection: Redis | null = null;

export const QUEUES = {
  EMAIL: "email",
  NOTIFICATIONS: "notifications",
  ANALYTICS: "analytics",
} as const;

function getConnection(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) {
    return null;
  }
  if (!connection) {
    connection = new Redis(url, {
      maxRetriesPerRequest: null,
      enableOfflineQueue: false,
    });
    connection.on("error", (err) => {
      logger.warn({ err }, "BullMQ Redis connection error");
    });
  }
  return connection;
}

export function getQueue(name: string): Queue | null {
  const conn = getConnection();
  if (!conn) {
    logger.warn("BullMQ: REDIS_URL not set — queue unavailable");
    return null;
  }
  return new Queue(name, { connection: conn });
}

export function getWorker<T = unknown>(
  name: string,
  processor: (job: import("bullmq").Job<T>) => Promise<void>,
  opts?: Partial<WorkerOptions>,
): Worker<T> | null {
  const conn = getConnection();
  if (!conn) {
    logger.warn("BullMQ: REDIS_URL not set — worker unavailable");
    return null;
  }
  return new Worker<T>(name, processor, {
    connection: conn,
    ...opts,
  });
}

export async function pingQueueConnection(): Promise<boolean> {
  const conn = getConnection();
  if (!conn) return false;
  try {
    await conn.ping();
    return true;
  } catch {
    return false;
  }
}

export async function closeQueueConnection(): Promise<void> {
  if (connection) {
    try {
      await connection.quit();
    } catch (err) {
      logger.warn({ err }, "Error closing BullMQ Redis connection");
    }
    connection = null;
  }
}
