import { getWorker, QUEUES } from "../lib/queue";
import { logger } from "../lib/logger";
import { sendEmailVerificationEmail, sendPasswordResetEmail, sendOrderConfirmationEmail, sendCustomerOrderShippedEmail, sendAbandonedCartEmail } from "../lib/email";
import type { EmailJobData } from "../lib/email-queue";

export function startEmailWorker() {
  const worker = getWorker<EmailJobData>(
    QUEUES.EMAIL,
    async (job) => {
      const { type, to, data } = job.data;
      logger.info({ jobId: job.id, type, to }, "Processing email job");

      switch (type) {
        case "verification": {
          const token = data.token as string;
          const storeName = data.storeName as string | undefined;
          await sendEmailVerificationEmail(to, token, storeName);
          break;
        }
        case "password-reset": {
          const token = data.token as string;
          await sendPasswordResetEmail(to, token);
          break;
        }
        case "order-confirmation": {
          const order = data.order as any;
          const storeName = data.storeName as string;
          await sendOrderConfirmationEmail(to, order, storeName);
          break;
        }
        case "order-shipped": {
          const order = data.order as any;
          const storeName = data.storeName as string;
          await sendCustomerOrderShippedEmail(to, order, storeName);
          break;
        }
        case "abandoned-cart": {
          const cartData = data.cartData as any;
          await sendAbandonedCartEmail(to, cartData);
          break;
        }
        default:
          logger.warn({ type }, "Unknown email job type");
      }
    },
    {
      concurrency: 5,
      lockDuration: 30000,
    },
  );

  if (!worker) {
    logger.warn("Email worker not started — REDIS_URL not configured");
    return null;
  }

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id, type: job.data.type }, "Email job completed");
  });

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, type: job?.data?.type, err }, "Email job failed");
  });

  logger.info("Email worker started");
  return worker;
}
