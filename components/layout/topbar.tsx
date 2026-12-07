import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";

export function Topbar() {
  return (
    <header className="pmcas-app-header sticky top-0 z-10 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">Performance Marketing & Conversion Audit System</p>
        <p className="text-xs text-muted-foreground">Internal consulting workspace</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Badge variant="neutral" className="max-sm:hidden">
          MVP workspace
        </Badge>
        <ThemeToggle />
      </div>
    </header>
  );
}
