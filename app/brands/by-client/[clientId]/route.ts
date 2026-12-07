import { workbenchClientIdCandidates } from "@/lib/brands/workbench-link";
import { prisma } from "@/lib/db/prisma";
import { withBasePath } from "@/lib/routing";

export const dynamic = "force-dynamic";

/** Open the consulting brand linked to a client-performance client, or start one for it. */
export async function GET(_request: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const brand = await prisma.brand.findFirst({
    where: { workbenchClientId: { in: workbenchClientIdCandidates(clientId) } },
    select: { id: true },
  });
  // No linked brand yet: open the new-brand form for this client (it links the brand on create).
  const target = brand
    ? `/brands/${encodeURIComponent(brand.id)}`
    : `/brands/new?client=${encodeURIComponent(clientId)}`;

  return new Response(null, { status: 307, headers: { Location: withBasePath(target) } });
}
