import { AppModule } from '@/app.module';
import { PrismaService } from '@/core/prisma/prisma.service';
import { setupApp } from '@/setup-app';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  return app;
}

// Empties every table (not the migrations table), so each test starts clean.
export async function resetDatabase(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const names = tables.map((table) => `"${table.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${names} RESTART IDENTITY CASCADE`,
  );
}

// Registers a user through BetterAuth's real endpoint and returns the session
// cookie, to send as `.set('Cookie', cookie)`.
export async function signUp(
  app: INestApplication,
  email = 'duck@example.com',
): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/auth/sign-up/email')
    .send({ email, password: 'password-123', name: 'Test Duck' })
    .expect(200);
  return (response.get('Set-Cookie') ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}
