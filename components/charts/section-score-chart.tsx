"use client";

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/client";

export type SectionScoreChartDatum = {
  section: string;
  fullSectionName: string;
  score: number;
  isScored: boolean;
  scoreLabel: string;
  completionLabel: string;
};

export function SectionScoreChart({ data }: { data: SectionScoreChartDatum[] }) {
  const { t, dir } = useI18n();
  const isRtl = dir === "rtl";
  const hasChartableScores = data.some((section) => section.isScored && section.score > 0);

  if (data.length === 0 || !hasChartableScores) {
    return (
      <div className="flex min-h-72 items-center justify-center rounded-md border border-dashed p-6 text-center">
        <p className="text-sm text-muted-foreground">
          {t("No chartable section scores are available yet.")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={
              isRtl
                ? { left: 12, right: -20, top: 8, bottom: 0 }
                : { left: -20, right: 12, top: 8, bottom: 0 }
            }
          >
            <XAxis
              dataKey="section"
              reversed={isRtl}
              tickFormatter={(value: string) => t(value)}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--pmcas-secondary-ink)" }}
            />
            <YAxis
              domain={[0, 100]}
              orientation={isRtl ? "right" : "left"}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--pmcas-secondary-ink)" }}
            />
            <Bar
              dataKey="score"
              fill="var(--pmcas-chart-spend)"
              stroke="var(--pmcas-chart-spend-edge)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {data.map((section) => (
          <div key={section.fullSectionName} className="min-w-0 rounded-md border p-3">
            <p className="break-words text-sm font-medium leading-5">{t(section.section)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant={section.isScored ? "outline" : "neutral"}>
                <bdi>{t(section.scoreLabel)}</bdi>
              </Badge>
              <span className="text-xs leading-5 text-muted-foreground">
                {t(section.completionLabel)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
