#!/usr/bin/env bash
# Build the Splunk app package (.tar.gz) without dev-only files.
# Usage: scripts/package.sh [output_dir]
set -euo pipefail

APP=BubbleChart-on-time_app_for_splunk
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/dist}"
VERSION="$(sed -n 's/^version = //p' "$ROOT/$APP/default/app.conf" | head -1)"

mkdir -p "$OUT"
tar -C "$ROOT" -czf "$OUT/$APP-$VERSION.tar.gz" \
    --exclude='node_modules' \
    --exclude='test' \
    --exclude='package-lock.json' \
    --exclude='.*' \
    "$APP"
echo "$OUT/$APP-$VERSION.tar.gz"
