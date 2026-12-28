# SupportDesk — L1 ticket queue

[![Tests](https://github.com/G0than/aiconnect-support-desk/actions/workflows/test.yml/badge.svg)](https://github.com/G0than/aiconnect-support-desk/actions/workflows/test.yml)

**[Live demo](https://g0than.github.io/aiconnect-support-desk/)** · Built by **[Gautam Bhardwaj](https://github.com/G0than)** · SaaS Product Support · Salesforce CRM & SLA ticketing · Remote, India

![SupportDesk ticket queue](docs/screenshot.png)

An L1 support workbench with the layout of a real agent tool — sidebar with saved views, a dense ticket table, and a detail column. It shows how I work a queue: triage tickets against **live SLA countdowns**, check response/resolution targets, send clear customer replies, and hand engineering a structured escalation — with an embedded AI assistant for guided troubleshooting. No build step, no backend, no dependencies. All ticket data is fictional demo data.

**Related open-source work:** [TensorPass AI Connect issue #810](https://github.com/tensorpass/aiconnect/issues/810) · [Pull request #811](https://github.com/tensorpass/aiconnect/pull/811) (rejecting negative `maxPages` in the bookshop example)

## Features

- **Keyboard shortcuts** — <kbd>j</kbd>/<kbd>k</kbd> move between tickets, <kbd>Enter</kbd> or <kbd>e</kbd> opens the selected ticket in the escalation formatter, <kbd>/</kbd> jumps to search, <kbd>?</kbd> shows the shortcuts panel, <kbd>Esc</kbd> closes it. Shortcuts never fire while typing in a field.
- **SLA toasts** — when a ticket crosses under 15 minutes left, or breaches, while the page is open, a small toast says so (bottom-right, dismissible). Nothing fires on page load for tickets that arrived already breached.
- **Guided tour** — a "Take the tour" button walks a first-time visitor through the stats, queue, search, timeline, handover, escalation, SLA tools and chat in seven steps (keyboard friendly, no library).
- **Shift handover generator** — one click builds a copy-ready handover note from the live queue: urgent tickets first, unassigned owners called out, frustrated customers flagged, suggested next actions included.
- **Ticket timeline** — select any ticket and see its story: created → first response → assigned → latest customer reply → SLA deadline, with the deadline state marked honestly.
- **Customer mood / CSAT pills** — every ticket shows Happy / Neutral / Frustrated with its CSAT score, and the queue can filter straight to frustrated customers.
- **Hindi / English toggle** — main UI labels (and the tour) switch between English and हिंदी; the choice persists.
- **Print / Save PDF** — the escalation summary prints cleanly on its own page, timeline included.
- **CI on every push** — GitHub Actions runs the test suite on push and pull requests; the badge above is the live result.

- **Live SLA clocks** — every ticket counts down in real time and shifts green → amber → red as breach approaches; breached tickets say so plainly.
- **Stats header** — open tickets, P1 count, breached count and average SLA remaining, computed from the queue and refreshed every second.
- **Ticket queue with search** — filter All / P1 / P2 / P3 / Unassigned, or press <kbd>/</kbd> anywhere and search by ID, title, plan or owner. Click a ticket and it loads into the escalation formatter, SLA calculator and reply macros in one hand-off.
- **SLA Priority Calculator** — plan × severity → first response, resolution target and escalation path.
- **Reply macros** — editable templates with `[Customer Name]` / `[Ticket #]` filled in live, one-click copy with failure feedback.
- **Escalation formatter (L1 → L2)** — account, environment, severity, error, reproduction steps and an honest L1 checklist (nothing pre-ticked) rendered as a copy-ready summary.
- **Embedded `<aiconnect-chat>`** — `@tensorpass/aiconnect-elements` Web Component via CDN, BYOK privacy-first; if the component can't load, the page shows a clear fallback instead of a blank box.
- **Guide & Topics** — plain-language AI Wallet vs. Direct OpenRouter explainer plus one-click support prompts.
- **Accessible by default** — tab keyboard navigation (arrows/Home/End), `aria-pressed`/`aria-selected` states, visible focus rings, `prefers-reduced-motion` support, light/dark theme that persists and respects your system preference, responsive down to phone width.

## Run locally

Any static server works — there is no build step:

```bash
python3 -m http.server 8080
# or: npx serve .
```

Then open <http://localhost:8080/>.

## Run tests

The pure logic (SLA matrix, ticket filtering/search, countdown formatting, stats, HTML escaping, escalation formatting, customer mood, ticket timelines, shift handover, keyboard-shortcut decisions, queue selection, SLA alert thresholds) lives in `logic.js` — 15 tests, all passing, and is covered by dependency-free Node tests, also run by GitHub Actions on every push — the same file the page loads, so tests exercise production code:

```bash
npm test        # node --test, no install needed
```

## Project structure

| File | What it does |
|---|---|
| `index.html` | Page markup, meta/OG tags |
| `styles.css` | Theme variables, layout, components, motion |
| `logic.js` | Pure support logic (browser + Node, unit-tested) |
| `app.js` | DOM wiring: tabs, queue, SLA clocks + toasts, macros, chat fallback, tour, timeline, handover, i18n, print, keyboard shortcuts |
| `tests/logic.test.js` | `node --test` suite for `logic.js` |
| `docs/screenshot.png` | README screenshot of the live ticket queue |
| `docs/preview.svg` | Fallback preview graphic |
| `.github/workflows/test.yml` | CI: `npm test` on push / PR (Node 22) |

## Tech stack

HTML · CSS custom properties · vanilla JavaScript · `@tensorpass/aiconnect-elements` · GitHub Pages · Node's built-in test runner. Zero npm dependencies.

## What this demonstrates for support roles

Ticket triage under SLA pressure, knowing when to escalate vs. resolve at L1, writing customer replies that are calm and specific, documenting reproduction steps engineering can act on, and enough web fluency to build and test the tooling myself. It mirrors my day-to-day in Salesforce Service Cloud: queues, priorities, SLA clocks and clean hand-offs.

## License

[MIT](LICENSE) © 2026 Gautam Bhardwaj
