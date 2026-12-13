import { Injectable, NotFoundException } from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { audit, transaction } from "../../database/transaction";

/** The clinician's own provider profile id, or 404 if they don't have one yet. */
async function providerId(c: PoolClient, user: string): Promise<string> {
  const p = (await c.query("SELECT id FROM provider_profiles WHERE user_id=$1", [user])).rows[0];
  if (!p) throw new NotFoundException();
  return p.id;
}

/** A patient's display name for staff lists: first name and last initial only. */
const patientName = `(SELECT up.first_name || ' ' || left(up.last_name,1) || '.' FROM user_profiles up WHERE up.user_id=x.patient_user_id)`;

/**
 * Read-only lists behind the staff portal's clinician, partner and admin screens.
 * Each list is limited to what the caller already works with, and every read is audited.
 */
@Injectable()
export class WorkspaceService {
  constructor(private readonly db: DatabaseService) {}

  /** Patients this clinician has booked or seen: name, visit count, last and next visit. No clinical detail. */
  patients(actor: string) {
    return transaction(this.db, async (c) => {
      const pid = await providerId(c, actor);
      const items = (
        await c.query(
          `WITH x AS (
             SELECT b.patient_user_id, s.starts_at AS at FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id
               WHERE s.provider_id=$1 AND b.status='confirmed'
             UNION ALL
             SELECT patient_user_id, created_at FROM consultations WHERE provider_user_id=$2 AND state IN ('active','completed') AND booking_id IS NULL
           )
           SELECT x.patient_user_id AS "patientId", ${patientName} AS name, count(*)::int AS visits,
             max(x.at) FILTER (WHERE x.at<=now()) AS "lastVisit", min(x.at) FILTER (WHERE x.at>now()) AS "nextVisit"
           FROM x GROUP BY x.patient_user_id ORDER BY min(x.at) FILTER (WHERE x.at>now()) NULLS LAST, max(x.at) DESC LIMIT 200`,
          [pid, actor],
        )
      ).rows;
      for (const i of items) await audit(c, actor, "user", i.patientId, "read");
      return { items };
    });
  }

  /** Prescriptions or referrals this clinician wrote, newest first. */
  artifacts(actor: string, kind: "prescription" | "referral") {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT a.id,a.status,a.content,a.created_at AS "createdAt",a.reviewed_at AS "reviewedAt",x.patient_user_id AS "patientId",${patientName} AS "patientName",
             CASE WHEN a.kind='referral' THEN (SELECT o.name FROM organizations o WHERE o.id::text=a.content->>'targetOrganizationId') END AS "targetName"
           FROM clinical_artifacts a JOIN consultations x ON x.id=a.consultation_id
           WHERE a.author_user_id=$1 AND a.kind=$2 ORDER BY a.created_at DESC LIMIT 100`,
          [actor, kind],
        )
      ).rows;
      for (const i of items) await audit(c, actor, "clinical_artifact", i.id, "read");
      return { items };
    });
  }

  /** Paid bookings for this clinician's services, with the payout status of each. */
  earnings(actor: string) {
    return transaction(this.db, async (c) => {
      const pid = await providerId(c, actor);
      const items = (
        await c.query(
          `SELECT p.id,p.amount_minor AS "amountMinor",p.paid_at AS "paidAt",d.name AS service,s.starts_at AS "visitAt",
             st.status AS "payoutStatus",st.net_minor AS "netMinor",st.commission_minor AS "commissionMinor",st.available_at AS "availableAt"
           FROM payments p JOIN bookings b ON b.id=p.booking_id JOIN appointment_slots s ON s.id=b.slot_id JOIN directory_services d ON d.id=s.service_id
           LEFT JOIN settlements st ON st.payment_id=p.id
           WHERE s.provider_id=$1 AND p.status='paid' ORDER BY p.paid_at DESC LIMIT 200`,
          [pid],
        )
      ).rows;
      const sum = (f: (i: (typeof items)[number]) => boolean, k: string) =>
        items.filter(f).reduce((t, i) => t + Number(i[k] ?? 0), 0);
      await audit(c, actor, "provider", pid, "read");
      return {
        items,
        totals: {
          grossMinor: sum(() => true, "amountMinor"),
          paidOutMinor: sum((i) => i.payoutStatus === "paid", "netMinor"),
          pendingMinor: sum((i) => i.payoutStatus === "held" || i.payoutStatus === "approved", "netMinor"),
        },
      };
    });
  }

  /** Published reviews about this clinician's services: rating, text and month only. */
  reviews(actor: string) {
    return transaction(this.db, async (c) => {
      const pid = await providerId(c, actor);
      const items = (
        await c.query(
          `SELECT r.id,r.rating,r.body,to_char(r.created_at,'YYYY-MM') AS month,d.name AS service
           FROM verified_reviews r JOIN directory_services d ON d.id=r.service_id
           WHERE d.provider_id=$1 AND r.state='published' ORDER BY r.created_at DESC LIMIT 200`,
          [pid],
        )
      ).rows;
      await audit(c, actor, "provider", pid, "read");
      const average = items.length ? Math.round((items.reduce((t, r) => t + r.rating, 0) / items.length) * 10) / 10 : null;
      return { items, average, count: items.length };
    });
  }

  /** This clinician's services (clinical and wellness programmes). */
  services(actor: string) {
    return transaction(this.db, async (c) => {
      const pid = await providerId(c, actor);
      const items = (
        await c.query(
          `SELECT d.id,d.name,d.description,d.mode,d.category,d.price_minor AS "priceMinor",d.active,
             (SELECT count(*)::int FROM appointment_slots s WHERE s.service_id=d.id AND s.enabled AND s.starts_at>now()
                AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.slot_id=s.id AND b.status IN ('held','confirmed'))) AS "openSlots"
           FROM directory_services d WHERE d.provider_id=$1 ORDER BY d.category,d.name`,
          [pid],
        )
      ).rows;
      await audit(c, actor, "provider", pid, "read");
      return { items };
    });
  }

  /** Organisations the signed-in staff member belongs to, with their partner type and status. */
  organizations(actor: string) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT o.id,o.name,pp.category,pp.status,pp.city,
             ARRAY(SELECT r.role FROM organization_membership_roles r WHERE r.organization_id=o.id AND r.user_id=$1 ORDER BY r.role) AS roles
           FROM organization_memberships m JOIN organizations o ON o.id=m.organization_id LEFT JOIN partner_profiles pp ON pp.organization_id=o.id
           WHERE m.user_id=$1 AND m.status='active' ORDER BY o.name`,
          [actor],
        )
      ).rows;
      for (const i of items) await audit(c, actor, "partner", i.id, "read");
      return { items };
    });
  }

  /** One partner's dashboard: profile, counts of open work and money waiting. */
  partnerSummary(actor: string, org: string) {
    return transaction(this.db, async (c) => {
      const profile = (
        await c.query(
          `SELECT o.id,o.name,pp.category,pp.status,pp.description,pp.address,pp.city,pp.state,pp.contact_email AS "contactEmail",pp.contact_phone AS "contactPhone",pp.registration_number AS "registrationNumber"
           FROM organizations o LEFT JOIN partner_profiles pp ON pp.organization_id=o.id WHERE o.id=$1`,
          [org],
        )
      ).rows[0];
      if (!profile) throw new NotFoundException();
      const n = async (sql: string) => Number((await c.query(sql, [org])).rows[0].n);
      const counts = {
        pharmacyOrdersOpen: await n("SELECT count(*) AS n FROM pharmacy_orders WHERE organization_id=$1 AND state IN ('submitted','verified','ready','dispatched')"),
        equipmentOrdersOpen: await n("SELECT count(*) AS n FROM equipment_orders WHERE organization_id=$1 AND state IN ('paid','dispatched','return_requested')"),
        testsOpen: await n("SELECT count(*) AS n FROM diagnostic_orders WHERE organization_id=$1 AND state IN ('booked','received')"),
        upcomingBookings: await n(
          "SELECT count(*) AS n FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id JOIN directory_services d ON d.id=s.service_id WHERE d.organization_id=$1 AND b.status='confirmed' AND s.starts_at>now()",
        ),
        pharmacyProducts: await n("SELECT count(*) AS n FROM pharmacy_products WHERE organization_id=$1"),
        equipmentProducts: await n("SELECT count(*) AS n FROM equipment_products WHERE organization_id=$1"),
        services: await n("SELECT count(*) AS n FROM directory_services WHERE organization_id=$1"),
      };
      const money = (
        await c.query(
          `SELECT COALESCE(sum(net_minor) FILTER (WHERE status IN ('held','approved')),0)::bigint AS pending,
                  COALESCE(sum(net_minor) FILTER (WHERE status='paid'),0)::bigint AS paid FROM settlements WHERE organization_id=$1`,
          [org],
        )
      ).rows[0];
      await audit(c, actor, "partner", org, "read");
      return { profile, counts, payouts: { pendingMinor: Number(money.pending), paidMinor: Number(money.paid) } };
    });
  }

  /** The partner's medicines and equipment, active or not, so they can edit stock and prices. */
  inventory(actor: string, org: string) {
    return transaction(this.db, async (c) => {
      const medicines = (
        await c.query(
          `SELECT id,sku,name,strength,prescription_required AS "prescriptionRequired",restricted,cold_chain AS "coldChain",price_minor AS "priceMinor",stock,active,version
           FROM pharmacy_products WHERE organization_id=$1 ORDER BY name LIMIT 500`,
          [org],
        )
      ).rows;
      const equipment = (
        await c.query(
          `SELECT id,sku,name,category,specifications,certification_reference AS "certificationReference",warranty_months AS "warrantyMonths",usage_guide AS "usageGuide",
             returns_policy AS "returnsPolicy",price_minor AS "priceMinor",rental_daily_minor AS "rentalDailyMinor",deposit_minor AS "depositMinor",stock,
             compliance_approved AS "complianceApproved",installation_available AS "installationAvailable",active,version
           FROM equipment_products WHERE organization_id=$1 ORDER BY name LIMIT 500`,
          [org],
        )
      ).rows;
      await audit(c, actor, "partner", org, "read");
      return { medicines, equipment };
    });
  }

  /** The partner's services and upcoming confirmed bookings (patient first name only). */
  partnerBookings(actor: string, org: string) {
    return transaction(this.db, async (c) => {
      const services = (
        await c.query(
          `SELECT d.id,d.name,d.mode,d.category,d.price_minor AS "priceMinor",d.active,pr.display_name AS clinician
           FROM directory_services d JOIN provider_profiles pr ON pr.id=d.provider_id WHERE d.organization_id=$1 ORDER BY d.name`,
          [org],
        )
      ).rows;
      const bookings = (
        await c.query(
          `SELECT b.id,s.starts_at AS "startsAt",s.ends_at AS "endsAt",d.name AS service,d.mode,pr.display_name AS clinician,
             (SELECT up.first_name FROM user_profiles up WHERE up.user_id=b.patient_user_id) AS "patientFirstName"
           FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id JOIN directory_services d ON d.id=s.service_id JOIN provider_profiles pr ON pr.id=d.provider_id
           WHERE d.organization_id=$1 AND b.status='confirmed' AND s.starts_at>now()-interval '1 day' ORDER BY s.starts_at LIMIT 300`,
          [org],
        )
      ).rows;
      await audit(c, actor, "partner", org, "read");
      return { services, bookings };
    });
  }

  /** Commission and payout-delay settings over time, newest first. */
  policies(actor: string) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT f.id,f.commission_bps AS "commissionBps",f.settlement_delay_days AS "settlementDelayDays",f.evidence_reference AS "evidenceReference",f.created_at AS "createdAt",
             (SELECT u.email FROM users u WHERE u.id=f.created_by) AS "createdBy"
           FROM financial_policies f ORDER BY f.created_at DESC,f.id DESC LIMIT 50`,
        )
      ).rows;
      const totals = (
        await c.query(
          `SELECT COALESCE(sum(gross_minor),0)::bigint AS gross,COALESCE(sum(commission_minor),0)::bigint AS commission,
             COALESCE(sum(net_minor) FILTER (WHERE status IN ('held','approved')),0)::bigint AS owed FROM settlements WHERE status<>'blocked'`,
        )
      ).rows[0];
      await audit(c, actor, "admin", actor, "read");
      return {
        items,
        totals: { grossMinor: Number(totals.gross), commissionMinor: Number(totals.commission), owedMinor: Number(totals.owed) },
      };
    });
  }

  /** All pharmacy, equipment and test orders across partners, newest first. No patient names. */
  orders(actor: string, kind: "pharmacy" | "equipment" | "tests" | undefined) {
    return transaction(this.db, async (c) => {
      const parts = {
        pharmacy: `SELECT 'pharmacy' AS kind,x.id,x.state,x.total_minor AS "totalMinor",x.created_at AS "createdAt",o.name AS partner FROM pharmacy_orders x JOIN organizations o ON o.id=x.organization_id`,
        equipment: `SELECT 'equipment',x.id,x.state,x.total_minor,x.created_at,o.name FROM equipment_orders x JOIN organizations o ON o.id=x.organization_id`,
        tests: `SELECT 'tests',x.id,x.state,NULL::integer,x.created_at,o.name FROM diagnostic_orders x JOIN organizations o ON o.id=x.organization_id`,
      };
      const sql = (kind ? [parts[kind].replace(/^SELECT '\w+'(?: AS kind)?/, `SELECT '${kind}' AS kind`)] : Object.values(parts)).join(" UNION ALL ");
      const items = (await c.query(`SELECT * FROM (${sql}) q ORDER BY 5 DESC LIMIT 200`)).rows;
      const counts = (
        await c.query(
          `SELECT (SELECT count(*) FROM pharmacy_orders)::int AS pharmacy,(SELECT count(*) FROM equipment_orders)::int AS equipment,(SELECT count(*) FROM diagnostic_orders)::int AS tests`,
        )
      ).rows[0];
      await audit(c, actor, "admin", actor, "read");
      return { items, counts };
    });
  }
}
