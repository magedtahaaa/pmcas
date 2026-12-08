import type { Config } from "tailwindcss";

const token = (name: string) => `rgb(from var(--${name}) r g b / <alpha-value>)`;

function scale(name: string) {
  return Object.fromEntries(
    [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((shade) => [
      shade,
      token(`ui-${name}-${shade}`),
    ]),
  );
}

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Readex Pro Variable", "Readex Pro", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      colors: {
        slate: scale("neutral"),
        teal: scale("teal"),
        copper: scale("copper"),
        emerald: scale("emerald"),
        red: scale("red"),
        amber: scale("amber"),
        "sidebar-text": token("pmcas-sidebar-text"),
        "sidebar-muted": token("pmcas-sidebar-muted"),
        "sidebar-hover": token("pmcas-sidebar-hover"),
        "sidebar-border": token("pmcas-sidebar-border"),
        sand: token("pmcas-sand"),
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
        background: token("background"),
        foreground: token("foreground"),
        primary: {
          DEFAULT: token("primary"),
          foreground: token("primary-foreground"),
        },
        secondary: {
          DEFAULT: token("secondary"),
          foreground: token("secondary-foreground"),
        },
        muted: {
          DEFAULT: token("muted"),
          foreground: token("muted-foreground"),
        },
        accent: {
          DEFAULT: token("accent"),
          foreground: token("accent-foreground"),
        },
        destructive: {
          DEFAULT: token("destructive"),
          foreground: token("destructive-foreground"),
        },
        card: {
          DEFAULT: token("card"),
          foreground: token("card-foreground"),
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};

export default config;
