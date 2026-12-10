import { ServiceDto, SearchDto } from "./dto/catalogue.dto";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import {
  CreateProviderDto,
  PartnerDto,
  UpdateProviderDto,
  UpdatePartnerDto,
  ReviewDto,
} from "./dto/directory.dto";
export type Kind = "provider" | "partner";
const table = { provider: "provider_profiles", partner: "partner_profiles" };
const idColumn = { provider: "id", partner: "organization_id" };
const publicFields = {
  provider: `p.id,p.display_name AS "displayName",p.biography,p.specialty,p.languages,p.employment_type AS "employmentType"`,
  partner: `p.organization_id AS id,o.name,p.category,p.description,p.address,p.city,p.state,p.country_code AS "countryCode"`,
};
@Injectable()
export class DirectoryRepository {
  async fulfillmentLocation(c: PoolClient, id: string) {
    const r = (
      await c.query(
        "SELECT address,city,state FROM partner_profiles WHERE organization_id=$1 AND status='verified' AND verification_expires_at>now() FOR SHARE",
        [id],
      )
    ).rows[0];
    if (!r) throw new NotFoundException();
    return [r.address, r.city, r.state].join(", ");
  }
  async pharmacyIds(c: PoolClient) {
    return (
      await c.query(
        "SELECT organization_id FROM partner_profiles WHERE category='pharmacy' AND status='verified' AND verification_expires_at>now() ORDER BY organization_id",
      )
    ).rows.map((x) => x.organization_id as string);
  }
  async partnerAccess(
    c: PoolClient,
    id: string,
    category: string,
    actor?: string,
    role?: string,
  ) {
    if (
      !(
        await c.query(
          "SELECT organization_id FROM partner_profiles WHERE organization_id=$1 AND category=$2 AND status='verified' AND verification_expires_at>now() FOR SHARE",
          [id, category],
        )
      ).rows.length
    )
      throw new NotFoundException();
    if (
      actor &&
      !(
        await c.query(
          "SELECT m.organization_id FROM organization_memberships m JOIN organization_membership_roles r ON r.organization_id=m.organization_id AND r.user_id=m.user_id JOIN users u ON u.id=m.user_id JOIN user_roles ur ON ur.user_id=u.id AND ur.role=r.role WHERE m.organization_id=$1 AND m.user_id=$2 AND m.status='active' AND u.status='active' AND r.role=$3 FOR SHARE OF m,r,u,ur",
          [id, actor, role],
        )
      ).rows.length
    )
      throw new NotFoundException();
  }

  pharmacyAccess(c: PoolClient, id: string, actor?: string, role?: string) {
    return this.partnerAccess(c, id, "pharmacy", actor, role);
  }

  constructor(private readonly database: DatabaseService) {}
  private async transaction<T>(
    work: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const client = await this.database.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  private async audit(
    c: PoolClient,
    actor: string,
    kind: Kind,
    id: string,
    action = "write",
  ) {
    await c.query(
      "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,$2,$3,$4)",
      [actor, action, kind, id],
    );
  }
  async createProvider(actor: string, dto: CreateProviderDto) {
    return this.transaction(async (c) => {
      const result = await c.query(
        `INSERT INTO provider_profiles(user_id,display_name,biography,specialty,languages,employment_type,licence_number,licensing_body,jurisdiction,licence_expires_on)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(user_id) DO NOTHING RETURNING id,version,status`,
        [
          dto.userId,
          dto.displayName,
          dto.biography,
          dto.specialty,
          dto.languages,
          dto.employmentType,
          dto.licenceNumber,
          dto.licensingBody,
          dto.jurisdiction,
          dto.licenceExpiresOn,
        ],
      );
      if (!result.rows.length) throw new ConflictException();
      await this.audit(c, actor, "provider", result.rows[0].id);
      return result.rows[0];
    });
  }
  async createPartner(actor: string, dto: PartnerDto) {
    return this.transaction(async (c) => {
      const org = await c.query(
        "INSERT INTO organizations(name) VALUES($1) RETURNING id",
        [dto.name],
      );
      const id = org.rows[0].id;
      const result = await c.query(
        `INSERT INTO partner_profiles(organization_id,category,description,address,city,state,country_code,contact_email,contact_phone,registration_number)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING organization_id AS id,version,status`,
        [
          id,
          dto.category,
          dto.description,
          dto.address,
          dto.city,
          dto.state,
          dto.countryCode,
          dto.contactEmail,
          dto.contactPhone,
          dto.registrationNumber,
        ],
      );
      await this.audit(c, actor, "partner", id);
      return result.rows[0];
    });
  }
  private async locked(
    c: PoolClient,
    kind: Kind,
    id: string,
    version?: number,
    owner?: string,
  ) {
    const result = await c.query(
      `SELECT * FROM ${table[kind]} WHERE ${idColumn[kind]}=$1 FOR UPDATE`,
      [id],
    );
    const row = result.rows[0];
    if (!row || (owner && row.user_id !== owner)) throw new NotFoundException();
    if (version !== undefined && row.version !== version)
      throw new ConflictException();
    return row;
  }
  async ownProviderId(userId: string): Promise<string> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const result = await this.database.pool.query(
      "SELECT id FROM provider_profiles WHERE user_id=$1",
      [userId],
    );
    if (!result.rows[0]) throw new NotFoundException();
    return result.rows[0].id;
  }
  async read(actor: string, kind: Kind, id: string) {
    return this.transaction(async (c) => {
      const row = await this.locked(c, kind, id);
      if (kind === "partner")
        row.name = (
          await c.query("SELECT name FROM organizations WHERE id=$1", [id])
        ).rows[0].name;
      const reviews = await c.query(
        `SELECT id,decision,reviewed_version,evidence_reference,created_at FROM directory_reviews WHERE ${kind === "provider" ? "provider_id" : "organization_id"}=$1 ORDER BY created_at DESC LIMIT 50`,
        [id],
      );
      await this.audit(c, actor, kind, id, "read");
      return { ...row, reviews: reviews.rows };
    });
  }
  async updateProvider(
    actor: string,
    id: string,
    dto: UpdateProviderDto,
    owner?: string,
  ) {
    return this.transaction(async (c) => {
      const row = await this.locked(c, "provider", id, dto.version, owner);
      const result = await c.query(
        `UPDATE provider_profiles SET display_name=$2,biography=$3,specialty=$4,languages=$5,employment_type=$6,licence_number=$7,licensing_body=$8,jurisdiction=$9,licence_expires_on=$10,
    status=$11,version=version+1,verification_expires_at=NULL,updated_at=now() WHERE id=$1 RETURNING id,version,status`,
        [
          id,
          dto.displayName,
          dto.biography,
          dto.specialty,
          dto.languages,
          dto.employmentType,
          dto.licenceNumber,
          dto.licensingBody,
          dto.jurisdiction,
          dto.licenceExpiresOn,
          row.status === "suspended" ? "suspended" : "draft",
        ],
      );
      await this.audit(c, actor, "provider", id);
      return result.rows[0];
    });
  }
  async updatePartner(actor: string, id: string, dto: UpdatePartnerDto) {
    return this.transaction(async (c) => {
      const row = await this.locked(c, "partner", id, dto.version);
      await c.query(
        "UPDATE organizations SET name=$2,updated_at=now() WHERE id=$1",
        [id, dto.name],
      );
      const result = await c.query(
        `UPDATE partner_profiles SET category=$2,description=$3,address=$4,city=$5,state=$6,country_code=$7,contact_email=$8,contact_phone=$9,registration_number=$10,
    status=$11,version=version+1,verification_expires_at=NULL,updated_at=now() WHERE organization_id=$1 RETURNING organization_id AS id,version,status`,
        [
          id,
          dto.category,
          dto.description,
          dto.address,
          dto.city,
          dto.state,
          dto.countryCode,
          dto.contactEmail,
          dto.contactPhone,
          dto.registrationNumber,
          row.status === "suspended" ? "suspended" : "draft",
        ],
      );
      await this.audit(c, actor, "partner", id);
      return result.rows[0];
    });
  }
  async submit(actor: string, kind: Kind, id: string, version: number) {
    return this.transaction(async (c) => {
      const row = await this.locked(c, kind, id, version);
      if (!["draft", "rejected", "verified"].includes(row.status))
        throw new ConflictException();
      if (
        kind === "provider" &&
        new Date(row.licence_expires_on).getTime() <= Date.now()
      )
        throw new BadRequestException();
      const result = await c.query(
        `UPDATE ${table[kind]} SET status='pending',verification_expires_at=NULL,version=version+1,updated_at=now() WHERE ${idColumn[kind]}=$1 RETURNING ${idColumn[kind]} AS id,version,status`,
        [id],
      );
      await this.audit(c, actor, kind, id);
      return result.rows[0];
    });
  }
  async review(actor: string, kind: Kind, id: string, dto: ReviewDto) {
    return this.transaction(async (c) => {
      const row = await this.locked(c, kind, id, dto.version);
      if (kind === "provider" && row.user_id === actor)
        throw new ForbiddenException();
      if (
        kind === "partner" &&
        (
          await c.query(
            `SELECT 1 FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 AND status='active'`,
            [id, actor],
          )
        ).rows.length
      )
        throw new ForbiddenException();
      if (dto.decision === "verified") {
        if (row.status !== "pending") throw new ConflictException();
        const expiry = Date.parse(dto.verificationExpiresAt ?? "");
        if (
          !Number.isFinite(expiry) ||
          expiry <= Date.now() ||
          (kind === "provider" &&
            expiry > new Date(row.licence_expires_on).getTime())
        )
          throw new BadRequestException();
      } else if (
        dto.decision === "rejected" &&
        !["pending", "suspended"].includes(row.status)
      )
        throw new ConflictException();
      const result = await c.query(
        `UPDATE ${table[kind]} SET status=$2,verification_expires_at=$3,version=version+1,updated_at=now() WHERE ${idColumn[kind]}=$1 RETURNING ${idColumn[kind]} AS id,version,status`,
        [
          id,
          dto.decision,
          dto.decision === "verified" ? dto.verificationExpiresAt : null,
        ],
      );
      await c.query(
        `INSERT INTO directory_reviews(${kind === "provider" ? "provider_id" : "organization_id"},reviewer_user_id,decision,reviewed_version,evidence_reference) VALUES($1,$2,$3,$4,$5)`,
        [id, actor, dto.decision, dto.version, dto.evidenceReference],
      );
      await this.audit(c, actor, kind, id);
      return result.rows[0];
    });
  }
  async listPublic(kind: Kind, offset: number, id?: string) {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const result = await this.database.pool.query(
      `SELECT ${publicFields[kind]},true AS verified FROM ${table[kind]} p
   ${kind === "partner" ? "JOIN organizations o ON o.id=p.organization_id" : ""}
   WHERE p.status='verified' AND p.verification_expires_at>now()
   ${kind === "provider" ? `AND p.licence_expires_on>CURRENT_DATE AND EXISTS(SELECT 1 FROM users u JOIN user_roles r ON r.user_id=u.id WHERE u.id=p.user_id AND u.status='active' AND r.role='provider')` : ""}
   ${id ? `AND p.${idColumn[kind]}=$2` : ""} ORDER BY p.${idColumn[kind]} LIMIT 50 OFFSET $1`,
      id ? [offset, id] : [offset],
    );
    if (id && !result.rows.length) throw new NotFoundException();
    return id ? result.rows[0] : { items: result.rows, offset, limit: 50 };
  }
  async queue(actor: string, kind: Kind, offset: number) {
    return this.transaction(async (c) => {
      const result = await c.query(
        kind === "provider"
          ? `SELECT p.id,p.status,p.version,p.updated_at,p.display_name AS name,p.specialty AS detail,p.licence_expires_on,p.verification_expires_at
             FROM provider_profiles p ORDER BY (p.status='pending') DESC,p.updated_at,p.id LIMIT 50 OFFSET $1`
          : `SELECT p.organization_id AS id,p.status,p.version,p.updated_at,o.name,p.category AS detail,NULL::date AS licence_expires_on,p.verification_expires_at
             FROM partner_profiles p JOIN organizations o ON o.id=p.organization_id ORDER BY (p.status='pending') DESC,p.updated_at,p.organization_id LIMIT 50 OFFSET $1`,
        [offset],
      );
      for (const row of result.rows)
        await this.audit(c, actor, kind, row.id, "read");
      return { items: result.rows, offset, limit: 50 };
    });
  }
  async saveService(
    actor: string,
    dto: ServiceDto,
    id?: string,
    version?: number,
  ) {
    return this.transaction(async (c) => {
      const provider = await c.query(
        "SELECT id FROM provider_profiles WHERE id=$1",
        [dto.providerId],
      );
      const partner = await c.query(
        "SELECT organization_id FROM partner_profiles WHERE organization_id=$1",
        [dto.organizationId],
      );
      if (!provider.rows.length || !partner.rows.length)
        throw new NotFoundException();
      if (id) {
        const old = await c.query(
          "SELECT * FROM directory_services WHERE id=$1 FOR UPDATE",
          [id],
        );
        if (!old.rows[0]) throw new NotFoundException();
        if (old.rows[0].version !== version) throw new ConflictException();
        if (
          old.rows[0].provider_id !== dto.providerId ||
          old.rows[0].organization_id !== dto.organizationId ||
          old.rows[0].duration_minutes !== dto.durationMinutes ||
          old.rows[0].mode !== dto.mode ||
          old.rows[0].category !== dto.category
        )
          throw new ConflictException();
      }
      const fields = [
        "provider_id",
        "organization_id",
        "name",
        "description",
        "preparation",
        "mode",
        "category",
        "price_minor",
        "currency",
        "duration_minutes",
        "hold_minutes",
        "cancellation_notice_minutes",
        "reschedule_notice_minutes",
        "active",
      ];
      const values: unknown[] = [
        dto.providerId,
        dto.organizationId,
        dto.name,
        dto.description,
        dto.preparation,
        dto.mode,
        dto.category,
        dto.priceMinor,
        dto.currency,
        dto.durationMinutes,
        dto.holdMinutes,
        dto.cancellationNoticeMinutes,
        dto.rescheduleNoticeMinutes,
        dto.active,
      ];
      const sql = id
        ? `UPDATE directory_services SET ${fields.map((f, i) => `${f}=$${i + 1}`).join(",")},version=version+1,updated_at=now() WHERE id=$15 RETURNING id,version`
        : `INSERT INTO directory_services(${fields.join(",")}) VALUES(${values.map((_, i) => `$${i + 1}`).join(",")}) RETURNING id,version`;
      if (id) values.push(id);
      const result = await c.query(sql, values);
      await c.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','service',$2)`,
        [actor, result.rows[0].id],
      );
      return result.rows[0];
    });
  }
  async serviceDetail(id: string, actor?: string) {
    return this.transaction(async (c) => {
      const result = await c.query(
        `SELECT * FROM ${actor ? "directory_services" : "bookable_services"} WHERE id=$1`,
        [id],
      );
      if (!result.rows[0]) throw new NotFoundException();
      if (actor)
        await c.query(
          `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','service',$2)`,
          [actor, id],
        );
      return result.rows[0];
    });
  }
  async search(q: SearchDto) {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const values: unknown[] = [];
    const where: string[] = [];
    const add = (sql: string, value: unknown) => {
      values.push(value);
      where.push(sql.replaceAll("?", `$${values.length}`));
    };
    if (q.q)
      add(
        `strpos(lower(name||' '||description||' '||provider_name||' '||partner_name),lower(?))>0`,
        q.q,
      );
    if (q.city) add("lower(city)=lower(?)", q.city);
    if (q.specialty) add("lower(specialty)=lower(?)", q.specialty);
    if (q.language) add("?=ANY(languages)", q.language);
    if (q.mode) add("mode=?", q.mode);
    if (q.category) add("category=?", q.category);
    if (q.minPriceMinor !== undefined) add("price_minor>=?", q.minPriceMinor);
    if (q.maxPriceMinor !== undefined) add("price_minor<=?", q.maxPriceMinor);
    if (q.available === "true")
      where.push(`EXISTS(SELECT 1 FROM appointment_slots sl JOIN provider_profiles pr ON pr.id=sl.provider_id JOIN partner_profiles pa ON pa.organization_id=bookable_services.organization_id
     WHERE sl.service_id=bookable_services.id AND sl.enabled AND sl.starts_at>now() AND sl.ends_at<=LEAST(pr.verification_expires_at,pr.licence_expires_on::timestamptz,pa.verification_expires_at)
     AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.slot_id=sl.id AND (b.status='confirmed' OR (b.status='held' AND b.hold_expires_at>now()))))`);
    if (q.minRating !== undefined) add("rating_average>=?", q.minRating);
    const order =
      q.sort === "rating"
        ? "rating_average DESC NULLS LAST,rating_count DESC,name,id"
        : "name,id";
    values.push(q.offset);
    const result = await this.database.pool.query(
      `SELECT * FROM bookable_services ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order} LIMIT 50 OFFSET $${values.length}`,
      values,
    );
    return { items: result.rows, offset: q.offset, limit: 50 };
  }
  /** Transactional booking boundary: locks eligibility and policy sources until booking commits. */
  async bookingOffer(c: PoolClient, id: string, endsAt?: Date) {
    const result = await c.query(
      `SELECT s.*,p.specialty,p.user_id AS provider_user_id,p.licence_expires_on,p.verification_expires_at AS provider_expiry,pp.verification_expires_at AS partner_expiry
   FROM directory_services s JOIN provider_profiles p ON p.id=s.provider_id JOIN partner_profiles pp ON pp.organization_id=s.organization_id
   JOIN users u ON u.id=p.user_id WHERE s.id=$1 FOR SHARE OF s,p,pp,u`,
      [id],
    );
    const row = result.rows[0];
    if (row)
      await c.query(
        `SELECT m.organization_id FROM organization_memberships m
     JOIN organization_membership_roles mr ON mr.organization_id=m.organization_id AND mr.user_id=m.user_id
     JOIN user_roles ur ON ur.user_id=m.user_id AND ur.role='provider'
     WHERE m.organization_id=$1 AND m.user_id=$2 AND m.status='active' AND mr.role='provider' FOR SHARE OF m,mr,ur`,
        [row.organization_id, row.provider_user_id],
      );

    if (
      !row ||
      !(await c.query("SELECT 1 FROM bookable_services WHERE id=$1", [id])).rows
        .length
    )
      throw new ConflictException();
    if (
      endsAt &&
      [row.licence_expires_on, row.provider_expiry, row.partner_expiry].some(
        (value) => new Date(value).getTime() < endsAt.getTime(),
      )
    )
      throw new ConflictException();
    let policy = (
      await c.query("SELECT * FROM bookable_services WHERE id=$1", [id])
    ).rows[0];
    if (!policy) throw new ConflictException();
    if (policy.allowed_modes) {
      await c.query(
        "SELECT sc.id FROM specialty_services ss JOIN specialty_configs sc ON sc.id=ss.specialty_id JOIN specialty_credentials cr ON cr.specialty_id=sc.id WHERE ss.service_id=$1 AND cr.provider_user_id=$2 FOR SHARE OF ss,sc,cr",
        [id, row.provider_user_id],
      );
      policy = (await c.query("SELECT * FROM bookable_services WHERE id=$1", [id])).rows[0];
      if (!policy) throw new ConflictException();
      if (
        endsAt &&
        new Date(policy.specialty_expiry).getTime() < endsAt.getTime()
      )
        throw new ConflictException();
    }
    return {
      ...row,
      allowed_modes: policy.allowed_modes,
      specialty_intake_form_id: policy.specialty_intake_form_id,
    };
  }
  async serviceQueue(actor: string, offset: number) {
    return this.transaction(async (c) => {
      const result = await c.query(
        "SELECT * FROM directory_services ORDER BY created_at,id LIMIT 50 OFFSET $1",
        [offset],
      );
      for (const row of result.rows)
        await c.query(
          `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','service',$2)`,
          [actor, row.id],
        );
      return { items: result.rows, offset, limit: 50 };
    });
  }
}
