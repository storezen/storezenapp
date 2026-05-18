import { Router } from "express";
import { handleStripeWebhook } from "../services/billing.service";

const router = Router();

// Stripe webhook must be raw body (not JSON-parsed) for signature verification.
// This route is mounted BEFORE express.json() in app.ts.
router.post("/stripe/webhook", async (req, res) => {
  try {
    const signature = req.headers["stripe-signature"];
    if (!signature || typeof signature !== "string") {
      res.status(400).json({ error: "Missing stripe-signature header" });
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const body = Buffer.concat(chunks);
    const result = await handleStripeWebhook(body, signature);
    res.json(result);
  } catch (error: any) {
    const status = error.type === "StripeSignatureVerificationError" ? 400 : 500;
    res.status(status).json({ error: error.message });
  }
});

export default router;
