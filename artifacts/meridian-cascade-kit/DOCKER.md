# Container — Cascade Console v1

The image runs the same production build the console ships as. It does not run a second, simplified UI.

## Image

`v1/Dockerfile` in this pack:

- Node 22
- `npm ci`
- `npm run build` (database migration skips itself when `DATABASE_URL` is unset)
- `vite preview` on `0.0.0.0:8080`, via `scripts/with-app-env.mjs`, so the build flag wrapper is the same one the app already uses

`v1/docker-compose.yml` builds that file with the application tree as context.

```bash
cd v1
docker compose build
docker compose up
```

Then open the console on port 8080 of the machine running Docker.

## End to end

Two layers, both required:

1. **Domain.** `src/lib/meridian/physics.test.ts` arms each challenge and asserts the rule: quiet hold, both doors, supply starve, loaded HEPA, witness drift, witness silence, wet gowning, door dwell and recovery, dossier text, determinism.
2. **Console.** The built server answers Deck, Lab, Ledger, Kit, and Versions, and the lab can run `runAcceptance()` which calls the same challenges.

`v1/e2e.sh` runs the domain suite and, if `docker` is on the path, builds the image and requests `/` from the container. If Docker is not installed in the environment that produced this pack, the script still runs the domain suite and records that the container was not started. The HTTP check is then done against the production preview of the same build. See [TEST-REPORT.md](TEST-REPORT.md) for which of those actually happened when this zip was made.

## Not in the image

- No sensor hardware. The model is the plant until a gateway is attached.
- No site network, NTP, or broker. Those arrive with V9 and V15.
- No secrets and no `.env`. Auth stays off in V1.
