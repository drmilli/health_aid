import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFile } from 'node:fs/promises';
import { AppModule } from '../dist/app.module.js';
// Deterministic offline generation; no vendor credentials or database needed.
for (const key of ['DATABASE_URL', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) delete process.env[key];
process.env.NODE_ENV = 'test';
const app = await NestFactory.create(AppModule, { logger: false });
try {
  app.setGlobalPrefix('v1');
  const config = new DocumentBuilder().setTitle('Health Aid API').setVersion('1').addBearerAuth().build();
  await writeFile(new URL('../../../docs/api/openapi.json', import.meta.url), JSON.stringify(SwaggerModule.createDocument(app, config), null, 2) + '\n');
} finally { await app.close(); }
