// Resolves the Next.js "@/..." path alias (and extensionless relative imports inside the
// project) for Node's built-in test runner, so domain modules can be tested directly.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
const candidates = (base) => [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`];

function findFile(path) {
  return candidates(path).find((candidate) => existsSync(candidate) && !candidate.endsWith('/') && !existsSync(`${candidate}/`));
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const file = findFile(fileURLToPath(new URL(specifier.slice(2), root)));
    if (file) return nextResolve(pathToFileURL(file).href, context);
  }
  if (specifier.startsWith('.') && context.parentURL?.startsWith(root.href) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
    const file = findFile(fileURLToPath(new URL(specifier, context.parentURL)));
    if (file) return nextResolve(pathToFileURL(file).href, context);
  }
  return nextResolve(specifier, context);
}
