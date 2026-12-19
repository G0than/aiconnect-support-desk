# SupportDesk — Customer Support & Operations Hub

A lightweight, static Customer Support & Operations workbench built with **`@tensorpass/aiconnect-elements`** (`<aiconnect-chat>`).

## Why I Built This
While exploring AI Connect for customer-facing support workflows, I wanted to build a practical helpdesk portal that guides visitors *before* they connect an AI account—while giving L1 support specialists fast tools for SLA triage, customer replies, and clean L2 bug escalations.

## Features
- **Light / Dark Theme & Tabbed Workspace:** Clean SaaS helpdesk layout with zero build steps.
- **Plain-Language Connection Guide:** Explains **AI Wallet** vs. **Direct OpenRouter Sign-In** so visitors understand how their credentials stay private.
- **Quick Support Prompts:** One-click prompts for onboarding/CSV issues, SSO login troubleshooting, SLA updates, and configuration vs. bug replies.
- **SLA Priority Calculator:** Maps Customer Plan + Severity (P1–P3) to First Response Time, Target Resolution, and Escalation Path.
- **Canned Support Replies:** Editable templates with `[Customer Name]` and `[Ticket #]` placeholders.
- **L1 → L2 Escalation Formatter + Checklist:** Captures reproduction checks, Account ID, environment, and error details in one copy-ready summary.
- **Embedded `<aiconnect-chat>` Assistant:** Zero-build Web Component integration via jsDelivr, ready for GitHub Pages.

## Running Locally
Serve the folder with any static server:

```bash
npx serve .
```

or:

```bash
python3 -m http.server 8080
```
