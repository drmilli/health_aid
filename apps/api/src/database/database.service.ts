import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';
import { ENVIRONMENT, Environment } from '../config/environment';

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  readonly pool: Pool | null;
  constructor(@Inject(ENVIRONMENT) environment: Environment) {
    this.pool = environment.DATABASE_URL ? new Pool({
      connectionString: environment.DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 3000,
      idleTimeoutMillis: 10000,
      statement_timeout: 5000,
      application_name: 'health-aid-api',
    }) : null;
    // Driver errors can contain connection details. Do not emit them to logs.
    this.pool?.on('error', () => undefined);
  }
  async isReady(): Promise<boolean> {
    if (!this.pool) return false;
    try { await this.pool.query('SELECT 1'); return true; } catch { return false; }
  }
  async onApplicationShutdown(): Promise<void> { await this.pool?.end(); }
}
