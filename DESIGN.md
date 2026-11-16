# NEXUS design system: Grid Specimen

A business operations tool set on a visible construction grid. The ground is near-white and ruled with faint blue hairlines; work sits on white, square-cornered panels; the figures that need the operator are built cell by cell at large size. Direction chosen by the user on 2026-11-15, replacing the dark command surface. Source of truth: `frontend/src/App.css` (`:root` tokens).

## World

- **Ground**: `.workspace` carries the grid, two 1px `--grid` gradients on a `--cell` (24px) module over `--ground`.
- **Panels**: `--panel` with a 1px `--line` border and no radius. The figure row and page heads use a `--blue` hairline.
- **Signature**: `components/GridNumeral.jsx` draws figures on a 5x7 cell matrix with outer corners cut on the diagonal. Cells assemble in sequence when a figure loads or changes; reduced motion shows them complete.
- **Accent plane**: one per screen at most. On the Briefing the sign-off figure fills with `--blue` only while something is waiting.
- **Mark**: `components/Logo.jsx` and `public/nexus-icon.svg`, a cut-corner N on a blue square.

## Colors

Light is the default (an operator at a desk in daylight). The rail switch sets `data-theme="dark"`, stored as `nexus_theme`.

| Token | Job |
| --- | --- |
| `--blue`, `--blue-ink`, `--blue-soft`, `--on-blue` | Selection, primary action, links, section headings, focus ring, the accent plane |
| `--ground`, `--grid`, `--panel`, `--sunk` | Page ground, grid lines, panels, table heads and inset areas |
| `--ink`, `--ink-2`, `--ink-3` | Text ranks: primary, secondary, labels and hints |
| `--line`, `--line-soft` | Panel borders, row rules |
| `--wait` / `--wait-soft` | Waiting on someone: needs sign-off, needs setup |
| `--bad` / `--bad-soft` | Failed or blocked |
| `--ok` / `--ok-soft` | Ran clean, ready, connected |
| `--off` | Paused, not configured, rejected by the operator |

State colour never appears outside a state.

## State vocabulary

`components/StatePill.jsx` with `format.js` (`stateTone`, `stateLabel`). Every state is a word plus a shape: square for clean, triangle for waiting, octagon for failed or blocked, hollow square for off. API words are translated to plain ones ("executed" reads "Ran", "setup_required" reads "Needs setup"). A rejection by the operator is "off", never a failure.

## Typography

Inter Variable for all text (`cv11`, `ss03`), JetBrains Mono Variable for reference numbers, times, money and code. Both self-hosted through `@fontsource` so the installed app works offline.

| Token | Size | Use |
| --- | --- | --- |
| `--t-xs` | 0.75rem | Table heads, hints, group labels |
| `--t-s` | 0.8125rem | Section headings (uppercase, tracked, blue), states, secondary controls |
| `--t-m` | 0.875rem | Body and controls |
| `--t-l` | 1rem | Item titles, composer |
| `--t-xl` | 1.5rem | Page titles |

Display figures are not type: they are `GridNumeral` at 4.5rem tall (3rem in compact rows).

## Layout

- **Shell**: 232px rail (brand, Daily / Workspace / System groups, status and theme), sticky 56px top bar (command search, Approvals with count, New chat), then the page.
- **Pages**: `.page-head` (title, one sentence, optional actions) over sections. The page title is the only `h1`; section headings are `h2`, headings inside a panel `h3`. Each section is a `.section-head` and then a table, a list of panels, or an empty state.
- **Briefing** (`pages/BriefingPage.jsx`): four figures, then the sign-off queue and activity log beside spend cap, systems and next automations. The log marks where the operator was last here.
- **Chat**: conversations panel (288px) beside the thread; composer pinned to the bottom.
- **Narrow screens**: below 860px the rail and the conversations panel become drawers; below 1100px the Briefing stacks and figures go two by two.

## Components

- **Buttons** `.btn`: blue outline by default, `.primary` filled, `.small`, `.attention` (amber, used when approvals wait). `.link-button` for in-line navigation.
- **Tables** `table.log` in `.table-scroll`: sunk head, hairline rows, mono `num` and `ref` cells, `row-actions` on the right.
- **Approval** `.approval`: reference, waiting state with how long it has been held, the proposed action, arguments as a definition list, then Approve and run / Reject.
- **Key-value rows** `.kv`: label with optional small detail on the left, value or state on the right.
- **Empty state** `.empty-state`: dashed panel that says what will appear here and how to make it happen.
- **Forms**: `.form-row` with labelled `.field`s; `.segmented` for small filters. Every input, select and textarea sits in a `.field` with a visible label; a placeholder is only ever an example, never the label.
- **Targets**: in-line links and actions are at least 24px tall. On touch screens (`pointer: coarse`) every control is at least 44px and field text is 16px, so iOS does not zoom the page on focus.
- **Overlays**: approvals drawer, command palette, confirm dialog and toasts use `--shadow-pop` and a blue border.

## Shape, depth, motion

- No corner radius anywhere. Depth comes from borders; only overlays cast a shadow.
- Motion: `--ease` (exponential ease-out). Numeral cells assemble, overlays pop or slide in, drawers slide. Everything is disabled under `prefers-reduced-motion`.

## Icons

`frontend/src/components/Icon.jsx`: one 24px grid, 1.6 stroke, round caps. No emoji or Unicode glyphs as icons.

## Rules

- No kicker or eyebrow labels above headings.
- No gradients, glows or glass. No retro or physical-object metaphors.
- Every record the operator may need to cite carries a reference (`AP-…` approvals, `#…` tool runs, `R-…` automation runs).
- Dates and times go through `format.js`; never print a raw ISO string.
- New components use tokens only; no raw hex in components.
- Show honest states: if something is not configured, say so and link to where it is set up.
