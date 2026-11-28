// The integration tests wipe every table between tests, so the dev database
// must never be reachable from here: the name has to end in `_test`.
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgresql://quacker:quacker@localhost:5433/quacker_int_test';

export const testDatabaseName = new URL(testDatabaseUrl).pathname.slice(1);

if (!/^\w+_test$/.test(testDatabaseName)) {
  throw new Error(
    `Refusing to run integration tests against "${testDatabaseName}": the database name must end in _test.`,
  );
}
