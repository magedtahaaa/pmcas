import { spawnSync } from 'node:child_process';
import { open } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const filename = process.argv[2];
if (!filename) throw new Error('Provide the private dump file to restore into a temporary database.');
const temporaryDatabase = 'pmcas_restore_check_' + randomBytes(8).toString('hex');
const compose = (args, options = {}) => {
  const result = spawnSync('docker', ['compose', 'exec', '-T', 'postgres', ...args], {
    cwd: root, encoding: 'utf8', ...options,
  });
  if (result.error || result.status !== 0) throw new Error('Restore verification failed for ' + args[0] + '.');
  return result.stdout;
};
let created = false;
try {
  compose(['createdb', '-U', 'pmcas_user', temporaryDatabase]);
  created = true;
  const backup = await open(filename, 'r');
  try {
    compose(['pg_restore', '-U', 'pmcas_user', '-d', temporaryDatabase, '--no-owner', '--exit-on-error'],
      { stdio: [backup.fd, 'pipe', 'pipe'] });
  } finally { await backup.close(); }
  const query = `SELECT id, md5(state::text) FROM "WorkbenchState"
    WHERE id IN ('local-v1','demo-v1','demo-v2','demo-v3') ORDER BY id`;
  const restored = compose(['psql', '-U', 'pmcas_user', '-d', temporaryDatabase, '-Atc', query]);
  const current = compose(['psql', '-U', 'pmcas_user', '-d', 'pmcas', '-Atc', query]);
  if (!restored.trim()) throw new Error('The backup contains no expected Workbench namespaces.');
  if (restored !== current) throw new Error('Restored data differs from the live workspace. Check for writes after the backup.');
  console.log('Restore succeeded. Owner and demo states match the live database.');
} finally {
  if (created) compose(['dropdb', '-U', 'pmcas_user', temporaryDatabase]);
}
