import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Express } from "express";
import { INestApplication, RequestMethod, ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import helmet from "helmet";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter";
import { ENVIRONMENT, Environment } from "./config/environment";
export function configureApplication(app: INestApplication): void {
  const env = app.get<Environment>(ENVIRONMENT);
  const proxyIps = env.TRUST_PROXY_IPS.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const server: Express = app.getHttpAdapter().getInstance();
  server.set(
    "trust proxy",
    proxyIps.length
      ? proxyIps
      : env.TRUST_PROXY_HOPS > 0
        ? env.TRUST_PROXY_HOPS
        : false,
  );
  server.use(trustedProxyAddress(env.API_PROXY_SECRET));
  app.use(helmet());
  (app as NestExpressApplication).useBodyParser("json", { limit: "14mb" });
  // The status page lives at the base address; everything else is under /v1.
  app.setGlobalPrefix("v1", { exclude: [{ path: "/", method: RequestMethod.GET }] });
  app.enableCors({
    origin: env.CORS_ORIGINS.split(",").map((value) => value.trim()),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  if (env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("Health Aid API")
      .setVersion("1")
      .addBearerAuth()
      .build();
    SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config));
  }
  app.enableShutdownHooks();
}

const PROXY_SECRET_HEADER = "x-health-aid-proxy-secret";
const PROXY_CLIENT_HEADER = "x-health-aid-client-ip";

/**
 * Requests passed through the web app's own domain carry the visitor's address and the shared
 * API_PROXY_SECRET. Only then is that address used as the request's IP (for rate limits);
 * otherwise the headers are ignored. Both headers are always removed before anything else runs.
 */
export function trustedProxyAddress(secret: string | undefined) {
  const expected = secret ? Buffer.from(secret) : null;
  return (
    request: { headers: Record<string, string | string[] | undefined> },
    _response: unknown,
    next: () => void,
  ) => {
    const given = request.headers[PROXY_SECRET_HEADER];
    const client = request.headers[PROXY_CLIENT_HEADER];
    delete request.headers[PROXY_SECRET_HEADER];
    delete request.headers[PROXY_CLIENT_HEADER];
    if (expected && typeof given === "string" && typeof client === "string") {
      const provided = Buffer.from(given);
      const address = client.trim();
      if (
        provided.length === expected.length &&
        timingSafeEqual(provided, expected) &&
        isIP(address)
      )
        Object.defineProperty(request, "ip", { value: address, configurable: true });
    }
    next();
  };
}
