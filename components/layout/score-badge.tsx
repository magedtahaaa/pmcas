import { Badge } from "@/components/ui/badge";

export function ScoreBadge({ score }: { score: number }) {
  return (
    <Badge variant="outline">
      <bdi dir="ltr">{Math.round(score)} / 100</bdi>
    </Badge>
  );
}
