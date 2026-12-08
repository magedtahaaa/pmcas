/**
 * A report as the client receives it: already translated, already filtered to what the client may see,
 * and frozen. The consulting track builds one when the consultant approves a report version; the
 * Workbench builds one from a published data-check snapshot. One view renders both, so the client
 * always gets the same layout. Rendering does no scoring and no filtering.
 *
 * Branding is not part of the document: the view applies the workspace's current report branding.
 */
export type ClientReportKind = "consulting" | "data-check";
export type ClientReportTone = "strong" | "needs" | "risk" | "critical" | "neutral";

export interface ClientReportTag {
  label: string;
  tone?: ClientReportTone;
}

export interface ClientReportField {
  label: string;
  value: string;
}

export interface ClientReportItem {
  title: string;
  tags?: ClientReportTag[];
  body?: string;
  fields?: ClientReportField[];
}

export interface ClientReportSection {
  title: string;
  intro?: string;
  items: ClientReportItem[];
  /** Shown instead of the items when there are none. */
  empty?: string;
}

export interface ClientReportTile {
  label: string;
  value: string;
  tone?: ClientReportTone;
  note?: string;
}

export interface ClientReportScoreRow {
  name: string;
  /** 0-100, or null when the section is not scored. Drives the bar width only. */
  score: number | null;
  scoreText: string;
  risk: string;
  tone: ClientReportTone;
  confidence: string;
}

export interface ClientReportDocument {
  schema: 1;
  kind: ClientReportKind;
  locale: "ar" | "en";
  /** Report type, e.g. "Consulting audit report". */
  title: string;
  /** The audit or period this report covers. */
  subtitle: string;
  clientName: string;
  reference: string;
  version: number | null;
  /** Already formatted for the locale. */
  issuedOn: string;
  /** Labels the view prints around the content, translated with the document. */
  labels: {
    reference: string;
    version: string;
    issuedOn: string;
    summary: string;
    poweredBy: string;
  };
  tiles: ClientReportTile[];
  summary: string[];
  scoreTable?: { title: string; columns: [string, string, string, string]; rows: ClientReportScoreRow[] };
  sections: ClientReportSection[];
  disclaimer: string;
}

/** Workspace report branding, applied when a report is shown. */
export interface ClientReportBranding {
  partnerName: string;
  /** data:image/png|jpeg|webp;base64,... (SVG is never accepted). */
  logoDataUrl: string | null;
}

/** What the report endpoints return to the view. */
export interface ClientReportPayload {
  document: ClientReportDocument;
  branding: ClientReportBranding | null;
  /** Internal previews only: the publication state the consultant is looking at. */
  status?: "approved" | "published" | "withdrawn";
}

export const RISK_TONE: Record<string, ClientReportTone> = {
  STRONG: "strong",
  NEEDS_IMPROVEMENT: "needs",
  RISK_AREA: "risk",
  CRITICAL_GAP: "critical",
};

export const SEVERITY_TONE: Record<string, ClientReportTone> = {
  CRITICAL: "critical",
  HIGH: "risk",
  MEDIUM: "needs",
  LOW: "neutral",
};
