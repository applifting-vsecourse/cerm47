import { execSync } from 'child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { testDatabaseName, testDatabaseUrl } from './test-database';

// Creates quacker_int_test when missing (a fresh Docker volume or CI service only
// has the default database), then applies the Prisma migrations to it.
export default async function globalSetup(): Promise<void> {
  const adminUrl = new URL(testDatabaseUrl);
  adminUrl.pathname = '/postgres';
  const admin = new PrismaClient({
    adapter: new PrismaPg({ connectionString: adminUrl.toString() }),
  });
  try {
    const existing = await admin.$queryRaw<
      unknown[]
    >`SELECT 1 FROM pg_database WHERE datname = ${testDatabaseName}`;
    if (existing.length === 0) {
      // Safe to interpolate: test-database.ts only lets \w+ names through.
      await admin.$executeRawUnsafe(`CREATE DATABASE "${testDatabaseName}"`);
    }
  } finally {
    await admin.$disconnect();
  }

  execSync('pnpm exec prisma migrate deploy', {
    cwd: __dirname + '/..',
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
  });
}
