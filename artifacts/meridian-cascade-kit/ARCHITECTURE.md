# Architecture — Cascade Console v1

## 1. Shape

```
MCK-N / MCK-W / MCK-F / MCK-D
        │  1 Hz readings, heartbeat
        ▼
      MCK-G gateway          V9 journal, V15 contract
        │
        ▼
 Cascade Console
   physics + rules  →  deck, lab, ledger, dossier
   relay bit R1     →  MCK-R coil (feedback is V4)
```

In this build the gateway is replaced by a deterministic model (`src/lib/meridian/physics.ts`) so the rules can be exhausted without hardware. The deck shows **reported** pressure (bias, noise, filter), because that is what a drifted probe would send. True pressure stays inside the integrator.

## 2. Modules

| Module | Responsibility |
|---|---|
| `limits.ts` | Every threshold and hold. Change a number here, not in a component |
| `types.ts` | Zone, door, alarm, ledger, checklist |
| `physics.ts` | Initial plant, one-second step, dew point, HEPA derate, dossier helpers |
| `scenarios.ts` | The eight ways the room fails, plus manual doors |
| `acceptance.ts` | The challenge list the lab button runs |
| `dossier.ts` | Markdown extract, including the prohibitions |
| `kit.ts` | BOM and commissioning checks |
| `versions.ts` | V1–V15 and the feature-map tags |
| `store.ts` | Live step, ledger latch, checklist, on-device persistence |

The interface is a TanStack console: Deck, Lab, Ledger, Kit, Versions. Nothing in the rules imports from the routes. The acceptance suite imports the rules the way the lab does.

## 3. Plant model

Four volumes. Each second:

1. Net volume flow = supply − extract − leak to outside − door exchange.
2. High-care supply is multiplied by the filter derate. Derate is 1.0 at or below 160 Pa on F1 and about 0.22 at 520 Pa.
3. Pressure moves by `(net flow / volume) × atmospheric pressure`, capped at 8 Pa per second so an open door does not explode the integrator.
4. Reported pressure tracks measured pressure plus bias plus a small deterministic noise.
5. Humidity and temperature relax toward the room setpoint, and mix across **open** doors. The corridor also feels outside weather. Closed doors do not carry monsoon air upstream. That is a feature.

Design balance (supply − extract) was solved so the closed-door steady state sits near 12 / 22 / 33 / 45 Pa. The acceptance test holds that for three simulated minutes.

Door close is detected with a latched `wasOpen` flag, because the UI changes the door **between** steps. Recovery freezes the last closed-door baseline and times the return.

## 4. Ledger

On each step the store compares the set of active rule ids with the previous set.

- New id → ledger row, unacknowledged, open.
- Id gone → `closedAtS` set.
- Acknowledge does not delete the row and does not touch the physics.

Rows persist on the device. They are not an account and not a Part 11 record. V10 is where identity and a hash chain start. Until then the dossier says so.

## 5. Relay bit

`INHIBIT` when `dual-door` or `reversal` is active (their holds already elapsed inside the rule). Otherwise `PERMIT`. The bit is on the deck, in the footer, and in the dossier. The hardware coil is energised to permit and drops to inhibit. The console does not pretend it saw the contact. That comparison is V4 (`command` vs `feedback` is its own critical).

## 6. What is deliberately absent in V1

- Accounts, and any server function that would imply a user.
- A database shared across visitors. The ledger is local.
- Particle, viable, or velocity channels.
- Write-back to the AHU. The kit observes and inhibits the airlock. It does not retune a damper.
- Averaging of the two high-care probes, anywhere.

## 7. Build and run

The console is the application served for the plant demonstration. The container definition is in [DOCKER.md](DOCKER.md). Domain tests are `node --experimental-strip-types --test src/lib/meridian/physics.test.ts`. The lab button calls `runAcceptance()`, which repeats those challenges in the browser.

## 8. Evolution without replacing the node

Rule ids (`dual-door`, `reversal`, `sensor-split`, `witness-silent`, `filter-load`, …) are stable on purpose. V15’s contract test fails if one disappears. New versions add modules beside `physics.ts`; they do not fork a second alarm language.

| Version | Adds beside V1 |
|---|---|
| V2 | Calibration fit and quarantine |
| V3 | Recovery percentiles and an accepted limit |
| V4 | Relay feedback, bypass key |
| V5 | Badges |
| V6 | Filter slope and a work order |
| V7 | N-room balance |
| V8 | Exposure minutes |
| V9 | Journal, gaps, clock step |
| V10 | Hash chain, accounts, Part 11 mapping |
| V11 | Exception-only shift review |
| V12 | Minutes to a thin step |
| V13 | Profile packs |
| V14 | Fleet and certificate dates |
| V15 | Read-only contract for a BMS |
