export type VisualTone =
  | "dashboard"
  | "brands"
  | "audits"
  | "findings"
  | "recommendations"
  | "experiments"
  | "reports"
  | "exports"
  | "neutral";

type VisualToneConfig = {
  marker: string;
  label: string;
  headerClass: string;
  markerClass: string;
  iconClass: string;
  cardClass: string;
  hoverClass: string;
  accentBorderClass: string;
  textClass: string;
};

export const visualToneConfig: Record<VisualTone, VisualToneConfig> = {
  dashboard: {
    marker: "📊",
    label: "Dashboard",
    headerClass: "border-teal-300/80 bg-teal-100/55",
    markerClass: "border-teal-300 bg-teal-100 text-teal-900",
    iconClass: "border-teal-300 bg-teal-100 text-teal-900",
    cardClass: "border-teal-300/80 bg-teal-50/75",
    hoverClass: "hover:border-teal-400/80 hover:bg-teal-100/65",
    accentBorderClass: "border-s-teal-600",
    textClass: "text-teal-900",
  },
  brands: {
    marker: "🏷️",
    label: "Brands",
    headerClass: "border-teal-300/80 bg-teal-100/55",
    markerClass: "border-teal-300 bg-teal-100 text-teal-900",
    iconClass: "border-teal-300 bg-teal-100 text-teal-900",
    cardClass: "border-teal-300/80 bg-teal-50/75",
    hoverClass: "hover:border-teal-400/80 hover:bg-teal-100/65",
    accentBorderClass: "border-s-teal-600",
    textClass: "text-teal-900",
  },
  audits: {
    marker: "🧭",
    label: "Audits",
    headerClass: "border-teal-300/85 bg-teal-100/60",
    markerClass: "border-teal-300 bg-teal-100 text-teal-900",
    iconClass: "border-teal-300 bg-teal-100 text-teal-900",
    cardClass: "border-teal-300/85 bg-teal-50/80",
    hoverClass: "hover:border-teal-500/70 hover:bg-teal-100/65",
    accentBorderClass: "border-s-teal-600",
    textClass: "text-teal-900",
  },
  findings: {
    marker: "⚠️",
    label: "Findings",
    headerClass: "border-copper-300/85 bg-copper-100/60",
    markerClass: "border-copper-300 bg-copper-100 text-copper-950",
    iconClass: "border-copper-300 bg-copper-100 text-copper-950",
    cardClass: "border-copper-300/85 bg-copper-50/80",
    hoverClass: "hover:border-copper-500/70 hover:bg-copper-100/65",
    accentBorderClass: "border-s-copper-600",
    textClass: "text-copper-950",
  },
  recommendations: {
    marker: "💡",
    label: "Recommendations",
    headerClass: "border-teal-300/85 bg-teal-100/60",
    markerClass: "border-teal-300 bg-teal-100 text-teal-900",
    iconClass: "border-teal-300 bg-teal-100 text-teal-900",
    cardClass: "border-teal-300/85 bg-teal-50/80",
    hoverClass: "hover:border-teal-500/70 hover:bg-teal-100/65",
    accentBorderClass: "border-s-teal-600",
    textClass: "text-teal-900",
  },
  experiments: {
    marker: "🧪",
    label: "Experiments",
    headerClass: "border-slate-300/85 bg-slate-100/60",
    markerClass: "border-slate-300 bg-slate-100 text-slate-900",
    iconClass: "border-slate-300 bg-slate-100 text-slate-900",
    cardClass: "border-slate-300/85 bg-slate-50/80",
    hoverClass: "hover:border-slate-500/70 hover:bg-slate-100/65",
    accentBorderClass: "border-s-slate-600",
    textClass: "text-slate-900",
  },
  reports: {
    marker: "📄",
    label: "Reports",
    headerClass: "border-slate-300 bg-slate-100/75",
    markerClass: "border-slate-300 bg-slate-100 text-slate-900",
    iconClass: "border-slate-300 bg-slate-100 text-slate-900",
    cardClass: "border-slate-300 bg-slate-50/90",
    hoverClass: "hover:border-slate-400 hover:bg-slate-100/75",
    accentBorderClass: "border-s-slate-600",
    textClass: "text-slate-900",
  },
  exports: {
    marker: "⬇️",
    label: "Exports",
    headerClass: "border-teal-300/85 bg-teal-100/60",
    markerClass: "border-teal-300 bg-teal-100 text-teal-900",
    iconClass: "border-teal-300 bg-teal-100 text-teal-900",
    cardClass: "border-teal-300/85 bg-teal-50/80",
    hoverClass: "hover:border-teal-500/70 hover:bg-teal-100/65",
    accentBorderClass: "border-s-teal-600",
    textClass: "text-teal-900",
  },
  neutral: {
    marker: "",
    label: "Neutral",
    headerClass: "border-border/80 bg-card",
    markerClass: "border-border bg-background text-foreground",
    iconClass: "border-border bg-background text-muted-foreground",
    cardClass: "border-border/80 bg-card",
    hoverClass: "hover:border-primary/25 hover:bg-muted/15",
    accentBorderClass: "border-s-border",
    textClass: "text-foreground",
  },
};

export function getVisualTone(tone: VisualTone = "neutral") {
  return visualToneConfig[tone];
}
