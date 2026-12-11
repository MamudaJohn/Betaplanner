export type SendEmailResult = {
  /** True only when the configured email provider confirmed acceptance. */
  sent: boolean;
  /** True when no provider is configured and the message was only logged. */
  simulated: boolean;
  error?: string;
};

type SendEmailOptions = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

/**
 * Sends email through the Resend API when RESEND_API_KEY is configured.
 * Otherwise the message is logged server-side and reported as simulated, so
 * callers never claim delivery that did not happen.
 */
export async function sendEmail(opts: SendEmailOptions): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "beplannerltd <noreply@beplannerltd.com>";

  if (!apiKey) {
    console.warn("[email] Delivery skipped because RESEND_API_KEY is missing.");
    return { sent: false, simulated: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        ...(opts.html ? { html: opts.html } : {}),
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      console.error(`[email] Resend rejected the message (HTTP ${res.status}).`);
      return { sent: false, simulated: false, error: `Provider error ${res.status}` };
    }
    return { sent: true, simulated: false };
  } catch (err) {
    console.error("Email provider request failed", err);
    return { sent: false, simulated: false, error: "Network error" };
  }
}
