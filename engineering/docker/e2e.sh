#!/bin/sh
# Domain suite, then the container when Docker and this tree's compose file exist.
set -e
cd "$(dirname "$0")"
if [ ! -f package.json ]; then
  cd ../..
fi
echo "== domain =="
node --experimental-strip-types --test src/lib/meridian/physics.test.ts
if command -v docker >/dev/null 2>&1 && [ -f docker-compose.yml ]; then
  echo "== image =="
  docker compose up -d --build
  trap 'docker compose down' EXIT
  i=0
  while [ "$i" -lt 60 ]; do
    if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
      break
    fi
    i=$((i + 1))
    sleep 2
  done
  curl -sf http://127.0.0.1:8080/ | grep -q "Meridian"
  echo "container answered"
else
  echo "docker image step skipped (no docker, or compose file not beside package.json)"
fi
