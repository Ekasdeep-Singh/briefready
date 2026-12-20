# BriefReady — Round 2

BriefReady is a zero-login, browser-only workspace for turning client messages into project briefs. Paste a message or load a preset. **Source & Radar** flags fuzzy terms and possible contradictions on the left; the **Editable Brief** on the right shows confirmed requirements, open decisions, source evidence, deliverables, and follow-up questions. Review the readiness breakdown and verification receipt before copying the brief or exporting the checklist.

## Verification and privacy

- Rules run locally. A quote is **Code-Verified** only if its original source span exists and the wording matches after normalizing case and whitespace. This verifies the wording, not the truth of the claim. Unsupported edits and disputed requirements stay **To be confirmed**.
- Pasted text is untrusted. Lines flagged by the instruction-detection rules are quarantined and excluded from scoring and evidence. Try the **Injection Trap** preset to see this in action. Detection is heuristic; the app never executes pasted text.
- Messages and edits stay in memory until reload. There are no accounts, API keys, databases, or cloud sync. Avoid pasting passwords, keys, or sensitive personal information. See [SECURITY.md](SECURITY.md) for static-hosting guidance.

## Run locally

Use Node.js 22 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
