import { getQueue, QUEUES } from "./queue";
import { logger } from "./logger";

export type EmailJobData = {
  type: "verification" | "password-reset" | "order-confirmation" | "order-shipped" | "abandoned-cart";
  to: string;
  data: Record<string, unknown>;
};

export async function enqueueEmail(job: EmailJobData): Promise<boolean> {
  const queue = getQueue(QUEUES.EMAIL);
  if (!queue) {
    logger.warn({ job }, "Email queue unavailable — email will not be queued");
    return false;
  }

  try {
    await queue.add(job.type, job, {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    });
    return true;
  } catch (err) {
    logger.error({ err, job }, "Failed to enqueue email job");
    return false;
  }
}
