/** Mount point of the consulting track inside the unified PMCAS server. */
export const CONSULTING_BASE_PATH = "/consulting";

/**
 * For plain HTML attributes (form actions, raw anchors) that Next.js does not prefix.
 * `Link`, `redirect()` and `router.*` already add the base path.
 */
export function withBasePath(path: string) {
  return `${CONSULTING_BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
