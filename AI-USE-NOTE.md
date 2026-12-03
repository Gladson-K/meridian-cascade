# AI-use note — Meridian Cascade Kit

This project is built with AI-assisted development under the workspace policy
(`_governance/POLICY.md`). AI is a **development aid only**: no AI model,
chatbot, or generative feature ships in the product.

## Product disclosure

- No EU AI Act Article 50 duty applies to V1–V4: there is no chatbot,
  generative feature, or synthetic media in the shipped application.
- The cascade engine is deterministic physics, not an ML model. No model card is
  required. Re-assess if a future version adds AI advisory, extraction, or
  generative output.

## Per-change record

Every merged change states:

| Field | Value |
| --- | --- |
| Tools/models used | opencode build agent |
| What was delegated | implementation, tests, docs |
| Human verification | typecheck, lint, tests, build, browser smoke, Docker run |
| Data used | synthetic demonstration model only |
| Tier/gate | Tier B — no release gate; no personal or health data |

## Risk tier

Tier B (production software with integrity/quality claims). If the relay is ever
marketed or deployed as a physical-safety function, escalate to Tier A2 and add a
threat model, safety case, and qualified assessor review.

## Boundaries

- No health, biometric, or personal data in prompts, issues, or the repo.
- These statements are engineering screening, not legal advice or certification.
