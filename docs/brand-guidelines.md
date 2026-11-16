# NEXUS brand guidelines v1.0

> Last updated: 2026-11-16
> Status: Draft, written with the ui-ux-pro-max `brand` skill from `PRODUCT.md` and `design-system/nexus/MASTER.md`.

## Quick reference

| Element | Value |
| --- | --- |
| Name | NEXUS, always in capitals |
| What it is | An AI operations layer a business runs on |
| Primary colour | Navy `#1E40AF` |
| Accent colour | Amber `#D97706`, one use per screen |
| Heading and data font | Fira Code |
| Body font | Fira Sans |
| Voice | Plain, exact, calm, honest about state |

Values live in code in `frontend/src/App.css` (three token layers) and in `design-system/nexus/tokens.json`. Change them there first, then here.

## 1. Colour palette

### Primary

| Name | Hex | Used for |
| --- | --- | --- |
| Navy 800 | `#1E40AF` | Links, selection, secondary buttons, the logo tile, focus ring |
| Navy 900 | `#1E3A8A` | Text and headings on light surfaces |
| Blue 500 | `#3B82F6` | Secondary data colour |
| Blue 50 | `#EFF6FF` | Selected row or nav item |

### Accent

| Name | Hex | Used for |
| --- | --- | --- |
| Amber 600 | `#D97706` | The primary action on a screen, with black text; the sign-off line in the logo |

Amber means "this is the thing to do" or "this is waiting for you". If two things on one screen are amber, one of them is wrong.

### Neutrals

| Name | Hex | Used for |
| --- | --- | --- |
| Slate 50 | `#F8FAFC` | Page background |
| White | `#FFFFFF` | Cards and panels |
| Slate 100 | `#E9EEF6` | Table heads, inset areas |
| Slate 600 | `#475569` | Secondary text, labels, hints |
| Blue 100 | `#DBEAFE` | Card borders and row rules |
| Slate 500 | `#7C8BA1` | Outlines of inputs and other controls |

### States

A state is always a word plus a shape, never colour alone.

| State | Text | Soft background | Shape |
| --- | --- | --- | --- |
| Ran clean, ready, connected | `#15803D` | `#DCFCE7` | Square |
| Waiting on someone | `#B45309` | `#FEF3C7` | Triangle |
| Failed or blocked | `#B91C1C` | `#FEE2E2` | Octagon |
| Off, paused, rejected by the operator | `#475569` | none | Hollow square |

### Dark theme

Dark is a second set of the same roles, lighter and less saturated, not an inversion: page `#0B1220`, card `#111A2E`, text `#E2E8F0`, primary `#7FB0FF`, accent `#F59E0B`.

### Accessibility, measured

Contrast ratios computed from the token values on 2026-11-16.

| Pair | Light | Dark | Needs |
| --- | --- | --- | --- |
| Text on card | 10.36 | 14.07 | 4.5 |
| Secondary text on card | 7.58 | 7.98 | 4.5 |
| Secondary text on muted | 6.50 | 7.20 | 4.5 |
| Link on card | 8.72 | 7.89 | 4.5 |
| Primary button text on amber | 6.59 | 9.78 | 4.5 |
| Warning text on its soft background | 4.51 | 8.31 | 4.5 |
| Error text on its soft background | 5.30 | 8.64 | 4.5 |
| Success text on its soft background | 4.57 | 9.62 | 4.5 |
| Input outline on card | 3.46 | 4.10 | 3.0 |

Card borders are deliberately faint (1.22 light, 1.38 dark). They are decoration; cards are also separated by a shadow and by the page background, and no information depends on the border.

## 2. Typography

```css
--font-heading: "Fira Code Variable", "Fira Code", ui-monospace, monospace;
--font-body: "Fira Sans", system-ui, sans-serif;
--font-mono: var(--font-heading);
```

Both fonts are self-hosted through `@fontsource` so the installed app works offline. Do not load them from a CDN in the product.

| Element | Size | Font | Weight |
| --- | --- | --- | --- |
| Page title (`h1`) | 1.5rem | Fira Code | 600 |
| Section heading (`h2`) | 0.875rem | Fira Code | 600 |
| KPI value | 2rem | Fira Code | 600, tabular figures |
| Body and controls | 0.875rem | Fira Sans | 400 |
| Item title, composer | 1rem | Fira Sans | 600 |
| Labels, hints, table heads | 0.75rem to 0.8125rem | Fira Sans | 600 |
| References, times, money, code | 0.8125rem | Fira Code | 400, ligatures off |

Fira Code is for headings and for data. Fira Sans is for everything a person reads as a sentence. Ligatures are switched off in data so `->` and `!=` stay literal.

## 3. Logo

The mark is a cut-corner N on a navy tile, sitting on an amber line. The line is the sign-off line: nothing in NEXUS is final until a person approves it.

| Variant | File | Use |
| --- | --- | --- |
| Mark | `docs/brand/nexus-mark.svg` | Avatars, favicons, small spaces |
| Mark, one colour | `docs/brand/nexus-mark-mono.svg` | Print or single-colour contexts |
| Horizontal | `docs/brand/nexus-logo-horizontal.svg` | Headers and documents (needs Fira Code installed, or convert the text to outlines first) |
| App icon | `frontend/public/nexus-icon.svg` | PWA icon, full bleed so the system mask can crop it |
| In the app | `frontend/src/components/Logo.jsx` | Uses tokens, so it follows the theme |

- Clear space: the width of the N's stem on every side.
- Minimum size: 16px for the mark, 120px wide for the horizontal logo.
- Do not rotate, stretch, recolour, outline, add a shadow or gradient, or place the mark on a busy background.
- Do not remove the amber line or move it above the N.

## 4. Voice and tone

| We are | We are not |
| --- | --- |
| Plain: "Ran", "Needs sign-off", "Blocked" | Technical for its own sake: "executed", "approval_pending" |
| Exact: a reference, a time, an amount | Vague: "recently", "some items" |
| Calm: say what happened and what to do | Alarmed, or cheerful about errors |
| Honest about state: "Not configured. Set it up in Connections." | Pretending something works |

| Context | Tone | Example |
| --- | --- | --- |
| Briefing | Short, factual | "Nothing is waiting for your sign-off." |
| Approval | Specific about the action and who asked | "Send email to Dana Reyes. Asked by the Outreach automation, held 12 min." |
| Error | Cause, then the fix | "SMTP is not configured. Add the host and from address before approving a delivery." |
| Empty state | What will appear here and how to make it happen | "No machine is paired. Generate credentials above, then start the runner with them." |
| Public guest chat | Welcoming, with the limits stated | "Free AI chat. No sign-up needed." |

Rules that hold everywhere:

- A rejection by the operator is "Rejected by you". It is never shown as a failure.
- Every record a person may need to cite carries a reference (`AP-…`, `#…`, `R-…`).
- Dates and times go through `frontend/src/format.js`. Never print a raw ISO string.
- No testimonials, user counts, customers or benchmarks appear anywhere, because none exist yet.

## 5. Messaging

- **One line:** NEXUS is an AI operations layer for a business: models, agents and automations do the work, and a person approves every write.
- **Three things it always says:** approval-gated (every write waits for a person), local-first (your data and a paired local runner), and capped (a hard monthly spend limit).
- **What it never claims:** that it runs unattended, that it is safe because it is AI, or any number it cannot show.

## 6. Checks before something ships with the NEXUS name on it

- [ ] Name written NEXUS, in capitals
- [ ] Only palette colours, taken from tokens
- [ ] At most one amber element competing for attention
- [ ] States shown as a word plus a shape
- [ ] Fira Code for headings and data, Fira Sans for sentences
- [ ] Text contrast at least 4.5:1 in light and dark
- [ ] No invented numbers, customers or quotes
