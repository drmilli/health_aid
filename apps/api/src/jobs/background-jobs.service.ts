import {
  Inject,
  Injectable,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import { ENVIRONMENT, type Environment } from "../config/environment";
import { EquipmentService } from "../modules/commerce/equipment.service";
import { DiagnosticsService } from "../modules/diagnostics/diagnostics.service";
import { BookingsService } from "../modules/bookings/bookings.service";
import { NotificationsService } from "../modules/notifications/notifications.service";
import { PaymentsRepository } from "../modules/payments/payments.repository";
import { PharmacyService } from "../modules/pharmacy/pharmacy.service";
import { WalletService } from "../modules/wallet/wallet.service";

type Job = { name: string; everyMs: number; run: () => Promise<unknown> };

/**
 * Runs the scheduled workers inside the API, for hosts without cron jobs (such as Render's free
 * plan). Off unless RUN_JOBS_IN_API=true. Don't switch it on where the cron jobs in render.yaml
 * run too: every job is safe to repeat, but there is no reason to do the work twice.
 */
@Injectable()
export class BackgroundJobsService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private timers: NodeJS.Timeout[] = [];
  private running = new Set<string>();
  constructor(
    @Inject(ENVIRONMENT) private readonly env: Environment,
    private readonly modules: ModuleRef,
  ) {}
  onApplicationBootstrap() {
    if (this.env.RUN_JOBS_IN_API !== "true") return;
    const get = <T>(type: new (...args: never[]) => T) =>
      this.modules.get(type, { strict: false });
    const jobs: Job[] = [
      {
        name: "payments",
        everyMs: 60_000,
        run: () => get(PaymentsRepository).processEvents(),
      },
      {
        name: "operations",
        everyMs: 5 * 60_000,
        run: async () => {
          await get(EquipmentService).process();
          await get(WalletService).processTopups();
          await get(DiagnosticsService).cleanupFiles();
          await get(DiagnosticsService).reminders();
          await get(PharmacyService).expire();
          await get(BookingsService).publishNotifications();
          await get(NotificationsService).process();
        },
      },
    ];
    for (const job of jobs) {
      const timer = setInterval(() => void this.tick(job), job.everyMs);
      timer.unref();
      this.timers.push(timer);
    }
  }
  private async tick(job: Job) {
    if (this.running.has(job.name)) return;
    this.running.add(job.name);
    try {
      await job.run();
    } catch (error) {
      // Names only: errors here may carry database or provider details.
      process.stderr.write(
        `Background job "${job.name}" failed: ${error instanceof Error ? error.name : "error"}\n`,
      );
    } finally {
      this.running.delete(job.name);
    }
  }
  onModuleDestroy() {
    for (const timer of this.timers) clearInterval(timer);
    this.timers = [];
  }
}
