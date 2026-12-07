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
