import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import * as webpush from "web-push";
import { z } from "zod";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { sensitiveNotification } from "../../common/security/sensitive-record-policy";
export const NOTIFICATION_TRANSPORT = Symbol("NOTIFICATION_TRANSPORT");
export interface NotificationTransport {
  send(
    channel: "email" | "sms" | "push",
    target: unknown,
    id: string,
  ): Promise<string>;
}
export function pushEndpoint(value: string) {
  const u = new URL(value);
  return (
    u.protocol === "https:" &&
    !u.username &&
    !u.password &&
    !u.port &&
    [
      "fcm.googleapis.com",
      "updates.push.services.mozilla.com",
      "web.push.apple.com",
    ].includes(u.hostname)
  );
}
@Injectable()
export class NotificationHttpTransport implements NotificationTransport {
  constructor(@Inject(ENVIRONMENT) private readonly env: Environment) {}
  async send(channel: "email" | "sms" | "push", target: unknown, id: string) {
    const template = sensitiveNotification();
    try {
      if (channel === "push") {
        if (
          !this.env.VAPID_PUBLIC_KEY ||
          !this.env.VAPID_PRIVATE_KEY ||
          !this.env.VAPID_SUBJECT
        )
          throw new Error();
        const subscriptions = z
          .array(
            z.object({
              endpoint: z.string(),
              p256dh: z.string(),
              auth: z.string(),
            }),
          )
          .min(1)
          .max(5)
          .parse(target);
        for (const s of subscriptions) {
          if (!pushEndpoint(s.endpoint)) throw new Error();
          const request = webpush.generateRequestDetails(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ ...template, tag: id }),
            {
              TTL: 300,
              urgency: "normal",
              topic: createHash("sha256")
                .update(id)
                .digest("base64url")
                .slice(0, 32),
              vapidDetails: {
                subject: this.env.VAPID_SUBJECT,
                publicKey: this.env.VAPID_PUBLIC_KEY,
                privateKey: this.env.VAPID_PRIVATE_KEY,
              },
            },
          );
          const response = await fetch(s.endpoint, {
            method: "POST",
            headers: Object.fromEntries(
              Object.entries(request.headers).map(([k, v]) => [k, String(v)]),
            ),
            body: request.body ? new Uint8Array(request.body) : undefined,
            redirect: "error",
            signal: AbortSignal.timeout(5000),
          });
          await response.body?.cancel();
          if (!response.ok) throw new Error();
        }
        return id;
      }
      if (channel === "sms") {
        if (
          !this.env.AFRICAS_TALKING_API_KEY ||
          !this.env.AFRICAS_TALKING_USERNAME ||
          typeof target !== "string" ||
          !/^\+234[0-9]{10}$/.test(target)
        )
          throw new Error();
        const host =
          this.env.AFRICAS_TALKING_USERNAME === "sandbox"
            ? "api.sandbox.africastalking.com"
            : "api.africastalking.com";
        const body = new URLSearchParams({
          username: this.env.AFRICAS_TALKING_USERNAME,
          to: target,
          message: template.title + ". " + template.body,
          bulkSMSMode: "1",
          ...(this.env.AFRICAS_TALKING_SENDER
            ? { from: this.env.AFRICAS_TALKING_SENDER }
            : {}),
        });
        const response = await fetch(`https://${host}/version1/messaging`, {
          method: "POST",
          headers: {
            apiKey: this.env.AFRICAS_TALKING_API_KEY,
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body,
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error();
        const result = z
          .object({
            SMSMessageData: z.object({
              Recipients: z
                .array(
                  z.object({
                    statusCode: z.literal(101),
                    messageId: z.string().max(200),
                  }),
                )
                .length(1),
            }),
          })
          .parse(await response.json());
        return result.SMSMessageData.Recipients[0]!.messageId;
      }
      if (
        this.env.EMAIL_PROVIDER !== "resend" ||
        !this.env.RESEND_API_KEY ||
        !this.env.EMAIL_FROM ||
        typeof target !== "string"
      )
        throw new Error();
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `notification/${id}`,
        },
        body: JSON.stringify({
          from: this.env.EMAIL_FROM,
          to: [target],
          subject: template.title,
          text: template.body,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error();
      return z.object({ id: z.string().max(200) }).parse(await response.json())
        .id;
    } catch {
      throw new ServiceUnavailableException();
    }
  }
}
