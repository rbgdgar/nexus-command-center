# NEXUS design system: Dark command surface

A bold, dark, modern product UI in the vein of Linear, Vercel, and Raycast (direction pinned by the user on 2026-11-12). A near-black frame holds the sidebar; the work happens on an inset, rounded panel; one indigo-violet accent carries selection, focus, and the primary action. Source of truth: `frontend/src/App.css` (`:root` tokens).

## World

- **Frame**: `--drawer` near-black, holding the sidebar and surrounding the work panel with an 8px gutter.
- **Work panel**: `.main` is an inset panel (`--panel`, 1px `--line`, `--radius-l`), flush to the edges on phones.
- **Accent glow**: a soft radial `--glow` sits behind the welcome heading; the composer gets an accent focus ring.
- **Mark**: `components/Logo.jsx` and `public/nexus-icon.svg`: indigo-to-violet gradient tile with a geometric N.

## Colors

Dark is the default; the sidebar switch sets `data-theme="light"` (stored as `nexus_theme`).

| Token | Job |
| --- | --- |
| `--rule` (accent) | Active nav dot, pinned group label, suggestion labels, focus ring tint, quota ticks, stream cursor |
| `--primary` / `--on-primary` | Accent-filled actions: send, primary page actions, approve |
| `--stock` | New chat button (white on dark, ink on light) |
| `--blue` | Links, focus outline, selection |
| `--ok` / `--warn` / `--danger` (+ `-soft`) | Status pills and dots: ready, needs setup or awaiting approval, blocked |
| `--drawer*`, `--panel`, `--card`, `--card-sunk`, `--line*`, `--ink*` | Surfaces, hairlines, text ranks |

## Typography

Inter Variable for everything (`cv11`, `ss03`), JetBrains Mono Variable for code, both self-hosted via `@fontsource` so the PWA works offline.

| Token | Size | Use |
| --- | --- | --- |
| `--t-s` | 0.78rem | Meta, labels, hints |
| `--t-m` | 0.875rem | Body and controls |
| `--t-l` | 1rem | Model picker, card titles |
| `--t-xl` | 1.625rem | Page titles |
| `--t-xxl` | 2.75rem | Welcome heading |

Headings run 700–750 with tight tracking (-0.02 to -0.03em).

## Components

- **Sidebar**: brand row (mark, NEXUS, collapse), white New chat, search and sort, segmented Active/Archive/Deleted, quiet sticky date labels, conversation rows (open row raised; actions overlay on hover), tools menu, footer with status and theme switch, drag/keyboard resize handle.
- **Composer**: rounded card with lift shadow; accent focus ring; voice and accent send/stop buttons; hint row (guest: tally quota meter).
- **Suggestion card**: accent label, title, one-line prompt; lifts on hover.
- **Message**: assistant reply under a small label line; user message as a raised bubble.
- **Model picker**: text button with caret; popover with search and sticky group labels.
- **Status pill**: rounded, tinted `-soft` background with the state colour (operations cards, model matrix, runtime badge).
- **Tool chip**: pill; dotted border = awaiting approval, struck text = blocked, red = failed.
- **Cards and overlays**: `--card`, 1px `--line`, inset top highlight; dialogs, command palette, approvals drawer use `--shadow-pop`.

## Shape, depth, motion

- Radii: 6 / 8 / 14px; pills 999px.
- Depth: inset 1px top highlight plus soft dark shadows (`--shadow-card`, `--shadow-lift`, `--shadow-pop`).
- Motion: expo ease-out; cards rise 8px on entry, popovers pop, the mobile drawer slides; all collapse under `prefers-reduced-motion`.

## Icons

`frontend/src/components/Icon.jsx`: one 24px grid, 1.6 stroke, round caps. No emoji or Unicode glyphs as icons.

## Rules

- No eyebrow or kicker labels above headings.
- No retro or physical-object metaphors.
- State always has a non-colour cue (pill text, dotted, struck).
- New components take tokens only; no raw hex in components.
