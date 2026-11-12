# NEXUS design system: Card Catalog

NEXUS is filed like a library card catalog. The navigation shell is the oak-ink drawer; the work happens on buff card stock; filed records carry the catalog red head rule. Source of truth for every value below: `frontend/src/App.css` (`:root` tokens).

## World

- **Drawer** (sidebar): dark oak ink. Conversations sit in it like cards in a tray; the open one is the card pulled out (`--stock`).
- **Card stock** (work area): tray `--tray`, card `--card`, sunk `--card-sunk`.
- **Head rule**: 2px `--rule` across the top of the composer, popovers, dialogs, and filed records (memory, project, approval, automation, agent cards). Suggestion cards draw it under their call number.
- **Guide tabs** (signature): date groups render as tabs on guide cards, stepping right per age group (`--tab-offset`) and pinned while their span scrolls. Pinned uses a red tab.
- **Call numbers**: metadata lines (model, provider, counts, states, timestamps) are set in Courier Prime. Never use it for prose or headings.

## Colour

Restrained: tinted neutrals plus two catalog colours. Colour does jobs, never decoration.

| Token | Job |
| --- | --- |
| `--rule` | Head rule, pinned tab, active nav marker, send-stop, stream cursor, quota ticks used |
| `--blue` | Links, focus ring, selection, selected model |
| `--ok` / `--warn` / `--danger` | Ready, held for approval, blocked or destructive |

Light by day and dark at night follow `prefers-color-scheme`; the sidebar footer toggle overrides it with `data-theme` on `<html>` (stored as `nexus_theme`).

## State vocabulary

State reads without colour first:

- **Solid border**: done or ready.
- **Dotted border**: held for approval (approval cards, `tool-approval_required`, runner secret).
- **Dashed border**: needs setup or attention (operations cards, approvals toolbar button with pending items, attention notices).
- **Line-through**: blocked or deleted.

## Type

Schibsted Grotesk Variable (UI) and Courier Prime 400/700 (call numbers), self-hosted through `@fontsource` so the PWA works offline.

| Token | Size | Use |
| --- | --- | --- |
| `--t-s` | 0.78rem | Meta, call numbers, hints |
| `--t-m` | 0.906rem | Body and controls |
| `--t-l` | 1.0625rem | Model picker, card titles |
| `--t-xl` | 1.625rem | Page titles |
| `--t-xxl` | 2.25rem | Welcome heading |

Rank comes from weight and case: 600–800 for titles, uppercase only on call-number labels.

## Shape, depth, motion

- Radii: `--radius-s` 5px (tabs, small controls), `--radius-m` 7px (cards, inputs, buttons), `--radius-l` 12px (composer, popovers, dialogs).
- Elevation: `--shadow-card` (resting), `--shadow-lift` (composer, hover), `--shadow-pop` (popovers, dialogs, toasts). One per element; no border-plus-glow.
- Motion: `--ease-out` (expo). Cards file in with an 8px rise from visible; popovers and dialogs pop; the drawer slides. All collapse under `prefers-reduced-motion`.

## Icons

`frontend/src/components/Icon.jsx`: one 24px grid, 1.6 stroke, round caps. No emoji or Unicode glyphs as icons. The mark is `components/Logo.jsx` (index card, red rule, punch hole, N) and `public/nexus-icon.svg`.

## Rules

- No eyebrow or kicker labels above headings.
- No gradients on text, no glow, no glass.
- No coloured side borders thicker than 1px.
- New components take tokens only; no raw hex in components.
