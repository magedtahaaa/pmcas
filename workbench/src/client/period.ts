export function isSampleClient(clientId: string) {
  return clientId === 'client-velox' || clientId === 'client-lumen' || clientId === 'sample-client-velox' || clientId === 'sample-client-lumen';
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
