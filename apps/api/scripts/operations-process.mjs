import { EquipmentService } from "../dist/modules/commerce/equipment.service.js";
import { WalletService } from "../dist/modules/wallet/wallet.service.js";
import { DiagnosticsService } from "../dist/modules/diagnostics/diagnostics.service.js";
import "reflect-metadata";
import { config } from "dotenv";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { BookingsService } from "../dist/modules/bookings/bookings.service.js";
import { NotificationsService } from "../dist/modules/notifications/notifications.service.js";
import { PharmacyService } from "../dist/modules/pharmacy/pharmacy.service.js";
config({ path: [".env", "../../.env"], quiet: true });
async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const equipment = await app.get(EquipmentService).process();
    const wallet = await app.get(WalletService).processTopups();
    const diagnosticFiles = await app.get(DiagnosticsService).cleanupFiles();
    const preventive = await app.get(DiagnosticsService).reminders();
    const pharmacy = await app.get(PharmacyService).expire();
    const bookings = await app.get(BookingsService).publishNotifications();
    const notifications = await app.get(NotificationsService).process();
    process.stdout.write(
      JSON.stringify({
        equipment,
        pharmacy,
        bookings,
        notifications,
        preventive,
        wallet,
        diagnosticFiles,
      }) + "\n",
    );
    if (notifications.failed || wallet.failed) process.exitCode = 1;
  } finally {
    await app.close();
  }
}
run().catch(() => {
  process.stderr.write(
    "Operations worker failed; check configuration and retry.\n",
  );
  process.exitCode = 1;
});
