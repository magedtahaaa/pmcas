/**
 * One navigation map for the whole PMCAS system. Both shells render it:
 * the Workbench (React SPA, client performance) and the consulting track (Next.js under /consulting).
 * Plain data only, so each app maps `icon` to its own lucide-react import.
 */

export type NavLocale = "ar" | "en";

export type NavIcon =
  | "home"
  | "overview"
  | "data"
  | "checks"
  | "alerts"
  | "reports"
  | "dashboard"
  | "brands"
  | "audits"
  | "reviews"
  | "clientReports"
  | "findings"
  | "recommendations"
  | "experiments"
  | "exports"
  | "settings";

export type NavItem = {
  id: string;
  label: Record<NavLocale, string>;
  icon: NavIcon;
  /** Absolute path on the unified server. `:client` / `:workspace` are filled by the shell. */
  href: string;
  /** Item belongs to the consulting track (served by Next.js under /consulting). */
  consulting?: boolean;
  /** Needs a selected client; disabled until one is chosen. */
  needsClient?: boolean;
  /** Workspace administrators only. */
  adminOnly?: boolean;
};

export type NavGroup = {
  id: "home" | "client" | "consulting" | "admin";
  label: Record<NavLocale, string>;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "home",
    label: { ar: "الرئيسية", en: "Home" },
    items: [
      { id: "clients", label: { ar: "العملاء ومساحة العمل", en: "Clients & workspace" }, icon: "home", href: "/workspaces" },
    ],
  },
  {
    id: "client",
    label: { ar: "أداء العميل", en: "Client performance" },
    items: [
      { id: "client-overview", label: { ar: "نظرة عامة", en: "Overview" }, icon: "overview", href: "/clients/:client/overview", needsClient: true },
      { id: "client-data", label: { ar: "البيانات والاستيراد", en: "Data & imports" }, icon: "data", href: "/clients/:client/data", needsClient: true },
      { id: "client-audits", label: { ar: "فحص البيانات", en: "Data checks" }, icon: "checks", href: "/clients/:client/audits", needsClient: true },
      { id: "client-findings", label: { ar: "نتائج الفحص", en: "Check results" }, icon: "alerts", href: "/clients/:client/findings", needsClient: true },
      { id: "client-reports", label: { ar: "التقارير", en: "Reports" }, icon: "reports", href: "/clients/:client/reports", needsClient: true },
    ],
  },
  {
    id: "consulting",
    label: { ar: "التدقيق الاستشاري", en: "Consulting audit" },
    items: [
      { id: "consulting-dashboard", label: { ar: "لوحة المتابعة", en: "Dashboard" }, icon: "dashboard", href: "/consulting/dashboard", consulting: true },
      { id: "consulting-brands", label: { ar: "العلامات التجارية", en: "Brands" }, icon: "brands", href: "/consulting/brands", consulting: true },
      { id: "consulting-audits", label: { ar: "عمليات التدقيق", en: "Audits" }, icon: "audits", href: "/consulting/audits", consulting: true },
      { id: "consulting-findings", label: { ar: "النتائج", en: "Findings" }, icon: "findings", href: "/consulting/findings", consulting: true },
      { id: "consulting-recommendations", label: { ar: "التوصيات", en: "Recommendations" }, icon: "recommendations", href: "/consulting/recommendations", consulting: true },
      { id: "consulting-experiments", label: { ar: "التجارب", en: "Experiments" }, icon: "experiments", href: "/consulting/experiments", consulting: true },
      { id: "consulting-reviews", label: { ar: "مراجعات التدقيق", en: "Audit reviews" }, icon: "reviews", href: "/consulting/audit-reviews", consulting: true },
      { id: "consulting-reports", label: { ar: "تقارير العملاء", en: "Client reports" }, icon: "clientReports", href: "/consulting/reports", consulting: true },
      { id: "consulting-exports", label: { ar: "التصدير", en: "Exports" }, icon: "exports", href: "/consulting/exports", consulting: true },
    ],
  },
  {
    id: "admin",
    label: { ar: "الإدارة", en: "Administration" },
    items: [
      { id: "settings", label: { ar: "الإعدادات", en: "Settings" }, icon: "settings", href: "/workspaces/:workspace/settings", adminOnly: true },
    ],
  },
];

/** Shared browser storage keys (same origin for both shells). */
export const SHARED_KEYS = {
  theme: "pmcas-theme-v2",
  locale: "pmcas-locale",
  activeClient: "pmcas-active-client",
} as const;

export function resolveNavHref(item: NavItem, context: { client?: string | null; workspace?: string | null }) {
  if (item.href.includes(":client") && !context.client) return null;
  if (item.href.includes(":workspace") && !context.workspace) return null;
  return item.href
    .replace(":client", encodeURIComponent(context.client ?? ""))
    .replace(":workspace", encodeURIComponent(context.workspace ?? ""));
}

/** Which nav item a path belongs to (longest matching prefix), for highlighting. */
export function activeNavItemId(pathname: string): string | null {
  const clientMatch = pathname.match(/^\/clients\/[^/]+\/(overview|data|audits|findings|reports)$/);
  if (clientMatch) return `client-${clientMatch[1]}`;
  if (/^\/workspaces\/[^/]+\/settings$/.test(pathname)) return "settings";
  if (pathname === "/workspaces" || pathname === "/") return "clients";
  if (pathname.startsWith("/consulting")) {
    const rest = pathname.slice("/consulting".length) || "/dashboard";
    if (/^\/audits\/[^/]+\/summary/.test(rest)) return "consulting-reviews";
    if (/^\/audits\/[^/]+\/report/.test(rest)) return "consulting-reports";
    const section = rest.split("/")[1] ?? "dashboard";
    const map: Record<string, string> = {
      "": "consulting-dashboard",
      dashboard: "consulting-dashboard",
      brands: "consulting-brands",
      audits: "consulting-audits",
      findings: "consulting-findings",
      recommendations: "consulting-recommendations",
      experiments: "consulting-experiments",
      "audit-reviews": "consulting-reviews",
      reports: "consulting-reports",
      exports: "consulting-exports",
    };
    return map[section] ?? null;
  }
  return null;
}

/** Breadcrumb for a path: the navigation group and the page inside it (both already in `locale`). */
export function navBreadcrumb(pathname: string, locale: NavLocale): { group: string; page: string } | null {
  const id = activeNavItemId(pathname);
  if (!id) return null;
  for (const group of NAV_GROUPS) {
    const item = group.items.find((entry) => entry.id === id);
    if (item) return { group: group.label[locale], page: item.label[locale] };
  }
  return null;
}
