import type { Metadata, Viewport } from "next";

import { AppShell } from "@/components/layout/app-shell";
import "@fontsource-variable/readex-pro";
import "../branding/palette.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "PMCAS",
  description: "Performance Marketing & Conversion Audit System",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070b0d" },
    { media: "(prefers-color-scheme: light)", color: "#f6f8f7" },
  ],
};

// Dark ("Horizon") is the default; the stored choice is applied before paint to avoid a flash.
const themeInitScript = `(function(){try{var t=localStorage.getItem("pmcas-theme-v2");document.documentElement.classList.toggle("dark",t!=="light");}catch(e){document.documentElement.classList.add("dark");}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
