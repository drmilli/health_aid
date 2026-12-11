import { createHash } from "node:crypto";
import { createTransport, type Transporter } from "nodemailer";
import { z } from "zod";
import { parseSender, type Environment } from "../../config/environment";

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  /** Optional branded version; mail apps show it, and fall back to `text`. */
  html?: string;
  /** Stable per message, so a retry can be recognised as the same email. */
  idempotencyKey: string;
}

let gmail: { key: string; transport: Transporter } | null = null;

/** One pooled connection to Gmail per account, reused across sends. */
function gmailTransport(user: string, password: string): Transporter {
  const key = createHash("sha256").update(`${user}\n${password}`).digest("hex");
  if (gmail?.key !== key) {
    gmail?.transport.close();
    gmail = {
      key,
      transport: createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user, pass: password },
        pool: true,
        maxConnections: 2,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        // Message content and addresses must never reach logs.
        logger: false,
        debug: false,
      }),
    };
  }
  return gmail.transport;
}

/** Who the email is from: EMAIL_FROM if set, otherwise the Gmail account itself. */
export function senderAddress(env: Environment): string | undefined {
  if (env.EMAIL_FROM) return env.EMAIL_FROM;
  if (env.EMAIL_PROVIDER === "gmail" && env.GMAIL_USER)
    return `Health Aid <${env.GMAIL_USER}>`;
  // Apps Script always sends from the script owner's Gmail; only the display name is ours.
  return env.EMAIL_PROVIDER === "appsscript" ? "Health Aid" : undefined;
}

/**
 * Sends one plain-text email with the configured provider and returns the provider's message id.
 * Throws a generic error on any failure; callers turn that into a 503 or a retry. Never logs.
 */
export async function sendEmail(
  env: Environment,
  email: OutgoingEmail,
): Promise<string> {
  const from = senderAddress(env);
  if (!from) throw new Error("Email not configured");
  if (env.EMAIL_PROVIDER === "gmail") {
    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD)
      throw new Error("Email not configured");
    const domain = env.GMAIL_USER.split("@")[1] ?? "health-aid.invalid";
    // Gmail has no idempotency header; a Message-ID derived from the key lets mail clients
    // collapse an accidental duplicate.
    const messageId = `<${createHash("sha256").update(email.idempotencyKey).digest("hex").slice(0, 32)}@${domain}>`;
    const info = await gmailTransport(
      env.GMAIL_USER,
      env.GMAIL_APP_PASSWORD,
    ).sendMail({
      from,
      to: email.to,
      subject: email.subject,
      text: email.text,
      ...(email.html ? { html: email.html } : {}),
      messageId,
    });
    if ((info.rejected?.length ?? 0) > 0) throw new Error("Rejected");
    return String(info.messageId ?? messageId).slice(0, 200);
  }
  if (env.EMAIL_PROVIDER === "resend") {
    if (!env.RESEND_API_KEY) throw new Error("Email not configured");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": email.idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        ...(email.html ? { html: email.html } : {}),
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Rejected");
    return z.object({ id: z.string().max(200) }).parse(await response.json())
      .id;
  }
  if (env.EMAIL_PROVIDER === "brevo") {
    const sender = parseSender(from);
    if (!env.BREVO_API_KEY || !sender) throw new Error("Email not configured");
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: sender.email, name: sender.name ?? "Health Aid" },
        to: [{ email: email.to }],
        subject: email.subject,
        textContent: email.text,
        ...(email.html ? { htmlContent: email.html } : {}),
        // Lets a duplicate be recognised in Brevo's logs; Brevo has no idempotency key.
        headers: {
          "X-Health-Aid-Message": createHash("sha256").update(email.idempotencyKey).digest("hex").slice(0, 32),
        },
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Rejected");
    return z.object({ messageId: z.string().max(200) }).parse(await response.json())
      .messageId;
  }
  if (env.EMAIL_PROVIDER === "appsscript") {
    if (!env.APPS_SCRIPT_URL || !env.APPS_SCRIPT_SECRET)
      throw new Error("Email not configured");
    // The secret travels in the body, never the URL. Apps Script answers a POST with a redirect
    // to script.googleusercontent.com, where the script's JSON reply is read.
    const response = await fetch(env.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: env.APPS_SCRIPT_SECRET,
        to: email.to,
        subject: email.subject,
        text: email.text,
        ...(email.html ? { html: email.html } : {}),
        name: from.replace(/\s*<.*$/, "").slice(0, 60) || "Health Aid",
        idempotencyKey: email.idempotencyKey,
      }),
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    const host = new URL(response.url || env.APPS_SCRIPT_URL).hostname;
    if (
      !response.ok ||
      !["script.google.com", "script.googleusercontent.com"].includes(host)
    )
      throw new Error("Rejected");
    const reply = z
      .object({ ok: z.literal(true), id: z.string().max(200) })
      .safeParse(await response.json().catch(() => null));
    if (!reply.success) throw new Error("Rejected");
    return reply.data.id;
  }
  throw new Error("Email not configured");
}
