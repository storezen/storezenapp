import { Resend } from "resend";
import { logger } from "./logger";

let resend: Resend | null = null;

const APP_URL = process.env.APP_URL ?? "https://zorvik.pk";
const EMAIL_FROM = process.env.EMAIL_FROM ?? "Storezen <noreply@zorvik.pk>";

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resend) resend = new Resend(apiKey);
  return resend;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
