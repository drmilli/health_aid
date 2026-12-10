import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Express } from "express";
import { INestApplication, RequestMethod, ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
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
