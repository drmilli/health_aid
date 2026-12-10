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
/**
 * A reason that is safe to print: the names of invalid settings (never their values), or only the
 * error's class and code. Other error messages could contain connection strings or secrets.
 */
function startupReason(error: unknown): string {
  if (error instanceof Error && error.message.startsWith("Invalid environment fields:"))
    return error.message;
  const name = error instanceof Error ? error.name : typeof error;
  const code =
    error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? ` (${error.code})`
      : "";
  return `${name}${code}`;
}

void bootstrap().catch((error: unknown) => {
  process.stderr.write(
    `API startup failed. Check environment configuration and dependencies. Reason: ${startupReason(error)}\n`,
  );
  process.exitCode = 1;
});
