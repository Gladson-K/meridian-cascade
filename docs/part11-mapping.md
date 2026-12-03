# Part 11 / Annex 11 mapping — stub (V10)

> Status: **not implemented in V1–V4.** This file is a placeholder so the
> mapping is written before any claim is made. V1–V4 keep records in
> `localStorage` and are explicitly **not** a validated Part 11 / Annex 11
> system.

When V10 lands it must fill this table line by line with **Met / Partial / Out of
scope** and the evidence reference. No line may say "compliant".

| Requirement | Design intent | Status | Evidence |
| --- | --- | --- | --- |
| Attributable records | Operator acknowledge, QA action | Out of scope (V1–V4) | no accounts before V10 |
| Contemporaneous / original | 1 Hz sampling, latched events | Partial (model) | `physics.test.ts` |
| Enduring / available | On-device persistence only | Out of scope | V9 journal |
| Accurate | Deterministic model, no averaging | Partial | split rule, V2 quarantine |
| Tamper evidence | Hash chain over samples/acks | Out of scope | V10 |
| Audit trail | Ledger of opens/closes/acks/bypass | Partial | `store.ts`, V4 |
| Role separation | Operator vs QA | Out of scope | V10 |
| Offline verification | Export a second console can verify | Out of scope | V10 |

A green gate is not a compliance certificate. The site validates its own system.
