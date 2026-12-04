import "reflect-metadata";
import { config } from "dotenv";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { FilesRepository } from "../dist/modules/records/files.repository.js";
config({ path: [".env", "../../.env"], quiet: true });
async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const result = await app.get(FilesRepository).processFiles();
    process.stdout.write(JSON.stringify(result) + "\n");
    if (result.failed) process.exitCode = 1;
  } finally {
    await app.close();
  }
}
run().catch(() => {
  process.stderr.write(
    "files processing failed; retry after checking configuration.\n",
  );
  process.exitCode = 1;
});
