# Security policy — Meridian Cascade Kit

## Scope

MCK-1 is a controlled-room pressure-cascade instrument and console. It is **not** a
particle counter, a viable counter, a batch-release system, a validated 21 CFR
Part 11 system, or an ISO 13849 machine-safety controller. The interlock relay
protects room integrity only.

## Do not commit

- `.env`, `.env.*`, private keys (`*.pem`, `*.key`), `id_*`, keystores, tokens,
  credentials, or site network details.
- Real plant data, personnel data, or customer records.
- Generated build output (`dist/`, `.vercel/`, `public/downloads/*.zip`).

The platform injects `DATABASE_URL` and auth credentials at deploy time. V1–V4
run with auth and the database **off** (`VITE_AUTH_ENABLED=false`, `database:
false`); accounts arrive with V10.

## Reporting

Report a suspected secret exposure or data-leak path to the project owner
immediately. Rotate exposed credentials (revoke, do not merely delete) and record
the incident in the change description.

## Gateway hardening (deployment)

- Plant Ethernet only; no inbound internet exposure.
- V15's contract is local and read-only; a listener cannot acknowledge or bypass.
- No cloud SIM and no third-party telemetry in V1–V4.

## Release requirements

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, a browser
render check on dev and the built output, and a secret scan must all pass. A
named human merges to `main`. No autonomous deployment.
