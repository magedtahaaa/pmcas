const references = new Map<string, string>();

export function registerReferences(value: unknown) {
  const book = (value as { _references?: Record<string, string> })?._references;
  if (book) for (const [id, label] of Object.entries(book)) references.set(id, label);
}

export function clearReferences() {
  references.clear();
}

export function displayReference<T>(value: T): T {
  if (typeof value !== 'string') return value;
  if (references.has(value)) return references.get(value) as T;
  return value.replace(/(?:sample-)?(?:client|fnd|run|rev|act|def|ws|job|rep|log|campaign|mem|user)-[A-Za-z0-9-]+/g,
    (id) => references.get(id) ?? id) as T;
}
