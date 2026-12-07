const SAMPLE_CLIENT_KEYS = ['velox', 'lumen', 'nakhla', 'rayhan', 'itqan', 'naqaa'];

/** Synthetic seed clients (demo namespace, or imported into an owner workspace with a "sample-" prefix). */
export function isSampleClient(clientId: string) {
  return SAMPLE_CLIENT_KEYS.some((key) => clientId === 'client-' + key || clientId === 'sample-client-' + key);
}

export function defaultPeriod(clientId: string) {
  if (isSampleClient(clientId)) return { start: '2026-11-08', end: '2026-11-14' };
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 6);
  const isoDay = (date: Date) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 10);
  };
  return { start: isoDay(start), end: isoDay(today) };
}
