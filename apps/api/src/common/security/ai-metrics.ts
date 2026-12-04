/** No generic logger/sink: arbitrary provider payloads must never be forwarded. */
export interface AiMetric {
  model: string;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  outcome: 'success' | 'timeout' | 'unavailable' | 'rejected';
}

export interface MetricsConfig {
  /** Server-side allowlist of exact deployed model/version IDs, never patient input. */
  models: readonly string[];
  /** Zero disables collection. Positive retention requires an approved ops policy. */
  retentionMs: number;
  maxEntries: number;
}

export class AiMetrics {
  private readonly entries: { at: number; metric: Readonly<AiMetric> }[] = [];
  private readonly models: Set<string>;
  private readonly retentionMs: number;
  private readonly maxEntries: number;

  constructor(config: MetricsConfig) {
    if (!Number.isSafeInteger(config.retentionMs) || config.retentionMs < 0 ||
        !Number.isSafeInteger(config.maxEntries) || config.maxEntries < 1) {
      throw new Error('Invalid metrics configuration');
    }
    this.models = new Set(config.models);
    this.retentionMs = config.retentionMs;
    this.maxEntries = config.maxEntries;
  }

  private prune(now: number): void {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const entry = this.entries[i];
      if (entry && (now - entry.at >= this.retentionMs || entry.at > now)) {
        this.entries.splice(i, 1);
      }
    }
  }

  record(input: unknown, now: number): boolean {
    if (!Number.isFinite(now)) return false;
    this.prune(now);
    if (this.retentionMs === 0 || !input || typeof input !== 'object') return false;
    const fields = Object.getOwnPropertyDescriptors(input);
    const expected = ['model', 'durationMs', 'inputTokens', 'outputTokens', 'outcome'];
    // Reject unexpected fields and getters, rather than logging a redacted payload.
    if (Reflect.ownKeys(input).length !== expected.length ||
        expected.some(key => !fields[key] || !('value' in fields[key]))) return false;
    const model: unknown = fields.model?.value;
    const durationMs: unknown = fields.durationMs?.value;
    const inputTokens: unknown = fields.inputTokens?.value;
    const outputTokens: unknown = fields.outputTokens?.value;
    const outcome: unknown = fields.outcome?.value;
    if (typeof model !== 'string' || !this.models.has(model) ||
        typeof durationMs !== 'number' || !Number.isSafeInteger(durationMs) || durationMs < 0 ||
        typeof inputTokens !== 'number' || !Number.isSafeInteger(inputTokens) || inputTokens < 0 ||
        typeof outputTokens !== 'number' || !Number.isSafeInteger(outputTokens) || outputTokens < 0 ||
        (outcome !== 'success' && outcome !== 'timeout' && outcome !== 'unavailable' && outcome !== 'rejected')) return false;
    this.entries.push({ at: now, metric: Object.freeze({ model, durationMs, inputTokens, outputTokens, outcome }) });
    while (this.entries.length > this.maxEntries) this.entries.shift();
    return true;
  }

  /** Caller roles must be loaded server-side, never accepted from request data. */
  read(roles: readonly string[], now: number): readonly Readonly<AiMetric>[] {
    if (!Number.isFinite(now)) return [];
    this.prune(now);
    if (!roles.includes('ai_metrics_reviewer')) return [];
    return this.entries.map(entry => entry.metric);
  }
}
