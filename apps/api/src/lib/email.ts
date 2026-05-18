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

export async function sendEmailVerificationEmail(
  toEmail: string,
  verificationToken: string,
  storeName?: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send verification email");
    return { sent: false, error: "Email not configured" };
  }

  const verifyUrl = `${APP_URL}/verify-email?token=${encodeURIComponent(verificationToken)}`;

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Verify your email${storeName ? ` — ${storeName}` : ""}`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>Welcome${storeName ? ` to ${escapeHtml(storeName)}` : ""}!</h2>
          <p>Click the button below to verify your email address and get started.</p>
          <a href="${escapeHtml(verifyUrl)}" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 16px 0;">
            Verify Email
          </a>
          <p style="color: #666; font-size: 14px;">
            This link expires in 24 hours. If you didn't create an account, you can safely ignore this email.
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send email verification email");
    return { sent: false, error: msg };
  }
}

function renderOrderRow(items: Array<{ name: string; quantity: number; price: number }>): string {
  return items
    .map(
      (item) =>
        `<tr><td style="padding: 8px 0; border-bottom:1px solid #eee;">${escapeHtml(item.name)}</td><td style="padding: 8px 0; border-bottom:1px solid #eee; text-align:center;">${item.quantity}</td><td style="padding: 8px 0; border-bottom:1px solid #eee; text-align:right;">Rs. ${item.price.toLocaleString()}</td></tr>`,
    )
    .join("");
}

function orderEmailLayout(
  headline: string,
  bodyHtml: string,
  customerName: string,
  order: { id: string; items: Array<{ name: string; quantity: number; price: number }>; total: number },
  storeName: string,
): string {
  return `
    <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
      <h2>${headline}</h2>
      <p>Hi ${escapeHtml(customerName)},</p>
      ${bodyHtml}
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead><tr><th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #333;">Item</th><th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #333;">Qty</th><th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #333;">Price</th></tr></thead>
        <tbody>${renderOrderRow(order.items)}</tbody>
      </table>
      <p style="text-align: right; font-size: 18px; font-weight: bold;">Total: Rs. ${Number(order.total).toLocaleString()}</p>
      <p style="color: #666; font-size: 14px; margin-top: 24px;">— ${escapeHtml(storeName)}</p>
    </div>
  `;
}

export async function sendOrderDeliveredEmail(
  toEmail: string,
  order: { id: string; customerName: string; items: Array<{ name: string; quantity: number; price: number }>; total: number },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send delivered email");
    return { sent: false, error: "Email not configured" };
  }
  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Order Delivered — ${storeName}`,
      html: orderEmailLayout(
        "Your order has been delivered!",
        `<p>Your order <strong>#${escapeHtml(order.id)}</strong> has been delivered successfully. Thank you for shopping with us!</p>`,
        order.customerName,
        order,
        storeName,
      ),
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send delivered email");
    return { sent: false, error: msg };
  }
}

export async function sendOrderCancelledEmail(
  toEmail: string,
  order: { id: string; customerName: string; items: Array<{ name: string; quantity: number; price: number }>; total: number },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send cancelled email");
    return { sent: false, error: "Email not configured" };
  }
  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Order Cancelled — ${storeName}`,
      html: orderEmailLayout(
        "Your order has been cancelled",
        `<p>Your order <strong>#${escapeHtml(order.id)}</strong> has been cancelled. If you have any questions, please contact support.</p>`,
        order.customerName,
        order,
        storeName,
      ),
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send cancelled email");
    return { sent: false, error: msg };
  }
}

export async function sendOrderReturnedEmail(
  toEmail: string,
  order: { id: string; customerName: string; items: Array<{ name: string; quantity: number; price: number }>; total: number },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send returned email");
    return { sent: false, error: "Email not configured" };
  }
  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Return Initiated — ${storeName}`,
      html: orderEmailLayout(
        "Return initiated for your order",
        `<p>We've received a return request for order <strong>#${escapeHtml(order.id)}</strong>. We'll process your refund once the items are received.</p>`,
        order.customerName,
        order,
        storeName,
      ),
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send returned email");
    return { sent: false, error: msg };
  }
}

export async function sendOrderRefundedEmail(
  toEmail: string,
  order: { id: string; customerName: string; items: Array<{ name: string; quantity: number; price: number }>; total: number },
  storeName: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send refunded email");
    return { sent: false, error: "Email not configured" };
  }
  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `Refund Processed — ${storeName}`,
      html: orderEmailLayout(
        "Your refund has been processed",
        `<p>The refund for order <strong>#${escapeHtml(order.id)}</strong> has been processed. The amount will be credited to your account within 3-5 business days.</p>`,
        order.customerName,
        order,
        storeName,
      ),
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send refunded email");
    return { sent: false, error: msg };
  }
}

export async function sendLoginAlertEmail(
  toEmail: string,
  loginInfo: { ip: string; time: string; storeName?: string },
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    logger.warn({ toEmail }, "RESEND_API_KEY not configured. Would send login alert");
    return { sent: false, error: "Email not configured" };
  }

  try {
    await client.emails.send({
      from: EMAIL_FROM,
      to: toEmail,
      subject: `New login to your${loginInfo.storeName ? ` ${loginInfo.storeName}` : ""} account`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>New sign-in detected</h2>
          <p>Your account was just signed in to.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr><td style="padding: 8px 0; color: #666;">Time</td><td style="padding: 8px 0; font-weight: 500;">${escapeHtml(loginInfo.time)}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">IP Address</td><td style="padding: 8px 0; font-weight: 500;">${escapeHtml(loginInfo.ip)}</td></tr>
          </table>
          <p style="color: #666; font-size: 14px;">
            If this was you, you can ignore this email. If not, please change your password immediately.
          </p>
          <p style="color: #999; font-size: 12px; margin-top: 24px;">
            This is an automated security alert from Storezen.
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, toEmail }, "Failed to send login alert email");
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
