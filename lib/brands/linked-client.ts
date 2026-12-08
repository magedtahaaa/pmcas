import { headers } from "next/headers";

import { parseClientToLink } from "@/lib/brands/workbench-link";

/**
 * The client-performance client a new brand will be linked to. Only present on /brands/new?client=…
 * when the server has checked that the signed-in user may see that client.
 */
export async function getClientToLink() {
  return parseClientToLink((await headers()).get("x-pmcas-client"));
}
