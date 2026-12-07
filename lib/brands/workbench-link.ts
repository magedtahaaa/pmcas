/**
 * Link between a consulting brand and a client in the client-performance workspace (Workbench).
 * `Brand.workbenchClientId` stores the owner-workspace client id. The synthetic sample clients use
 * `client-<key>` in demo mode and `sample-client-<key>` once imported into an owner workspace, so
 * both ids resolve to the same brand.
 */
export function workbenchClientIdCandidates(clientId: string): string[] {
  const candidates = [clientId];
  if (clientId.startsWith("client-")) candidates.push(`sample-${clientId}`);
  if (clientId.startsWith("sample-client-")) candidates.push(clientId.slice("sample-".length));
  return candidates;
}

export type ClientToLink = { id: string; name: string; currency: string; channels: string[] };

/** Read the internal header the PMCAS server sets (and strips from incoming requests). */
export function parseClientToLink(raw: string | null): ClientToLink | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(decodeURIComponent(raw)) as Partial<ClientToLink>;
    if (typeof value.id !== "string" || !value.id || typeof value.name !== "string") return null;
    return {
      id: value.id,
      name: value.name,
      currency: typeof value.currency === "string" ? value.currency : "",
      channels: Array.isArray(value.channels) ? value.channels.filter((entry) => typeof entry === "string") : [],
    };
  } catch {
    return null;
  }
}
