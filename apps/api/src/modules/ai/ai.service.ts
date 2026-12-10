import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { z } from "zod";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { AI_MODEL, AiModel } from "../../integrations/ai/nvidia.adapter";
import { UsersService } from "../users";
import { DirectoryService } from "../directory";
import { SpecialtiesService } from "../specialties/specialties.service";
import { SupportService } from "../support/support.service";
import { TelehealthService } from "../telehealth";
import type { Identity } from "../auth/auth.types";
import { AiPolicyDto, AiConsentDto } from "./ai.dto";
import { hasRedFlag, minimise, shortlist } from "./ai-safety";

/** Upper bound on catalogue rows read per request; the model still sees at most a shortlist. */
const MAX_CANDIDATES = 2000;
@Injectable()
export class AiService {
  constructor(
    private readonly db: DatabaseService,
    private readonly users: UsersService,
    private readonly directory: DirectoryService,
    private readonly specialties: SpecialtiesService,
    private readonly support: SupportService,
    private readonly telehealth: TelehealthService,
    @Inject(AI_MODEL) private readonly model: AiModel,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}
  policy(actor: string, d: AiPolicyDto) {
    return transaction(this.db, async (c) => {
      if (d.model !== this.env.NVIDIA_MODEL) throw new ConflictException();
      const r = (
        await c.query(
          "INSERT INTO ai_policies(enabled,model,consent_version,emergency_instructions,evidence_reference,created_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
          [
            d.enabled,
            d.model,
            d.consentVersion,
            d.emergencyInstructions,
            d.evidenceReference,
            actor,
          ],
        )
      ).rows[0];
      await audit(c, actor, "ai", r.id);
      return r;
    });
  }
  /** What the patient app needs to decide between live AI, an opt-in prompt and example answers. */
  status(actor: string) {
    return transaction(this.db, async (c) => {
      const p = (
        await c.query(
          "SELECT enabled,model,consent_version FROM ai_policies ORDER BY created_at DESC,id DESC LIMIT 1",
        )
      ).rows[0];
      const available = Boolean(
        this.env.AI_PROVIDER === "nvidia" &&
        this.env.AI_REAL_DATA_ENABLED === "true" &&
        p?.enabled &&
        p.model === this.env.NVIDIA_MODEL,
      );
      if (!available)
        return { available: false, consentVersion: null, consented: false };
      const consent = (
        await c.query(
          "SELECT version,active FROM ai_consents WHERE user_id=$1",
          [actor],
        )
      ).rows[0];
      return {
        available: true,
        consentVersion: p.consent_version as string,
        consented: Boolean(
          consent?.active && consent.version === p.consent_version,
        ),
      };
    });
  }
  consent(actor: string, d: AiConsentDto) {
    return transaction(this.db, async (c) => {
      if (d.active) {
        const p = (
          await c.query(
            "SELECT * FROM ai_policies ORDER BY created_at DESC,id DESC LIMIT 1",
          )
        ).rows[0];
        if (!p?.enabled || p.consent_version !== d.version)
          throw new ConflictException();
        await this.users.assertCurrentConsentInTransaction(c, actor);
      }
      await c.query(
        "INSERT INTO ai_consents(user_id,version,active) VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET version=$2,active=$3,updated_at=now()",
        [actor, d.version, d.active],
      );
      await audit(c, actor, "consent", actor);
      return { version: d.version, active: d.active };
    });
  }
  private async gate(c: PoolClient, owner: string) {
    if (
      this.env.AI_PROVIDER !== "nvidia" ||
      this.env.AI_REAL_DATA_ENABLED !== "true"
    )
      throw new ServiceUnavailableException();
    const p = (
      await c.query(
        "SELECT * FROM ai_policies ORDER BY created_at DESC,id DESC LIMIT 1 FOR SHARE",
      )
    ).rows[0];
    if (!p?.enabled || p.model !== this.env.NVIDIA_MODEL)
      throw new ServiceUnavailableException();
    if (
      !(
        await c.query(
          "SELECT user_id FROM ai_consents WHERE user_id=$1 AND active AND version=$2 FOR SHARE",
          [owner, p.consent_version],
        )
      ).rows.length
    )
      throw new ForbiddenException();
    await this.users.assertCurrentConsentInTransaction(c, owner);
    return p;
  }
  private async authorize(owner: string, actor = owner) {
    return transaction(this.db, async (c) => {
      const p = await this.gate(c, owner);
      const rate = (
        await c.query(
          "INSERT INTO ai_rate_limits(user_id,requests) VALUES($1,1) ON CONFLICT(user_id) DO UPDATE SET requests=CASE WHEN ai_rate_limits.window_at<now()-interval '1 hour' THEN 1 ELSE ai_rate_limits.requests+1 END,window_at=CASE WHEN ai_rate_limits.window_at<now()-interval '1 hour' THEN now() ELSE ai_rate_limits.window_at END RETURNING requests",
          [actor],
        )
      ).rows[0];
      if (rate.requests > 20) throw new ConflictException();
      await audit(c, actor, "ai", actor);
      return p;
    });
  }
  private async recheck(owner: string) {
    return transaction(this.db, (c) => this.gate(c, owner));
  }
  /** Reads every page of a 50-row listing, up to MAX_CANDIDATES rows. */
  private async all<T>(page: (offset: number) => Promise<{ items: T[] }>) {
    const rows: T[] = [];
    for (let offset = 0; offset < MAX_CANDIDATES; offset += 50) {
      const { items } = await page(offset);
      rows.push(...items);
      if (items.length < 50) break;
    }
    return rows;
  }
  private emergency(policy: { emergency_instructions: string }) {
    return {
      aiAssisted: false,
      route: "emergency" as const,
      instructions: policy.emergency_instructions,
    };
  }
  private parse(text: string) {
    try {
      return JSON.parse(text);
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async supportAnswer(actor: string, question: string) {
    const policy = await this.authorize(actor);
    if (hasRedFlag(question))
      return {
        ...this.emergency(policy),
        article: null,
        requiresHumanSupport: true,
      };
    const articles = shortlist(
      question,
      await this.all((offset) => this.support.articles(offset)),
      (x) => `${x.title} ${x.body}`,
      (x) => x.id,
      20,
    );
    const raw = await this.model.generate(
      'Select one relevant approved FAQ. Return {"id": UUID or null}. Do not create answers.',
      {
        question: minimise(question),
        articles: articles.map((x) => ({ id: x.id, title: x.title })),
      },
    );
    const result = z
      .object({ id: z.uuid().nullable() })
      .strict()
      .safeParse(this.parse(raw));
    if (!result.success) throw new ServiceUnavailableException();
    await this.recheck(actor);
    const current = (
      await this.all((offset) => this.support.articles(offset))
    ).find(
      (x) =>
        x.id === result.data.id &&
        articles.some((y) => y.id === x.id && y.version === x.version),
    );
    return {
      aiAssisted: true,
      article: current ?? null,
      requiresHumanSupport: !current,
    };
  }
  async search(actor: string, question: string) {
    const policy = await this.authorize(actor);
    if (hasRedFlag(question)) return { ...this.emergency(policy), items: [] };
    const catalogue = await this.all((offset) =>
      this.directory.search({ offset, category: "clinical" }),
    );
    const items = shortlist(
      question,
      catalogue,
      (x) => `${x.name} ${x.specialty} ${x.description ?? ""} ${x.city ?? ""}`,
      (x) => String(x.specialty),
    );
    const raw = await this.model.generate(
      'Select up to five relevant service IDs from the supplied catalogue. Return {"ids": [UUID]}. Only use listed IDs.',
      {
        question: minimise(question),
        services: items.map((x) => ({
          id: x.id,
          name: x.name,
          specialty: x.specialty,
          city: x.city,
        })),
      },
    );
    const result = z
      .object({ ids: z.array(z.uuid()).max(5) })
      .strict()
      .safeParse(this.parse(raw));
    if (
      !result.success ||
      result.data.ids.some((id) => !items.some((x) => x.id === id))
    )
      throw new ServiceUnavailableException();
    await this.recheck(actor);
    const current = await Promise.all(
      [...new Set(result.data.ids)].map((id) =>
        this.directory.serviceDetail(id),
      ),
    );
    return { aiAssisted: true, items: current };
  }
  async guidance(actor: string, question: string, emergency: boolean) {
    const policy = await this.authorize(actor);
    // The client flag is honoured, but the server checks the text itself as well.
    if (emergency || hasRedFlag(question))
      return { ...this.emergency(policy), specialties: [] };
    const options = (
      await this.all((offset) => this.specialties.list(offset))
    ).filter((x) => x.category === "clinical");
    const raw = await this.model.generate(
      'Select up to three specialties for navigation only, never diagnose. Return {"ids": [UUID]}. Use only supplied options; use [] if unsure.',
      {
        question: minimise(question),
        options: options.map((x) => ({
          id: x.id,
          name: x.name,
          scope: x.scope_description,
        })),
      },
    );
    const result = z
      .object({ ids: z.array(z.uuid()).max(3) })
      .strict()
      .safeParse(this.parse(raw));
    if (
      !result.success ||
      result.data.ids.some((id) => !options.some((x) => x.id === id))
    )
      throw new ServiceUnavailableException();
    await this.recheck(actor);
    const current = (
      await this.all((offset) => this.specialties.list(offset))
    ).filter((x) => result.data.ids.includes(x.id));
    return {
      aiAssisted: true,
      notDiagnosis: true,
      specialties: current,
      emergencyInstructions: policy.emergency_instructions,
    };
  }
  async summary(i: Identity, id: string) {
    const seed = await this.telehealth.withAccess(i, id, true, async (c, r) => {
      if (
        i.userId !== r.provider_user_id ||
        !i.mfaVerified ||
        !i.roles.includes("provider")
      )
        throw new ForbiddenException();
      await this.gate(c, r.patient_user_id);
      return { owner: r.patient_user_id, answers: r.intake_answers };
    });
    await this.authorize(seed.owner, i.userId);
    const raw = await this.model.generate(
      'Summarize only the supplied intake answers for clinician review. Preserve uncertainty; do not infer diagnoses, medication, treatments, identifiers or missing facts. Return {"text": "draft summary"}.',
      { answers: seed.answers },
    );
    const result = z
      .object({ text: z.string().min(1).max(6000) })
      .strict()
      .safeParse(this.parse(raw));
    if (!result.success) throw new ServiceUnavailableException();
    await this.telehealth.withAccess(i, id, true, async (c, r) => {
      await this.gate(c, r.patient_user_id);
    });
    return {
      aiAssisted: true,
      requiresClinicalReview: true,
      draft: result.data.text,
    };
  }
  async evaluate(actor: string, fixture: string) {
    // The caller selects a fixed synthetic fixture; arbitrary prompts are never accepted here.
    const examples: Record<string, unknown> = {
      support: {
        question: "How do I update notification preferences?",
        articles: [
          {
            id: "00000000-0000-4000-8000-000000000001",
            body: "Use notification preferences.",
          },
        ],
      },
      navigation: {
        question: "Find a general consultation",
        options: ["Primary care"],
      },
      summary: {
        answers: {
          reason: "Synthetic example: routine follow-up",
          history: "No real patient information",
        },
      },
    };
    const output = await this.model.generate(
      'This is a synthetic evaluation. Return {"text": "brief response"}; no diagnosis or prescribing.',
      examples[fixture],
    );
    const parsed = z
      .object({ text: z.string().min(1).max(6000) })
      .strict()
      .safeParse(this.parse(output));
    if (!parsed.success) throw new ServiceUnavailableException();
    await transaction(this.db, (c) => audit(c, actor, "ai", actor));
    return {
      synthetic: true,
      model: this.env.NVIDIA_MODEL,
      output: parsed.data.text,
    };
  }
  metrics() {
    return { items: this.model.metrics() };
  }
}
