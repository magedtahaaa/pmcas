import { Badge } from "@/components/ui/badge";
import { toDisplayScore } from "@/lib/scoring";

export function ScoreBadge({ score }: { score: number }) {
  return (
    <Badge variant="outline">
      <bdi dir="ltr">{toDisplayScore(score)} / 100</bdi>
    </Badge>
  );
}
