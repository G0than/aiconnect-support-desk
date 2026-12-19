# SupportDesk — Customer Support & Onboarding Hub

A lightweight, static Customer Support & Onboarding portal built with **`@tensorpass/aiconnect-elements`** (`<aiconnect-chat>`).

## Why I Built This
While exploring AI Connect for customer-facing support workflows, I wanted to see how a helpdesk page can guide non-technical visitors *before* they connect an AI account—while giving L1 support agents a fast way to draft troubleshooting replies and clean L2 bug escalations.

## What's Inside
- **Plain-Language Connection Guide:** Explains the difference between **AI Wallet** and **Direct OpenRouter Sign-In** so visitors know how their credentials stay private.
- **Common Support Topic Prompts:** One-click sample prompts for onboarding/CSV issues, login/SSO troubleshooting, SLA updates, and configuration vs. bug replies.
- **L1 → L2 Escalation Ticket Formatter:** Formats Account ID, OS/browser environment, severity, error code, and reproduction steps into a clean escalation block.
- **Embedded `<aiconnect-chat>` Assistant:** Zero-build Web Component integration via jsDelivr, ready for GitHub Pages.

## Running Locally
Open `index.html` with any static server, for example:

```bash
npx serve .
```

or:

```bash
python3 -m http.server 8080
```
