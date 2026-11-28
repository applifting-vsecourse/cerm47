import { testDatabaseUrl } from './test-database';

// Assigned, never defaulted: a DATABASE_URL from the shell must not win.
process.env.DATABASE_URL = testDatabaseUrl;
process.env.BETTER_AUTH_SECRET ??= 'integration_test_secret';
process.env.SUPERADMIN_EMAIL ??= 'admin@example.com';
process.env.SUPERADMIN_PASSWORD ??= 'adminpassword';
