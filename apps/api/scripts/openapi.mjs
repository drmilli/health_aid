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
  const document = SwaggerModule.createDocument(app, config);
  // The global auth guard protects every route except @Public() ones; say so per operation,
  // whether or not the controller carries @ApiBearerAuth().
  for (const ops of Object.values(document.paths)) for (const op of Object.values(ops)) {
    if (!op || typeof op !== 'object' || !op.responses) continue;
    op.security = op['x-public'] ? [] : [{ bearer: [] }];
    delete op['x-public'];
  }
  await writeFile(new URL('../../../docs/api/openapi.json', import.meta.url), JSON.stringify(document, null, 2) + '\n');
} finally { await app.close(); }
