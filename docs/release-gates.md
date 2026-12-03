# Release gates — Meridian Cascade Kit

Tier B gate. A named human merges; AI output is a draft, never evidence.

## Required before merging to `develop` / `main`

1. `npm run typecheck` — passes.
2. `npm run lint` — passes.
3. `npm test` — unit + domain suites pass.
4. `npm run build` — production build succeeds.
5. Browser render check on the dev server and on the built output; both desktop
   (~1280 wide) and mobile (~390×844) show content, no horizontal overflow, and a
   clean console.
6. Secret scan over the diff and tracked files (CI `gitleaks`).
7. SBOM generated (CycloneDX) and attached to the release.
8. Disclosure recorded (tools, delegation, human verification, data, tier).
9. For a version release: `versions.ts`, `/roadmap`, `FEATURE-MAP.md`, dossier,
   and `package.json` version updated; tag `vX.Y.Z`.

## Container gate

- `docker compose build` succeeds.
- The container answers on `0.0.0.0:8080` and serves the console.
- No secrets and no `.env` inside the image.

## Claim gate

- No "certified", "medically validated", "functionally safe", or "Part 11
  compliant" claim without documented evidence.
- The dossier keeps its "not allowed to support" block.

## Ownership

| Gate | Owner |
| --- | --- |
| Data handling | Project owner |
| Security | Security reviewer |
| Release | Named human |
