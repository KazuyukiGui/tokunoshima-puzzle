#!/usr/bin/env bash
# API の試験。手元の D1 だけを使い、本番にはつながない。使い方: api/test.sh
# 一時フォルダの写しで動かすので、このフォルダに .wrangler や node_modules は残らない
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
export WRANGLER="wrangler@4.177.0" WRANGLER_SEND_METRICS=false CI=1
port="${PORT:-8792}"
node "$here/build-places.mjs" --check
work="$(mktemp -d)"
cp -r "$here/." "$work/"
cd "$work"
npx --yes "$WRANGLER" d1 execute DB --local --file schema.sql >/dev/null
setsid npx --yes "$WRANGLER" dev --local --ip 127.0.0.1 --port "$port" --var TOTALS_SECONDS:0 >dev.log 2>&1 &
server=$!
trap 'kill -- "-$server" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do curl -s -o /dev/null --max-time 1 "http://127.0.0.1:$port/" && break; sleep 0.5; done
API="http://127.0.0.1:$port" node --test --test-reporter=spec test.mjs
