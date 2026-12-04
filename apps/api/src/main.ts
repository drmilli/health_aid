import "reflect-metadata";
import { config } from "dotenv";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { configureApplication } from "./bootstrap";
import { ENVIRONMENT, Environment } from "./config/environment";
config({ path: [".env", "../../.env"], quiet: true });
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
    rawBody: true,
  });
  configureApplication(app);
  const env = app.get<Environment>(ENVIRONMENT);
  await app.listen(env.API_PORT, env.API_HOST);
  process.stdout.write(`Health Aid API listening on port ${env.API_PORT}\n`);
}
void bootstrap().catch(() => {
  process.stderr.write(
    "API startup failed. Check environment configuration and dependencies.\n",
  );
  process.exitCode = 1;
});
