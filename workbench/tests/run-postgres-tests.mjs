import { spawnSync } from 'node:child_process';

process.loadEnvFile(new URL('../../.env', import.meta.url));
const current = new URL(process.env.DATABASE_URL);
if (!['127.0.0.1', 'localhost'].includes(current.hostname)) {
  throw new Error('PostgreSQL acceptance tests require a local database.');
}
current.pathname = '/pmcas_workbench_test';
const env = { ...process.env, DATABASE_URL: current.href, PMCAS_TEST_DATABASE_URL: current.href };
function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], new URL('../..', import.meta.url));
run(process.execPath, ['--test', 'tests/postgres.test.ts'], new URL('..', import.meta.url));
