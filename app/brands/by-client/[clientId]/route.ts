import { workbenchClientIdCandidates } from "@/lib/brands/workbench-link";
import { prisma } from "@/lib/db/prisma";
import { withBasePath } from "@/lib/routing";

export const dynamic = "force-dynamic";

/** Open the consulting brand linked to a client-performance client (or the brand list if none is linked yet). */
export async function GET(_request: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const brand = await prisma.brand.findFirst({
    where: { workbenchClientId: { in: workbenchClientIdCandidates(clientId) } },
    select: { id: true },
  });
  const target = brand ? `/brands/${encodeURIComponent(brand.id)}` : "/brands";

  return new Response(null, { status: 307, headers: { Location: withBasePath(target) } });
}
