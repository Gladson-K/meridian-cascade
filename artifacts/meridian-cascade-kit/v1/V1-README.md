# Cascade Console v1 — source snapshot

This tree is the application. Build it with Docker from this directory:

```bash
docker compose build
docker compose up
```

Domain suite, no image required:

```bash
node --experimental-strip-types --test src/lib/meridian/physics.test.ts
```

See ../DOCKER.md and ../TEST-REPORT.md.
