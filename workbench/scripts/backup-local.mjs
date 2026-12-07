import { mkdir, open, chmod } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const directory = path.resolve(process.argv[2] ?? path.join(root, '../private-backups'));
await mkdir(directory, { recursive: true, mode: 0o700 });
await chmod(directory, 0o700);
const destination = path.join(directory, 'pmcas-' + new Date().toISOString().replace(/[:.]/g, '-') + '.dump');
const file = await open(destination, 'wx', 0o600);
try {
  const result = spawnSync('docker', ['compose', 'exec', '-T', 'postgres', 'pg_dump', '-Fc', '-U', 'pmcas_user', 'pmcas'], {
    cwd: root, stdio: ['ignore', file.fd, 'pipe'],
  });
  if (result.error || result.status !== 0) throw new Error('Local database backup failed. Check Docker and PostgreSQL.');
} finally {
  await file.close();
}
console.log(destination);
