import { Resend } from "resend";
import { logger } from "./logger";

let resend: Resend | null = null;

const APP_URL = process.env.APP_URL ?? "https://storezen-web.onrender.com";
const EMAIL_FROM = process.env.EMAIL_FROM ?? "Storezen <noreply@storezen.pk>";

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resend) resend = new Resend(apiKey);
  return resend;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderItems(items: Array<{ name: string; quantity: number; price: number }>): string {
  return items
    .map(
      (item) =>
        `<tr><td style="padding: 8px 0; border-bottom:1px solid #eee;">${escapeHtml(item.name)}</td><td style="padding: 8px 0; border-bottom:1px solid #eee; text-align:center;">${item.quantity}</td><td style="padding: 8px 0; border-bottom:1px solid #eee; text-align:right;">Rs. ${item.price.toLocaleString()}</td></tr>`,
    )
    .join("");
}

export async function sendCustomerOrderConfirmationEmail(
  toEmail: string,
  order: {
    id: string;
    customerName: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    total: number;
  },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send customer confirmation");
    return { sent: false, error: "Email not configured" };
  }

  const itemsHtml = renderItems(order.items);

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Order Confirmed — ${storeName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
          <h2>Thank you, ${escapeHtml(order.customerName)}!</h2>
          <p>Your order <strong>#${escapeHtml(order.id)}</strong> has been received and is being processed.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead><tr><th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #333;">Item</th><th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #333;">Qty</th><th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #333;">Price</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align: right; font-size: 18px; font-weight: bold;">Total: Rs. ${order.total.toLocaleString()}</p>
          <p style="color: #666; font-size: 14px; margin-top: 24px;">We'll notify you when your order ships.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send customer order confirmation email");
    return { sent: false, error: msg };
  }
}

export async function sendCustomerOrderShippedEmail(
  toEmail: string,
  order: {
    id: string;
    customerName: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    total: number;
  },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send shipped email to customer");
    return { sent: false, error: "Email not configured" };
  }

  const itemsHtml = renderItems(order.items);

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Order Shipped — ${storeName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
          <h2>Your Order Has Shipped!</h2>
          <p>Hi ${escapeHtml(order.customerName)},</p>
          <p>Your order <strong>#${escapeHtml(order.id)}</strong> is on its way!</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead><tr><th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #333;">Item</th><th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #333;">Qty</th><th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #333;">Price</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align: right; font-size: 18px; font-weight: bold;">Total: Rs. ${order.total.toLocaleString()}</p>
          <p style="color: #666; font-size: 14px; margin-top: 24px;">Track your order on our website for real-time updates.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send customer shipped email");
    return { sent: false, error: msg };
  }
}

export async function sendPasswordResetEmail(
  email: string,
  resetToken: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ email }, "RESEND_API_KEY not configured. Would send reset email");
    logger.warn({ resetUrl: `${APP_URL}/reset-password?token=${resetToken}` }, "Password reset link");
    return { sent: false, error: "Email not configured" };
  }

  const resetUrl = `${APP_URL}/reset-password?token=${encodeURIComponent(resetToken)}`;

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: email,
      subject: "Reset your Storezen password",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Click the link below to reset your password. This link expires in 1 hour.</p>
          <a href="${escapeHtml(resetUrl)}" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 16px 0;">
            Reset Password
          </a>
          <p style="color: #666; font-size: 14px;">
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, email }, "Failed to send password reset email");
    return { sent: false, error: msg };
  }
}

export async function sendOrderShippedEmail(
  toEmail: string,
  order: {
    id: string;
    customerName: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    total: number;
  },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send shipped email");
    return { sent: false, error: "Email not configured" };
  }

  const itemsHtml = renderItems(order.items);

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Order Shipped — ${storeName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
          <h2>Your Order Has Shipped!</h2>
          <p>Hi ${escapeHtml(order.customerName)},</p>
          <p>Your order <strong>#${escapeHtml(order.id)}</strong> is on its way!</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead><tr><th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #333;">Item</th><th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #333;">Qty</th><th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #333;">Price</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align: right; font-size: 18px; font-weight: bold;">Total: Rs. ${order.total.toLocaleString()}</p>
          <p style="color: #666; font-size: 14px; margin-top: 24px;">Track your order on our website for real-time updates.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send shipped email");
    return { sent: false, error: msg };
  }
}

export async function sendOrderConfirmationEmail(
  toEmail: string,
  order: {
    id: string;
    customerName: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    total: number;
  },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send order confirmation");
    return { sent: false, error: "Email not configured" };
  }

  const itemsHtml = renderItems(order.items);

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Order Confirmed — ${storeName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
          <h2>Thank you, ${escapeHtml(order.customerName)}!</h2>
          <p>Your order <strong>#${escapeHtml(order.id)}</strong> has been received and is being processed.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead><tr><th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #333;">Item</th><th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #333;">Qty</th><th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #333;">Price</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="text-align: right; font-size: 18px; font-weight: bold;">Total: Rs. ${order.total.toLocaleString()}</p>
          <p style="color: #666; font-size: 14px; margin-top: 24px;">You will be notified when your order ships.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send order confirmation email");
    return { sent: false, error: msg };
  }
}

export async function sendAbandonedCartEmail(
  toEmail: string,
  data: {
    storeName: string;
    customerName: string;
    items: Array<{ name: string; price: number; qty: number }>;
    summary: string;
  },
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send abandoned cart email");
    return { sent: false, error: "Email not configured" };
  }

  const itemsHtml = data.items
    .slice(0, 6)
    .map(
      (item) =>
        `<tr><td style="padding: 8px 0; border-bottom:1px solid #eee;">${escapeHtml(item.name)}</td><td style="padding: 8px 0; border-bottom:1px solid #eee; text-align:center;">${item.qty}</td><td style="padding: 8px 0; border-bottom:1px solid #eee; text-align:right;">Rs. ${Number(item.price).toLocaleString()}</td></tr>`,
    )
    .join("");

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Complete Your Order — ${data.storeName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
          <h2>You left something behind!</h2>
          <p>Hi ${escapeHtml(data.customerName)},</p>
          <p>You have items waiting in your cart at <strong>${escapeHtml(data.storeName)}</strong>.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead><tr><th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #333;">Item</th><th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #333;">Qty</th><th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #333;">Price</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <p style="margin: 20px 0;"><strong>${escapeHtml(data.summary)}</strong></p>
          <p style="color: #666; font-size: 14px;">COD available — order now and we'll deliver to your doorstep.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send abandoned cart email");
    return { sent: false, error: msg };
  }
}
