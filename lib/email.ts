import { logAudit } from "./audit";

export type EmailResult = { sent: boolean; provider: string; reason?: string };

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/**
 * Email provider abstraction.
 * If no provider is configured, messages are logged (never reported as sent).
 * Configure SMTP_URL (or provider-specific env) to enable real delivery.
 */
export async function sendEmail(msg: EmailMessage): Promise<EmailResult> {
  const provider = process.env.EMAIL_PROVIDER || (process.env.SMTP_URL ? "smtp" : "console");
  try {
    if (provider === "console") {
      // Not delivered — logged for development only.
      console.info(`[email:console] to=${msg.to} subject=${msg.subject}`);
      return { sent: false, provider, reason: "no email provider configured" };
    }
    // Real provider wiring (nodemailer/resend/etc.) belongs here in Phase 6.
    // Until implemented, do not claim delivery.
    return { sent: false, provider, reason: "provider not implemented" };
  } catch (e) {
    return { sent: false, provider, reason: e instanceof Error ? e.message : "send failed" };
  }
}

export const emailTemplates = {
  bookingReceived(name: string, reference: string) {
    return {
      subject: `Booking request received — ${reference}`,
      text: `Hi ${name}, we received your booking request ${reference}. Our team will confirm availability and pricing soon.`,
    };
  },
  bookingStatus(name: string, reference: string, status: string) {
    return {
      subject: `Booking ${status.toLowerCase()} — ${reference}`,
      text: `Hi ${name}, the status of your booking ${reference} is now ${status.toLowerCase().replace(/_/g, " ")}.`,
    };
  },
  paymentRecorded(name: string, reference: string, amount: string) {
    return {
      subject: `Payment recorded — ${reference}`,
      text: `Hi ${name}, we recorded a payment of ${amount} for your booking ${reference}.`,
    };
  },
};

export async function notifyEmail(
  to: string | null | undefined,
  template: { subject: string; text: string },
  actorId: string | null
) {
  if (!to) return;
  const res = await sendEmail({ to, subject: template.subject, text: template.text });
  if (!res.sent) {
    logAudit(actorId, "email.skipped", "email", undefined, { to, reason: res.reason });
  }
}