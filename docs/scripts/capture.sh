#!/usr/bin/env bash
# Regenerate documentation screenshots in docs/public/screens/ from the real app (macOS).
# Usage: bash docs/scripts/capture.sh [--only id[,id...]] [--list]
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
unset ELECTRON_RUN_AS_NODE VITE_DEV_SERVER_URL

if [ "${1:-}" = "--list" ]; then exec node "$HERE/capture.mjs" --list; fi
ARGS=("$@")

if [ ! -d "$HERE/node_modules/playwright" ] || [ ! -d "$HERE/node_modules/sharp" ]; then
  echo "Installing docs/scripts dependencies..."
  (cd "$HERE" && npm install --no-audit --no-fund)
fi
[ -x "$ROOT/node_modules/.bin/electron" ] || { echo "App dependencies missing: run 'npm install' in $ROOT" >&2; exit 2; }

# Refuse to run next to another instance of this app (single-instance lock; also avoids focus fights).
if ps -axo comm= | grep -iE '/LMDmapper\.app/|/lmdmapper/node_modules/electron/' >/dev/null; then
  echo "Another LMDmapper/Electron instance of this project is running. Quit it and retry." >&2
  exit 3
fi

# Neutral fake home: every path in the app and in demo.lmd reads /tmp-ish/.../example/..., never the real user.
TMP="$(mktemp -d /tmp/lmd-capture.XXXXXX)"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT
export LMD_HOME="$TMP/example"
export LMD_DEMO="$LMD_HOME/LMD/demo"
export LMD_WORK="$TMP/work"
mkdir -p "$LMD_DEMO" "$LMD_WORK"
node "$HERE/make-demo-data.js" --out "$LMD_DEMO" >/dev/null

echo "Building the app..."
(cd "$ROOT" && npm run build:renderer --silent && npm run build:main --silent)

cd "$HERE"
node capture.mjs ${ARGS[@]+"${ARGS[@]}"}
