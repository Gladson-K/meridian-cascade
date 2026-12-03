# Threat model — MCK-1 (V1–V4)

Scope: the demonstration console, the deterministic plant model, and the
on-device ledger/checklist. Hardware gateway, journal, accounts, and the BMS
contract are future versions (V9/V10/V15) and are listed here as forward risks.

## Assets

- The integrity of the shift record (ledger, acknowledgements, calibration
  certificates, recovery history, bypass events).
- The interlock command/feedback bit and the fail-safe behaviour.
- The room's pressure cascade readings and the dossier export.

## Trust boundaries

1. Browser ⇄ local device storage (`localStorage`). No server function, no
   account, no shared database in V1–V4.
2. Console ⇄ plant model (deterministic, synthetic). A live node is not attached
   in this build.
3. Future: console ⇄ gateway ⇄ nodes (V9/V15) — not yet implemented.

## Threats and controls

| Threat | Control |
| --- | --- |
| A silent or drifted probe is averaged into a plausible lie | Split rule is critical; no average anywhere; V2 quarantines out-of-tolerance probes instead of displaying them. |
| Acknowledge is mistaken for clearing the alarm | Ack never deletes the row and never touches physics. |
| Relay is assumed to have moved because the software said so | V4 adds a force-guided feedback bit; command ≠ feedback is its own critical; heartbeat > 5 s fails safe to INHIBIT. |
| Bypass is a hidden jumper | V4 requires a reason and an expiry; a reasonless bypass is refused and ledgered. |
| Local record is mistaken for a Part 11 record | Dossier states what it may not support; V10 is the first chain/accounts version and still requires site validation. |
| Secret or key material committed | `.gitignore` deny-list plus CI secret scan; no `.env` in the repo. |
| Claim creep (certified / medically validated / machine-safe) | Claim-boundary text in docs and dossier; AI-use note records Tier B. |

## Out of scope (until later versions)

Network availability and gap handling (V9), hash-chain tamper evidence and roles
(V10), shift release (V11), fleet identity (V14), and BMS read-only contract
(V15). These must get their own threat review before release.
