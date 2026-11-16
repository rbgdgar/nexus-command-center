# App shell overrides

Rules here override `../MASTER.md` for the NEXUS web app (every page in `frontend/src`). The master was generated for "AI operations dashboard business approvals" with density 8 and motion 3. These are the places where the app does something different, and why.

| Master says | The app does | Why |
| --- | --- | --- |
| Page pattern "Enterprise Gateway": hero, solutions by industry, client logos, Contact Sales | Not used | That is a marketing landing page. NEXUS is a signed-in tool with no landing page, and it has no client logos to show. |
| Fonts from Google Fonts via `@import url(...)` | Self-hosted with `@fontsource/fira-sans` and `@fontsource-variable/fira-code` | The installed app must work offline. |
| Motion: GSAP `ScrollTrigger` scroll reveal | The same 12px rise and fade over 350ms, as a CSS animation on a page's sections when the page opens | A dashboard is not scrolled like a landing page, and one keyframe does not justify a dependency. |
| Buttons: `padding: 12px 24px` | 36px tall with 16px side padding; 44px on touch screens | Density 8 of 10. The master's spacing table and its button block disagree; the spacing table wins. |
| Cards: `padding: 24px`, `--shadow-md`, lift 2px on hover, `cursor: pointer` | 16px padding, `--shadow-sm`, no lift, default cursor | Same density reason. Most cards are not links, and the master's own anti-pattern list forbids pointer cursors and hover motion on things that cannot be clicked. KPI cards that are buttons do change background on hover. |
| Inputs: `1px solid #E2E8F0`, `font-size: 16px` | Outline `#7C8BA1`; 14px text, 16px on touch screens | `#E2E8F0` on white is 1.2:1. A control outline needs 3:1. 16px is kept where it matters, which is iOS zooming on focus. |
| Border `#DBEAFE` for everything | `#DBEAFE` for card borders and row rules only | It is decorative at 1.2:1, so nothing that carries meaning uses it. |
| Primary button: amber on every primary | Amber on the one primary action of a form or screen | The master's own rule: one primary call to action per screen. |
| Colours: light values only | A second, dark set of semantic tokens | The app has a theme switch. Dark values are lighter, less saturated tones of the same roles, and were contrast-checked separately. |
| Tokens: semantic layer only (`tokens.css` has empty primitive and component blocks) | Three layers in `frontend/src/App.css` | Follows the design-system skill's token architecture. Semantic names and light values match `tokens.json`. |
| Extra semantic tokens | `--color-primary-soft`, `--color-primary-hover`, `--color-input`, `--color-ring-soft`, `--color-warning*`, `--color-success*`, `--color-destructive-text`, `--color-destructive-soft`, `--color-scrim` | The master has no state colours. NEXUS shows states on every page, each as a word plus a shape. |
| Stack guidance assumes shadcn/ui and Tailwind | Plain CSS | `PRODUCT.md` rules out a CSS framework. The token names follow the same convention, so a later move would be a rename, not a redesign. |

Kept from the master without change: the palette, Fira Sans and Fira Code, the dense spacing scale, the shadow scale, radii of 8px for controls, 12px for cards and 16px for dialogs, the 50% scrim with 4px blur, 150 to 300ms state transitions, visible focus, and reduced-motion support.
