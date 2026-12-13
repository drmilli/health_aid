import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { UsersService } from "../users";
import {
  NOTIFICATION_TRANSPORT,
  NotificationTransport,
} from "../../integrations/notifications/notification.transport";
import { sensitiveNotification } from "../../common/security/sensitive-record-policy";
import {
  NotificationPreferencesDto,
  PushSubscriptionDto,
} from "./notifications.dto";
@Injectable()
export class NotificationsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly users: UsersService,
    @Inject(NOTIFICATION_TRANSPORT)
    private readonly transport: NotificationTransport,
  ) {}
  enqueue(c: PoolClient, userId: string, key: string) {
    return notifyPatient(c, userId, key);
  }
  inbox(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT id,dedupe_key,created_at,read_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [actor, offset],
        )
      ).rows;
      for (const x of r) await audit(c, actor, "notification", x.id, "read");
      return {
        items: r.map(({ dedupe_key, ...x }) => ({ ...x, ...describeNotification(dedupe_key) })),
        offset,
        limit: 50,
      };
    });
  }
  read(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id,read_at",
          [id, actor],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      await audit(c, actor, "notification", id);
      return r;
    });
  }
  preferences(actor: string, d?: NotificationPreferencesDto) {
    return transaction(this.db, async (c) => {
      await c.query(
        "INSERT INTO notification_preferences(user_id) VALUES($1) ON CONFLICT DO NOTHING",
        [actor],
      );
      if (d) {
        const changed = await c.query(
          "UPDATE notification_preferences SET email=$2,sms=$3,push=$4,version=version+1 WHERE user_id=$1 AND version=$5 RETURNING user_id",
          [actor, d.email, d.sms, d.push, d.version],
        );
        if (!changed.rows.length) throw new ConflictException();
      }
      await audit(c, actor, "user", actor, d ? "write" : "read");
      return (
        await c.query(
          "SELECT email,sms,push,version FROM notification_preferences WHERE user_id=$1",
          [actor],
        )
      ).rows[0];
    });
  }
  subscribe(actor: string, d: PushSubscriptionDto) {
    const u = new URL(d.endpoint);
    if (
      u.username ||
      u.password ||
      u.port ||
      ![
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        "web.push.apple.com",
      ].includes(u.hostname)
    )
      throw new BadRequestException();
    if (
      !/^[A-Za-z0-9_-]+$/.test(d.p256dh) ||
      Buffer.from(d.p256dh, "base64url").length !== 65 ||
      !Buffer.from(d.p256dh, "base64url")
        .subarray(0, 1)
        .equals(Buffer.from([4])) ||
      Buffer.from(d.auth, "base64url").length !== 16
    )
      throw new BadRequestException();
    return transaction(this.db, async (c) => {
      const n = await c.query(
        "SELECT count(*)::int n FROM push_subscriptions WHERE user_id=$1",
        [actor],
      );
      if (n.rows[0].n >= 5) throw new ConflictException();
      const r = (
        await c.query(
          "INSERT INTO push_subscriptions(user_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4) ON CONFLICT(endpoint) DO UPDATE SET p256dh=EXCLUDED.p256dh,auth=EXCLUDED.auth WHERE push_subscriptions.user_id=EXCLUDED.user_id RETURNING id",
          [actor, d.endpoint, d.p256dh, d.auth],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "notification", r.id);
      return r;
    });
  }
  unsubscribe(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      await c.query(
        "DELETE FROM push_subscriptions WHERE id=$1 AND user_id=$2",
        [id, actor],
      );
      await audit(c, actor, "notification", id, "delete");
      return { deleted: true };
    });
  }
  async process() {
    let accepted = 0,
      failed = 0,
      skipped = 0;
    for (let i = 0; i < 50; i++) {
      const result = await transaction(this.db, async (c) => {
        const d = (
          await c.query(
            "SELECT d.*,n.user_id FROM notification_deliveries d JOIN notifications n ON n.id=d.notification_id WHERE d.state='pending' AND d.next_attempt_at<=now() ORDER BY d.next_attempt_at,d.id LIMIT 1 FOR UPDATE OF d SKIP LOCKED",
          )
        ).rows[0];
        if (!d) return null;
        // Someone who has never opened their settings gets the defaults, not silence.
        await c.query(
          "INSERT INTO notification_preferences(user_id) VALUES($1) ON CONFLICT DO NOTHING",
          [d.user_id],
        );
        const pref = (
          await c.query(
            "SELECT email,sms,push FROM notification_preferences WHERE user_id=$1",
            [d.user_id],
          )
        ).rows[0];
        const contact = await this.users.notificationContact(c, d.user_id);
        const target: unknown =
          d.channel === "email"
            ? contact?.email
            : d.channel === "sms"
              ? contact?.phone
              : (
                  await c.query(
                    "SELECT endpoint,p256dh,auth FROM push_subscriptions WHERE user_id=$1 ORDER BY id",
                    [d.user_id],
                  )
                ).rows;
        if (
          !pref?.[d.channel] ||
          !contact ||
          !target ||
          (Array.isArray(target) && !target.length)
        ) {
          await c.query(
            "UPDATE notification_deliveries SET state='skipped' WHERE id=$1",
            [d.id],
          );
          return "skipped";
        }
        try {
          const ref = await this.transport.send(d.channel, target, d.id);
          await c.query(
            "UPDATE notification_deliveries SET state='accepted',attempts=attempts+1,provider_reference=$2,accepted_at=now() WHERE id=$1",
            [d.id, ref],
          );
          await audit(c, null, "notification", d.notification_id);
          return "accepted";
        } catch {
          await c.query(
            "UPDATE notification_deliveries SET attempts=attempts+1,state=CASE WHEN attempts>=4 THEN 'failed' ELSE 'pending' END,next_attempt_at=now()+LEAST(3600,power(2,attempts)*60)*interval '1 second' WHERE id=$1",
            [d.id],
          );
          return "failed";
        }
      });
      if (!result) break;
      if (result === "accepted") accepted++;
      else if (result === "skipped") skipped++;
      else failed++;
    }
    return { accepted, failed, skipped };
  }
  retry(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      const row = (
        await c.query(
          "UPDATE notification_deliveries SET state='pending',attempts=0,next_attempt_at=now() WHERE id=$1 AND state='failed' RETURNING notification_id",
          [id],
        )
      ).rows[0];
      if (!row) throw new ConflictException();
      await audit(c, actor, "notification", row.notification_id);
      return { queued: true };
    });
  }
  failures(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT id,channel,state,attempts,next_attempt_at FROM notification_deliveries WHERE state='failed' ORDER BY next_attempt_at,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      await audit(c, actor, "admin", actor, "read");
      return { items: r, offset, limit: 50 };
    });
  }
}

/**
 * Queues an in-app notice plus email, SMS and push for one person. Safe to call twice: the key dedupes it.
 * Usable from any repository inside its own transaction, without injecting the service.
 */
export async function notifyPatient(c: PoolClient, userId: string, key: string) {
  const n = (
    await c.query(
      "INSERT INTO notifications(user_id,dedupe_key) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id",
      [userId, key],
    )
  ).rows[0];
  if (!n) return;
  await c.query(
    "INSERT INTO notification_deliveries(notification_id,channel) SELECT $1,channel FROM unnest(ARRAY['email','sms','push']) channel",
    [n.id],
  );
  await audit(c, null, "notification", n.id);
}

/** Tells the patient behind a refund that it was approved, declined or sent. */
export async function notifyRefund(c: PoolClient, refundId: string, status: string) {
  if (!["approved", "rejected", "completed"].includes(status)) return;
  const p = (
    await c.query(
      "SELECT p.patient_user_id FROM refund_requests r JOIN payments p ON p.id=r.payment_id WHERE r.id=$1",
      [refundId],
    )
  ).rows[0];
  if (p) await notifyPatient(c, p.patient_user_id, `refund-${status}:${refundId}`);
}

/**
 * Inbox text for a notice. Only kinds that reveal nothing clinical get their own wording and a link;
 * anything about care (bookings, prescriptions, tests) keeps the generic "sign in to view" text.
 */
export function describeNotification(key: string): { title: string; body: string; href?: string } {
  const kind = key.split(":")[0] ?? "";
  const known: Record<string, { title: string; body: string; href: string }> = {
    hygiene: { title: "Update on your fumigation request", body: "Your request has a new status.", href: "/hygiene" },
    "hygiene-quote": { title: "Your fumigation price is ready", body: "Review the price and pay to confirm the visit.", href: "/hygiene" },
    "hygiene-scheduled": { title: "Your fumigation visit is booked", body: "Check the date and time in the app.", href: "/hygiene" },
    "hygiene-done": { title: "Fumigation visit completed", body: "Thanks for using Health Aid services.", href: "/hygiene" },
    refund: { title: "Update on your refund", body: "Your refund has a new status.", href: "/wallet" },
    "refund-approved": { title: "Your refund was approved", body: "We'll let you know when the money is on its way.", href: "/wallet" },
    "refund-rejected": { title: "Your refund request was declined", body: "Contact support if you have questions.", href: "/support" },
    "refund-completed": { title: "Your refund has been sent", body: "It can take a few days to show, depending on your bank.", href: "/wallet" },
    equipment: { title: "Update on your equipment order", body: "Your order has a new status.", href: "/equipment" },
    "rental-due": { title: "Your equipment rental is ending soon", body: "Arrange the return or extend it in the app.", href: "/equipment" },
    "wallet-topup": { title: "Wallet topped up", body: "Your new balance is ready to use.", href: "/wallet" },
  };
  return known[kind] ?? sensitiveNotification();
}
