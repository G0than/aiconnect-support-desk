# SupportDesk — Customer Support & Operations Hub

**▶ Live demo:** https://g0than.github.io/aiconnect-support-desk/

**Built by [Gautam Bhardwaj](https://github.com/G0than)** · SaaS Product Support · Salesforce CRM & SLA ticketing · Remote, India

A work sample for a customer-support / operations role: L1 ticket triage, SLA awareness, clear customer communication, and structured escalation to engineering — built with `@tensorpass/aiconnect-elements`, with no build step and no backend. All ticket data is fictional demo data.

**Related open-source work:** [Issue #810](https://github.com/tensorpass/aiconnect/issues/810) · [Pull request #811](https://github.com/tensorpass/aiconnect/pull/811)

---

# SupportDesk — Customer Support & Operations Hub

A lightweight, static customer-support and L1 operations workbench built with **`@tensorpass/aiconnect-elements`** (`<aiconnect-chat>`). It includes a Three.js 3D workbench shell, a triage queue, SLA tooling, reply macros and an escalation formatter — with no build step and no backend.

## Why I Built This

While exploring AI Connect for customer-facing support workflows, I wanted a practical helpdesk portal that guides visitors *before* they connect an AI account — while giving L1 support specialists fast tools for ticket triage, SLA checks, customer replies and clean L2 escalations.

## Features

- **3D Workbench:** a Three.js scene with depth, lighting and pointer parallax sits behind the workspace. Cards lift on hover. A **3D View** button turns it off, and the scene stays on as a still image for visitors who prefer reduced motion.
- **L1 Ticket Queue:** realistic sample tickets with priority badges, SLA clocks and ownership. Filter by All / P1 / P2 / Unassigned, then click a ticket to load it into the escalation formatter.
- **Ops Snapshot:** open tickets, P1 count, and breached/unassigned counts at a glance.
- **Guide & Topics:** plain-language **AI Wallet** vs. **Direct OpenRouter Sign-In** explainer plus one-click quick support prompts.
- **Replies & SLA:** editable reply macros with `[Customer Name]` / `[Ticket #]` placeholders, and an SLA priority calculator mapping plan + severity to first response, resolution target and escalation path.
- **Escalate (L1 → L2):** captures account ID, environment, severity, error and reproduction steps into one copy-ready escalation summary with an L1 checklist.
- **Embedded `<aiconnect-chat>`:** zero-build Web Component integration via jsDelivr, ready for GitHub Pages.
- **Light / Dark theme** and responsive layout.

## Running Locally

Serve the folder with any static server:

```bash
npx serve .
```

or:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. The 3D scene loads from jsDelivr after the first paint; if WebGL is unavailable, the page falls back to the normal 2D layout automatically.

## What This Demonstrates

This project is a work sample for a customer-support / operations role: it shows ticket triage, SLA awareness, clear customer communication, structured escalation to engineering, and comfort working with modern web tooling. All ticket data is fictional demo data — no customer information is used.

Built by **Gautam Bhardwaj** using `@tensorpass/aiconnect-elements`.
