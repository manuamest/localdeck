#!/bin/sh
# Builds the landing page into _site/: the site itself plus a demo of the real popup on sample data.
set -eu
ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
OUT="${1:-$ROOT/_site}"
rm -rf "$OUT"
mkdir -p "$OUT/app"
cp -R "$ROOT/site/." "$OUT/"
rm -f "$OUT/demo-shim.js"
cp -R "$ROOT/extension/." "$OUT/app/"
cp "$ROOT/site/demo-shim.js" "$OUT/app/demo-shim.js"
sed 's#<script type="module" src="popup.js"></script>#<script src="demo-shim.js"></script>\n    <script type="module" src="popup.js"></script>#' \
  "$ROOT/extension/popup.html" > "$OUT/app/demo.html"
cp "$ROOT/install.sh" "$OUT/install.sh"
echo "Site built in $OUT"
