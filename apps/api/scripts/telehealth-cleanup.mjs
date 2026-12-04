import "reflect-metadata";
import { config } from "dotenv";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { TelehealthService } from "../dist/modules/telehealth/telehealth.service.js";
config({ path: [".env", "../../.env"], quiet: true });
async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const result = await app.get(TelehealthService).cleanup();
    process.stdout.write(
      `Telehealth cleanup: ${result.processed} closed, ${result.pending} pending retry.\n`,
    );
    if (result.pending) process.exitCode = 1;
  } finally {
    await app.close();
  }
}
run().catch(() => {
  process.stderr.write(
    "Telehealth cleanup failed; check configuration and retry.\n",
  );
  process.exitCode = 1;
});
