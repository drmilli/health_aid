import { notifyPatient } from "../notifications/notifications.service";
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
import {
  PAYMENT_GATEWAY,
  PaymentGateway,
  type PaymentProvider,
} from "../../integrations/payments/payment.gateway";
import { ENVIRONMENT, type Environment } from "../../config/environment";
import { PaymentsService } from "../payments/payments.service";
import { UsersService } from "../users";
import type { Identity } from "../auth/auth.types";
import {
  WalletPolicyDto,
  TopupDto,
  WalletSpendDto,
  PromotionDto,
  FreezeDto,
} from "./wallet.dto";
@Injectable()
export class WalletService {
  constructor(
    private readonly db: DatabaseService,
    private readonly payments: PaymentsService,
    private readonly users: UsersService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}
  /** Whop when it is switched on for naira, otherwise Paystack. */
  private topupProvider(): PaymentProvider {
    return this.env.WHOP_NGN_ENABLED === "true" ? "whop" : "paystack";
  }
  /** The limits in force now (or none), and whether top-ups can reach a payment page. */
  currentPolicy(actor: string) {
    return transaction(this.db, async (c) => {
      const p = (
        await c.query(
          "SELECT id,enabled,max_balance_minor,max_transaction_minor,evidence_reference,created_at FROM wallet_policies ORDER BY created_at DESC,id DESC LIMIT 1",
        )
      ).rows[0];
      if (p) await audit(c, actor, "wallet", p.id, "read");
      const provider = this.topupProvider();
      return {
        policy: p ?? null,
        provider,
        providerReady:
          provider === "whop"
            ? Boolean(
                this.env.WHOP_API_KEY &&
                this.env.WHOP_ACCOUNT_ID &&
                this.env.WHOP_WEBHOOK_SECRET,
              )
            : Boolean(this.env.PAYSTACK_SECRET_KEY),
      };
    });
  }
  policy(actor: string, d: WalletPolicyDto) {
    return transaction(this.db, async (c) => {
      if (d.maxTransactionMinor > d.maxBalanceMinor)
        throw new BadRequestException();
      const r = (
        await c.query(
          "INSERT INTO wallet_policies(enabled,max_balance_minor,max_transaction_minor,evidence_reference,created_by) VALUES($1,$2,$3,$4,$5) RETURNING *",
          [
            d.enabled,
            d.maxBalanceMinor,
            d.maxTransactionMinor,
            d.evidenceReference,
            actor,
          ],
        )
      ).rows[0];
      await audit(c, actor, "wallet", r.id);
      return r;
    });
  }
  private async lock(c: PoolClient, user: string) {
    if (
      !(
        await c.query(
          "SELECT id FROM users WHERE id=$1 AND status='active' FOR NO KEY UPDATE",
          [user],
        )
      ).rows.length
    )
      throw new NotFoundException();
    await c.query(
      "INSERT INTO wallet_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING",
      [user],
    );
    const a = (
      await c.query(
        "SELECT * FROM wallet_accounts WHERE user_id=$1 FOR UPDATE",
        [user],
      )
    ).rows[0];
    return a;
  }
  private async limits(c: PoolClient, user: string) {
    const a = await this.lock(c, user);
    await this.users.assertCurrentConsentInTransaction(c, user);
    const p = (
      await c.query(
        "SELECT * FROM wallet_policies ORDER BY created_at DESC,id DESC LIMIT 1 FOR SHARE",
      )
    ).rows[0];
    if (!p?.enabled || a.frozen) throw new ConflictException();
    return p;
  }
  private async balance(c: PoolClient, user: string) {
    return Number(
      (
        await c.query(
          "SELECT COALESCE(sum(amount_minor),0) AS balance FROM wallet_entries WHERE user_id=$1",
          [user],
        )
      ).rows[0].balance,
    );
  }
  private async post(
    c: PoolClient,
    user: string,
    amount: number,
    kind: string,
    ref: string,
    p: { max_transaction_minor: number; max_balance_minor: number },
  ) {
    const b = await this.balance(c, user);
    if (
      !Number.isSafeInteger(amount) ||
      !amount ||
      Math.abs(amount) > p.max_transaction_minor ||
      b + amount < 0 ||
      b + amount > p.max_balance_minor
    )
      throw new ConflictException();
    await c.query(
      "INSERT INTO wallet_entries(user_id,amount_minor,kind,reference) VALUES($1,$2,$3,$4)",
      [user, amount, kind, ref],
    );
    await audit(c, user, "wallet", ref);
  }
  /**
   * Moves money in or out of a wallet inside someone else's transaction, under the wallet limits.
   * Used for Health Aid's own services (fumigation): a negative amount is a purchase, positive a refund.
   */
  async postInTransaction(c: PoolClient, user: string, amount: number, kind: "purchase" | "refund", ref: string) {
    const p = await this.limits(c, user);
    await this.post(c, user, amount, kind, ref, p);
    return this.balance(c, user);
  }
  read(user: string, offset: number) {
    return transaction(this.db, async (c) => {
      const a = await this.lock(c, user);
      const b = await this.balance(c, user);
      const items = (
        await c.query(
          "SELECT * FROM wallet_entries WHERE user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [user, offset],
        )
      ).rows;
      await audit(c, user, "wallet", user, "read");
      return {
        currency: "NGN",
        balanceMinor: b,
        frozen: a.frozen,
        items,
        offset,
        limit: 50,
      };
    });
  }
  async topup(i: Identity, d: TopupDto) {
    const r = await transaction(this.db, async (c) => {
      const p = await this.limits(c, i.userId);
      const old = (
        await c.query(
          "SELECT * FROM wallet_topups WHERE user_id=$1 AND request_key=$2",
          [i.userId, d.requestKey],
        )
      ).rows[0];
      if (old) {
        if (old.amount_minor !== d.amountMinor) throw new ConflictException();
        return old;
      }
      if (
        d.amountMinor > p.max_transaction_minor ||
        (await this.balance(c, i.userId)) + d.amountMinor > p.max_balance_minor
      )
        throw new ConflictException();
      // Reserve headroom for every pending top-up, avoiding knowingly accepting excess funds.
      const pending = Number(
        (
          await c.query(
            "SELECT COALESCE(sum(amount_minor),0) AS n FROM wallet_topups WHERE user_id=$1 AND status='pending'",
            [i.userId],
          )
        ).rows[0].n,
      );
      if (
        pending + (await this.balance(c, i.userId)) + d.amountMinor >
        p.max_balance_minor
      )
        throw new ConflictException();
      const out = (
        await c.query(
          "INSERT INTO wallet_topups(user_id,request_key,amount_minor,provider) VALUES($1,$2,$3,$4) RETURNING *",
          [i.userId, d.requestKey, d.amountMinor, this.topupProvider()],
        )
      ).rows[0];
      await audit(c, i.userId, "wallet", out.id);
      return out;
    });
    if (!r.checkout_url && r.status === "pending") {
      const url = await this.gateway.checkout(r.provider, {
        id: r.id,
        amount: r.amount_minor,
        email: i.email,
      });
      await transaction(this.db, async (c) => {
        await c.query(
          "UPDATE wallet_topups SET checkout_url=COALESCE(checkout_url,$2) WHERE id=$1",
          [r.id, url],
        );
      });
    }
    return this.topupRead(i.userId, r.id);
  }
  topupRead(user: string, id: string) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT * FROM wallet_topups WHERE id=$1 AND user_id=$2",
          [id, user],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      await audit(c, user, "wallet", id, "read");
      return r;
    });
  }
  async reconcile(user: string, id: string) {
    const t = await this.topupRead(user, id);
    // Whop looks payments up by its own id, which arrives with its webhook. Until then it stays pending.
    if (t.provider === "whop" && !t.external_reference) return t;
    const v = await this.gateway.verify(
      t.provider,
      t.provider === "whop" ? t.external_reference : id,
    );
    await transaction(this.db, async (c) => {
      await this.lock(c, user);
      const r = (
        await c.query(
          "SELECT * FROM wallet_topups WHERE id=$1 AND user_id=$2 FOR UPDATE",
          [id, user],
        )
      ).rows[0];
      if (r.status === "credited") {
        if (
          v.reversed ||
          v.reference !== id ||
          v.currency !== "NGN" ||
          v.amount !== r.amount_minor ||
          v.externalId !== r.external_reference ||
          !v.paid
        ) {
          await c.query(
            "UPDATE wallet_accounts SET frozen=true WHERE user_id=$1",
            [user],
          );
          await c.query(
            "UPDATE wallet_topups SET status='review_required' WHERE id=$1",
            [id],
          );
          await audit(c, user, "wallet", id);
        }
        return;
      }
      if (r.status !== "pending") throw new ConflictException();
      const p = await this.limits(c, user);
      if (
        v.reference !== id ||
        v.currency !== "NGN" ||
        v.amount !== r.amount_minor ||
        v.reversed
      ) {
        await c.query(
          "UPDATE wallet_topups SET status='review_required' WHERE id=$1",
          [id],
        );
        await audit(c, user, "wallet", id);
        return;
      }
      if (!v.paid || !v.externalId) throw new ConflictException();
      await this.post(c, user, r.amount_minor, "topup", id, p);
      await c.query(
        "UPDATE wallet_topups SET status='credited',external_reference=$2 WHERE id=$1",
        [id, v.externalId],
      );
      await notifyPatient(c, user, "wallet-topup:" + id);
    });
    return this.topupRead(user, id);
  }
  async processTopups() {
    const rows = await transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT id,user_id FROM wallet_topups WHERE status IN ('pending','credited') AND next_check_at<=now() ORDER BY next_check_at,id LIMIT 50 FOR UPDATE SKIP LOCKED",
        )
      ).rows;
      for (const x of r)
        await c.query(
          "UPDATE wallet_topups SET next_check_at=now()+CASE WHEN status='credited' THEN interval '1 hour' ELSE interval '5 minutes' END WHERE id=$1",
          [x.id],
        );
      return r;
    });
    let processed = 0,
      failed = 0;
    for (const r of rows) {
      try {
        await this.reconcile(r.user_id, r.id);
        processed++;
      } catch {
        failed++;
      }
    }
    return { processed, failed };
  }
  reviewQueue(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          "SELECT id,user_id,amount_minor,status,created_at FROM wallet_topups WHERE status='review_required' ORDER BY created_at,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      for (const r of items) await audit(c, actor, "wallet", r.id, "read");
      return { items, offset, limit: 50 };
    });
  }
  spend(i: Identity, d: WalletSpendDto) {
    return transaction(this.db, async (c) => {
      const p = await this.limits(c, i.userId);
      const result = await this.payments.walletPurchase(
        c,
        i.userId,
        d.requestKey,
        d.bookingId,
        d.pharmacyOrderId,
        d.equipmentOrderId,
      );
      if (result.created)
        await this.post(
          c,
          i.userId,
          -result.payment.amount_minor,
          "purchase",
          result.payment.id,
          p,
        );
      return {
        paymentId: result.payment.id,
        balanceMinor: await this.balance(c, i.userId),
        currency: "NGN",
      };
    });
  }
  refund(user: string, paymentId: string) {
    return transaction(this.db, async (c) => {
      const p = await this.limits(c, user);
      const old = (
        await c.query(
          "SELECT e.* FROM wallet_entries e JOIN refund_requests r ON r.id=e.reference WHERE r.payment_id=$1 AND e.user_id=$2 AND e.kind='refund'",
          [paymentId, user],
        )
      ).rows[0];
      if (old) return old;
      const r = await this.payments.walletRefund(c, user, paymentId);
      await this.post(c, user, r.amount, "refund", r.reference, p);
      return { credited: true, balanceMinor: await this.balance(c, user) };
    });
  }
  promote(actor: string, d: PromotionDto) {
    return transaction(this.db, async (c) => {
      await this.lock(c, d.userId);
      const old = (
        await c.query("SELECT * FROM wallet_promotions WHERE request_key=$1", [
          d.requestKey,
        ])
      ).rows[0];
      if (old) {
        if (
          old.user_id !== d.userId ||
          old.amount_minor !== d.amountMinor ||
          old.proposed_by !== actor ||
          old.evidence_reference !== d.evidenceReference
        )
          throw new ConflictException();
        return old;
      }
      const r = (
        await c.query(
          "INSERT INTO wallet_promotions(user_id,request_key,amount_minor,proposed_by,evidence_reference) VALUES($1,$2,$3,$4,$5) RETURNING *",
          [d.userId, d.requestKey, d.amountMinor, actor, d.evidenceReference],
        )
      ).rows[0];
      await audit(c, actor, "wallet", r.id);
      return r;
    });
  }
  approve(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      const seed = (
        await c.query("SELECT user_id FROM wallet_promotions WHERE id=$1", [id])
      ).rows[0];
      if (!seed) throw new NotFoundException();
      const p = await this.limits(c, seed.user_id);
      const r = (
        await c.query(
          "SELECT * FROM wallet_promotions WHERE id=$1 FOR UPDATE",
          [id],
        )
      ).rows[0];
      if (r.proposed_by === actor) throw new ConflictException();
      if (!r.approved_by) {
        await this.post(c, r.user_id, r.amount_minor, "promotion", id, p);
        await c.query(
          "UPDATE wallet_promotions SET approved_by=$2 WHERE id=$1",
          [id, actor],
        );
        await audit(c, actor, "wallet", id);
      }
      return { approved: true };
    });
  }
  freeze(actor: string, user: string, d: FreezeDto) {
    return transaction(this.db, async (c) => {
      await this.lock(c, user);
      if (
        !d.frozen &&
        (
          await c.query(
            "SELECT 1 FROM wallet_topups t JOIN wallet_entries e ON e.reference=t.id AND e.kind='topup' WHERE t.user_id=$1 AND t.status='review_required'",
            [user],
          )
        ).rows.length
      )
        throw new ConflictException();
      await c.query("UPDATE wallet_accounts SET frozen=$2 WHERE user_id=$1", [
        user,
        d.frozen,
      ]);
      await c.query(
        "INSERT INTO admin_actions(actor_id,target_user_id,action,evidence_reference) VALUES($1,$2,$3,$4)",
        [
          actor,
          user,
          d.frozen ? "wallet_freeze" : "wallet_unfreeze",
          d.evidenceReference,
        ],
      );
      await audit(c, actor, "wallet", user);
      return { frozen: d.frozen };
    });
  }
}
