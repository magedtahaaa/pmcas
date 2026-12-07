# PMCAS design system — "Horizon"

Direction: a calm, dark analytics product. Near-black petrol surfaces, one warm ember accent that glows like light on a horizon, generous space, and real product UI as the hero image. It learns from premium dark SaaS sites (the owner's reference: a dark AI-analytics template with a single orange accent, a glowing horizon arc, a framed dashboard and bento cards). It keeps PMCAS's own petrol, mint and copper brand, and borrows no logo, copy or imagery.

Arabic is the first language: every layout works right-to-left, Arabic line heights are looser, and numbers stay left-to-right.

## Color

Tokens live in `branding/palette.css`. Pages use the token names, never raw values.

| Token | Dark (default) | Light | Role |
| --- | --- | --- | --- |
| `--pmcas-canvas` | `#070b0d` | `#f6f8f7` | Page background |
| `--pmcas-surface` | `#0e1619` | `#ffffff` | Cards, panels, inputs |
| `--pmcas-raised` | `#142024` | `#edf3f1` | Hover rows, nested panels, sidebar active item |
| `--pmcas-line` | `#1f2e33` | `#dbe6e2` | Borders and dividers |
| `--pmcas-ink` | `#f2f5f4` | `#13272e` | Primary text |
| `--pmcas-secondary-ink` | `#9aa9a7` | `#526966` | Secondary text (≥ 4.5:1 on canvas and surface) |
| `--pmcas-action` | `#f07a32` ember | `#b4501a` | Primary buttons, links, active states |
| `--pmcas-on-action` | `#160a03` | `#ffffff` | Text on primary buttons (≥ 7:1) |
| `--pmcas-glow` | `#f07a32` at 15–45% | same, lower | Glows behind the hero, featured cards and focus |
| `--pmcas-mint` | `#83b4ae` | `#487674` | Second data series, positive states |
| Status | `#34d399` / `#fbbf24` / `#f87171` | Tailwind 700 shades | Pass, warning, fail (always with a text label) |

Charts: spend is neutral, platform conversions ember, independent conversions mint.

## Typography

One family: **Readex Pro** (variable, self-hosted, Arabic and Latin). JetBrains-style mono is not loaded; IDs use tabular figures instead.

| Step | Size / line height | Use |
| --- | --- | --- |
| Display | `clamp(2.6rem, 6vw, 4.6rem)` / 1.1 (Arabic 1.3) | Home hero |
| H1 | 2rem / 1.25 | Page titles |
| H2 | 1.5rem / 1.35 | Section titles |
| H3 | 1.125rem / 1.45 | Card titles |
| Body | 1rem / 1.7 (Arabic 1.85) | Text |
| Small | 0.875rem / 1.6 | Labels, table cells |
| Micro | 0.75rem / 1.5 | Captions, badges |

Weights: 400 body, 500 labels and buttons, 600 headings. No gradient text.

## Spacing and layout

4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Public sections use 96–128px vertical rhythm. Content width 1200px; reading width 680px; the app is fluid with a 260px sidebar.

## Shape and depth

Radius: 10px inputs, 14px buttons and chips (pill chips 999px), 20px cards, 28px large frames. Depth comes from light, not heavy shadows: a 1px top highlight (`inset 0 1px 0 #ffffff0d`), one soft card shadow, and the ember glow reserved for one focal element per view.

## Components

- **Primary button:** ember fill, dark ink, 14px radius, inner top highlight; hover brightens and adds a soft glow; focus ring 2px ember with offset; disabled 50% opacity.
- **Secondary button:** translucent surface, ember-tinted 1px border, faint inner ember glow at the bottom.
- **Quiet button / link:** text only, ember on hover.
- **Chip:** pill with an ember "new"/status segment and a neutral label segment.
- **Card:** surface, 1px line, 20px radius, top highlight. Featured card: ember border and glow.
- **Inputs:** surface fill, line border, 10px radius, ember focus ring.
- **Navigation:** sticky translucent header with blur; app sidebar on the canvas with an ember rail on the active item.
- **Status badges:** draft, accepted, dismissed, in progress, completed, exported. Each has a dot and a label, never color alone.
- **Tables:** quiet header row, line dividers, hover row on `--pmcas-raised`, clear empty state.

## Imagery and icons

Lucide icons at 1.5px stroke. The hero image is the product itself: a framed dashboard built from real components with synthetic data, labelled as sample data. Glows and the horizon arc are CSS (radial and conic gradients), no stock photos, no 3D renders. Motion is a short fade-up on reveal; nothing moves when `prefers-reduced-motion` is set.
