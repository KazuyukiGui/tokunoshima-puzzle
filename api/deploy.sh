#!/usr/bin/env bash
# API を Cloudflare に配備する。使い方: 環境変数 CLOUDFLARE_API_TOKEN を入れてから api/deploy.sh
# DB の id はリポジトリに書かず、名前から引いて、一時フォルダの写しにだけ入れる
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db="tokunoshima-minna"
: "${CLOUDFLARE_API_TOKEN:?配備の鍵が環境変数にありません}"
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true CI=1
wrangler() { npx --yes wrangler@4.177.0 "$@"; }

node "$here/build-places.mjs" --check
work="$(mktemp -d)"
trap 'rm -f "$work/wrangler.jsonc"' EXIT # DB の id が入る写しは残さない
cp -r "$here/." "$work/"
cd "$work"

id="$(wrangler d1 list --json | node -e '
  let text = "";
  process.stdin.on("data", (d) => { text += d; }).on("end", () => {
    const hit = JSON.parse(text).filter((d) => d.name === process.argv[1]);
    if (hit.length === 1) return console.log(hit[0].uuid);
    console.error(`${process.argv[1]} という DB が ${hit.length} 個あります。1個でなければ配備しません`);
    process.exit(1);
  });' "$db")"
node -e '
  const fs = require("fs");
  const text = fs.readFileSync("wrangler.jsonc", "utf8");
  if (text.split("set-by-deploy").length !== 2) throw new Error("wrangler.jsonc の形が変わっています");
  fs.writeFileSync("wrangler.jsonc", text.replace("set-by-deploy", process.argv[1]));' "$id"

wrangler d1 execute "$db" --remote --file schema.sql -y >/dev/null # IF NOT EXISTS なので、何度動かしてもよい
wrangler deploy 2>&1 | grep -E "https://.*workers\.dev|ERROR|rror:"
