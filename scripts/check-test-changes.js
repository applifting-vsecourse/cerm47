#!/usr/bin/env node
// Fails when a PR removes or rewrites lines in a test file. Adding tests is fine.
// Usage: node scripts/check-test-changes.js <base-ref>   (e.g. origin/main)
const { execFileSync } = require('child_process');

const base = process.argv[2];
if (!base) {
  console.error('Usage: node scripts/check-test-changes.js <base-ref>');
  process.exit(2);
}

const isTestFile = (file) =>
  /(\.spec\.ts|\.int-spec\.ts|\.test\.tsx?)$/.test(file) ||
  file.startsWith('apps/frontend/e2e/');

// --no-renames: a moved test file counts as deleted + added, so it is flagged.
const numstat = execFileSync(
  'git',
  ['diff', '--numstat', '--no-renames', `${base}...HEAD`],
  { encoding: 'utf8' },
);

const touched = numstat
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [added, removed, file] = line.split('\t');
    // Binary files show "-"; count them as rewritten, we cannot see inside.
    return {
      file,
      added,
      removed: removed === '-' ? Infinity : Number(removed),
    };
  })
  .filter(({ file }) => isTestFile(file));

const rewritten = touched.filter(({ removed }) => removed > 0);

if (rewritten.length > 0) {
  console.error('Test files with removed or rewritten lines:');
  for (const { file, removed } of rewritten) {
    console.error(
      `  ${file} (${removed === Infinity ? 'binary' : `-${removed}`})`,
    );
  }
  console.error(
    'Only added lines are allowed in tests: new files, new tests, new checks.',
  );
  process.exit(1);
}

console.log(`OK: ${touched.length} test file(s) changed, only lines added.`);
