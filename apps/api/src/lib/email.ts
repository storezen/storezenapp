import { Resend } from "resend";

let resend: Resend | null = null;

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resend) resend = new Resend(apiKey);
  return resend;
}

export async function sendPasswordResetEmail(
  email: string,
  resetToken: string,
): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    console.warn(`[Email] RESEND_API_KEY not configured. Would send reset to ${email}`);
    console.warn(`[Email] Reset link: https://zorvik.pk/reset-password?token=${resetToken}`);
    return { sent: false, error: "Email not configured" };
  }

  const resetUrl = `https://zorvik.pk/reset-password?token=${resetToken}`;

  try {
    await client.emails.send({
      from: "Storezen <noreply@zorvik.pk>",
      to: email,
      subject: "Reset your Storezen password",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Click the link below to reset your password. This link expires in 1 hour.</p>
          <a href="${resetUrl}" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 16px 0;">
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
    console.error("[Email] Failed to send password reset:", msg);
    return { sent: false, error: msg };
  }
}
