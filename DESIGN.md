# NEXUS design system: Data-Dense Dashboard

A business operations dashboard. The page is a flat, cool near-white; work sits on white cards with 12px corners and a light shadow; navy carries structure and selection, and one amber action per screen says what to do next. Direction chosen by the user on 2026-11-16 from the ui-ux-pro-max design-system generator, replacing Grid Specimen (the construction grid, square panels and cell-built numerals are gone).

Where things live:

- `design-system/nexus/MASTER.md`, `tokens.json`, `tokens.css`: the generated system. Do not edit by hand.
- `design-system/nexus/pages/app-shell.md`: where the app departs from the generated master, and why. It overrides the master.
- `frontend/src/App.css`: the implementation. Its `:root` blocks are the three token layers.
- `docs/brand-guidelines.md`: colour, type, logo, voice.

## Tokens

Three layers, all in `frontend/src/App.css`:

1. **Primitives**: raw values (`--navy-800`, `--amber-600`, `--space-lg`, `--radius-md`).
2. **Semantic**: what a value is for (`--color-primary`, `--color-card`, `--color-warning`). This is the only layer the dark theme overrides.
3. **Component**: per-component hooks (`--button-primary-bg`, `--card-radius`, `--input-border`).

Components use semantic or component tokens only. No raw hex below the token blocks. Check with the skill's `design-system/scripts/validate-tokens.cjs --dir frontend/src/`: the only hex it should report is in the primitive block.

## Colors

Light is the default. The rail switch sets `data-theme="dark"`, stored as `nexus_theme`.

| Token | Light | Job |
| --- | --- | --- |
| `--color-primary`, `--color-primary-hover`, `--color-primary-soft`, `--color-on-primary` | `#1E40AF` | Links, selection, secondary buttons, focus ring, the logo tile |
| `--color-accent`, `--color-on-accent` | `#D97706`, black | The primary action on a screen; the "needs you" KPI card |
| `--color-background`, `--color-card`, `--color-muted` | `#F8FAFC`, `#FFFFFF`, `#E9EEF6` | Page, cards, table heads and inset areas |
| `--color-foreground`, `--color-muted-foreground` | `#1E3A8A`, `#475569` | Primary text; secondary text, labels and hints |
| `--color-border` | `#DBEAFE` | Card borders and row rules (decorative, 1.2:1) |
| `--color-input` | `#7C8BA1` | Outlines of inputs and other controls (3.5:1) |
| `--color-warning` / `-soft` | `#B45309` / `#FEF3C7` | Waiting on someone: needs sign-off, needs setup |
| `--color-destructive-text` / `-soft`, `--color-destructive` | `#B91C1C` / `#FEE2E2`, `#DC2626` | Failed or blocked; destructive button fill |
| `--color-success` / `-soft` | `#15803D` / `#DCFCE7` | Ran clean, ready, connected |

State colour never appears outside a state. Amber is used once per screen; if two things are amber, one is wrong.

Dark pairs are lighter, less saturated tones of the same roles (page `#0B1220`, card `#111A2E`, text `#E2E8F0`, primary `#7FB0FF`, accent `#F59E0B`). Both themes were measured: every text pair is at least 4.5:1 and every control outline at least 3:1. The table is in `docs/brand-guidelines.md`.

## State vocabulary

`components/StatePill.jsx` with `format.js` (`stateTone`, `stateLabel`). Every state is a word plus a shape: square for clean, triangle for waiting, octagon for failed or blocked, hollow square for off. API words are translated to plain ones ("executed" reads "Ran", "setup_required" reads "Needs setup"). A rejection by the operator is "off", never a failure. Every state word the backend returns has a tone in `STATE_TONES`; add new ones there.

## Typography

Fira Sans for sentences, Fira Code for headings, figures, references, times, money and code. Both self-hosted through `@fontsource` so the installed app works offline. Ligatures are off in data.

| Token | Size | Use |
| --- | --- | --- |
| `--t-xs` | 0.75rem | Table heads, hints, group labels |
| `--t-s` | 0.8125rem | States, secondary controls, references |
| `--t-m` | 0.875rem | Body, controls, section headings (Fira Code 600) |
| `--t-l` | 1rem | Item titles, composer |
| `--t-xl` | 1.5rem | Page titles (Fira Code 600) |

KPI values are `.kpi-value`: Fira Code 600 at 2rem (1.5rem in compact rows), tabular figures.

## Spacing, shape, depth

- **Spacing**: the dense scale, `--space-xs` 2px, `sm` 4, `md` 8, `lg` 12, `xl` 16, `2xl` 24, `3xl` 32. Use a token whenever the value is on the scale.
- **Radius**: controls 8px (`--radius-md`), cards 12px (`--radius-lg`), dialogs and the command palette 16px (`--radius-xl`), small chips 4px.
- **Depth**: cards carry `--shadow-sm`; popovers `--shadow-lg`; dialogs `--shadow-xl` over a 50% scrim with a 4px blur. Cards do not lift on hover because they are not links.

## Layout

- **Shell**: 232px rail (brand, Daily / Workspace / System groups, status and theme), sticky 56px top bar (command search, Approvals with count, New chat), then the page. The active nav item is a soft navy row with a 3px navy bar.
- **Pages**: `.page-head` (title, one sentence, optional actions) over sections. The page title is the only `h1`; section headings are `h2`, headings inside a panel `h3`. Each section is a `.section-head` and then a table, a list of cards, or an empty state.
- **Briefing** (`pages/BriefingPage.jsx`): four KPI cards, then the sign-off queue and activity log beside spend cap, systems and next automations. The sign-off card turns amber only while something is waiting. The log marks where the operator was last here.
- **Chat**: conversations panel (288px) beside the thread; composer pinned to the bottom.
- **Narrow screens**: below 860px the rail and the conversations panel become drawers; below 1100px the Briefing stacks and KPI cards go two by two.

## Components

- **Buttons** `.btn`: navy 2px outline by default; `.primary` is amber with black text and is the one primary action of its form or screen; `.small`; `.attention` (amber outline, used when approvals wait). `.link-button` for in-line navigation.
- **Tables** `table.log` in `.table-scroll`: muted head, hairline rows, a soft navy row on hover, mono `num` and `ref` cells, `row-actions` on the right.
- **KPI cards** `.figures` / `.figure`: label, one line of context, the value.
- **Approval** `.approval`: reference, waiting state with how long it has been held, the proposed action, arguments as a definition list, then Approve and run / Reject.
- **Key-value rows** `.kv`: label with optional small detail on the left, value or state on the right.
- **Empty state** `.empty-state`: dashed card that says what will appear here and how to make it happen.
- **Forms**: `.form-row` with labelled `.field`s; `.segmented` for small filters. Every input, select and textarea sits in a `.field` with a visible label; a placeholder is only ever an example, never the label. Focus shows a navy border and a 3px ring.
- **Targets**: in-line links and actions are at least 24px tall. On touch screens (`pointer: coarse`) every control is at least 44px and field text is 16px, so iOS does not zoom the page on focus.
- **Overlays**: approvals drawer, command palette, confirm dialog, model picker and toasts.

## Motion

Subtle (3 of 10). Colour, border and shadow changes ease over 150 to 200ms. A page's sections rise 12px and fade in over 350ms when the page opens; overlays pop or slide in. Nothing loops. Everything is disabled under `prefers-reduced-motion`. No animation library is used.

## Icons

`frontend/src/components/Icon.jsx`: one 24px grid, 1.6 stroke, round caps. No emoji or Unicode glyphs as icons.

## Rules

- No kicker or eyebrow labels above headings.
- No gradients, glows or glass. No retro or physical-object metaphors.
- Every record the operator may need to cite carries a reference (`AP-…` approvals, `#…` tool runs, `R-…` automation runs).
- Dates and times go through `format.js`; never print a raw ISO string.
- New components use tokens only; no raw hex in components.
- Show honest states: if something is not configured, say so and link to where it is set up.
