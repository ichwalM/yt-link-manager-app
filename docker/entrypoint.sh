#!/usr/bin/env bash
set -euo pipefail

echo "[entrypoint] Menjalankan migrasi database (best-effort)..."
node_modules/.bin/prisma migrate deploy || true

echo "[entrypoint] Menjalankan server Next.js..."
exec node_modules/.bin/next start -p "${PORT:-3000}" -H "0.0.0.0"

