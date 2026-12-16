#!/bin/sh
# Rebuilds docs/images/demo-{light,dark}.gif from scene.html. Needs Playwright (Chromium) and ffmpeg.
set -eu
ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
SITE=$(mktemp -d)
sh "$ROOT/scripts/build-site.sh" "$SITE" >/dev/null
cp "$ROOT/scripts/readme-gif/scene.html" "$SITE/"
(cd "$SITE" && python3 -m http.server 8090 --bind 127.0.0.1 >/dev/null 2>&1) &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; rm -rf "$SITE"' EXIT
sleep 1
for theme in light dark; do
  node "$ROOT/scripts/readme-gif/record.cjs" "$theme" "$SITE/frames-$theme" "${LOCALDECK_GIF_LANG:-en}"
  ffmpeg -loglevel error -y -f concat -safe 0 -i "$SITE/frames-$theme/list.txt" \
    -vf "fps=24,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" \
    "$ROOT/docs/images/demo-$theme${LOCALDECK_GIF_SUFFIX:-}.gif"
done
ls -la "$ROOT"/docs/images/*.gif
