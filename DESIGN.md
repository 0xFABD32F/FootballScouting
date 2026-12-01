# DESIGN.md — ScoutLab Fuzzy

## Subject, Audience & Primary Job
- **Subject**: Hierarchical fuzzy scouting console (`Mamdani` + centroid defuzzification) for evaluating wingers and offensive football players using custom weighted criteria, complementary membership partitions ($\sum \mu_i(x) = 1$), and nested sub-systems (e.g. *Accélération* from *Vitesse maximale*, *Temps de réaction*, *Distance de déplacement*).
- **Audience**: Football scouts, recruitment analysts, and technical directors working from a matchday laptop or analyst desk.
- **Primary job**: Tune criteria and membership intervals, enter match and physical component metrics, and read an unambiguous 0–100 scouting verdict.

## Color Tokens (Turf & Analyst Press-Box Glass)
- `--turf-deep`: `#08140f` (`oklch(0.18 0.03 158)`) — deep floodlit pitch background.
- `--turf-surface`: `#0f2219` (`oklch(0.23 0.035 158)`) — solid fallback & secondary elevation.
- `--booth-glass`: `rgba(13, 29, 21, 0.72)` — smoked glass sheet (`backdrop-filter: blur(16px)`), used strictly on top-level floating desk panes over the pitch markings.
- `--chalk-ink`: `#eff3ef` — primary high-contrast chalk text (`> 12:1` against `--turf-deep`).
- `--chalk-muted`: `#a3b3aa` — hue-tinted secondary ink (`> 6:1` contrast, never neutral gray).
- `--chalk-line`: `rgba(239, 243, 239, 0.14)` — 1px pitch-line dividers and table rules.
- `--whistle-gold`: `#e2a83b` — single primary action & centroid signal accent.
- Semantic evaluation tiers (always paired with text labels):
  - `--tier-low`: `#d96b75` (*Faible*)
  - `--tier-mid`: `#e2a83b` (*Moyen*)
  - `--tier-high`: `#4cc38a` (*Élevé / Excellent*)

## Typography
- **Display**: `Bricolage Grotesque` — headings, player dossier title, verdict score (`tabular-nums`, tight `-0.025em` tracking).
- **UI & Data**: `Schibsted Grotesk` — body copy (`15px`, `1.5` line-height, `max-inline-size: 65ch`), tabular numerals (`font-variant-numeric: tabular-nums`) on all metrics, rule strengths, and degrees.
- **Monospace**: system `ui-monospace` reserved strictly for technical variable keys (`goals_per_90`).

## Layout & Shape Discipline
- Asymmetric two-zone analyst desk (`390px` dossier input / criteria list + `1fr` scouting report / calibration editor).
- Glassmorphism is applied **only** at the top-level structural panes (`header`, `form sheet`, `report sheet`, `studio panes`). Inside each sheet, hierarchy uses **1px horizontal chalk dividers and spacing** — no nested cards inside cards.
- Radius system: `12px` outer glass panes, `6px` form controls and buttons, `2px` meter bars, `0px` table cells and hairline rows.
- Flush-left alignment for headings and prose; right-aligned tabular numbers in tables.

## Motion
- One orchestrated transition on evaluation results (`240ms cubic-bezier(0.22, 1, 0.36, 1)`) for partition bars and report reveal.
- Tactile `1px` press on buttons; full `@media (prefers-reduced-motion: reduce)` and `@media (prefers-reduced-transparency: reduce)` support.

## Never-Do List
- No gradient text headlines, no glowing orbs or aurora blurs, no indigo/violet accents.
- No `Inter`, `Roboto`, or generic SaaS card stacks (`card-in-card-in-card`).
- No decorative pill badges, no emoji bullets, no arrow suffixes (`->`) on buttons, no ALL-CAPS tracked eyebrows on every section.
