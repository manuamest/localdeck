#!/bin/sh
# Builds store-ready zips in dist/:
#   localdeck-chrome-<version>.zip   Chrome Web Store (and Edge Add-ons): no "key" field.
#   localdeck-firefox-<version>.zip  addons.mozilla.org: event-page background + gecko id.
# extension/manifest.json stays the Chromium manifest you load unpacked.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
dist="$root/dist"
version=$(node -p 'require(process.argv[1]).version' "$root/extension/manifest.json")
rm -rf "$dist" && mkdir -p "$dist"

build() { # target
  dir="$dist/$1"
  cp -R "$root/extension" "$dir"
  node - "$dir/manifest.json" "$1" <<'JS'
const fs = require("fs");
const [file, target] = process.argv.slice(2);
const m = JSON.parse(fs.readFileSync(file, "utf8"));
delete m.key; // stores assign their own ID and reject this field
if (target === "firefox") {
  m.background = { scripts: ["background.js"], type: "module" };
  m.browser_specific_settings = { gecko: { id: "localdeck@manuamest.dev", strict_min_version: "128.0" } };
}
fs.writeFileSync(file, JSON.stringify(m, null, 2) + "\n");
JS
  (cd "$dir" && find . -name .DS_Store -delete && zip -qr -X "$dist/localdeck-$1-$version.zip" .)
  echo "dist/localdeck-$1-$version.zip"
}

build chrome
build firefox
