#!/bin/sh
# Localdeck installer for macOS and Linux. No dependencies, no sudo.
#
#   curl -fsSL https://raw.githubusercontent.com/manuamest/localdeck/main/install.sh | sh
#
# Puts the extension and the port helper in one folder, registers the helper with every
# Chromium browser and Firefox it finds, and opens the page where you load the extension.
# Run it again to update. Remove everything with: sh install.sh --uninstall
set -eu

REPO="manuamest/localdeck"
REF="${LOCALDECK_REF:-main}"
NAME="dev.localdeck.host"
CHROME_ID="${LOCALDECK_EXTENSION_ID:-ebkaooaoabmahokcppblingbigfikjbf}"
FIREFOX_ID="localdeck@manuamest.dev"

say() { printf '%s\n' "$*"; }

case "$(uname -s)" in
  Darwin)
    SUPPORT="$HOME/Library/Application Support"
    DEST="$HOME/Localdeck"
    BROWSERS="$SUPPORT/Google/Chrome
$SUPPORT/Google/Chrome Beta
$SUPPORT/Google/Chrome Canary
$SUPPORT/Chromium
$SUPPORT/BraveSoftware/Brave-Browser
$SUPPORT/Microsoft Edge
$SUPPORT/Arc/User Data
$SUPPORT/Vivaldi"
    FIREFOX="$SUPPORT/Mozilla"
    ;;
  Linux)
    CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}"
    DEST="${XDG_DATA_HOME:-$HOME/.local/share}/localdeck"
    BROWSERS="$CONFIG/google-chrome
$CONFIG/google-chrome-beta
$CONFIG/chromium
$CONFIG/BraveSoftware/Brave-Browser
$CONFIG/microsoft-edge
$CONFIG/vivaldi"
    FIREFOX="$HOME/.mozilla"
    ;;
  *)
    say "Localdeck: this installer is for macOS and Linux. On Windows run native-host\\install.ps1." >&2
    exit 1
    ;;
esac

if [ "$(uname -s)" = Darwin ]; then FIREFOX_HOSTS="$FIREFOX/NativeMessagingHosts"; else FIREFOX_HOSTS="$FIREFOX/native-messaging-hosts"; fi

if [ "${1:-}" = "--uninstall" ]; then
  printf '%s\n' "$BROWSERS" | while IFS= read -r dir; do rm -f "$dir/NativeMessagingHosts/$NAME.json"; done
  rm -f "$FIREFOX_HOSTS/$NAME.json"
  rm -rf "$DEST"
  say "Localdeck removed. Also remove the extension from your browser's extensions page."
  exit 0
fi

# Use this checkout when run from a clone, otherwise download the source.
SOURCE=""
case "$0" in
  */install.sh | install.sh)
    here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
    [ -f "$here/extension/manifest.json" ] && SOURCE="$here"
    ;;
esac
if [ -z "$SOURCE" ]; then
  TMP=$(mktemp -d)
  trap 'rm -rf "$TMP"' EXIT
  say "Downloading Localdeck ($REF)…"
  curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$REF" | tar -xz -C "$TMP"
  SOURCE=$(find "$TMP" -mindepth 1 -maxdepth 1 -type d | head -n 1)
fi

mkdir -p "$DEST"
rm -rf "$DEST/extension"
cp -R "$SOURCE/extension" "$DEST/extension"
cp "$SOURCE/native-host/localdeck-host" "$DEST/localdeck-host"
chmod 755 "$DEST/localdeck-host"

registered=""
note() { registered="$registered${registered:+, }$1"; }

for dir in $(printf '%s\n' "$BROWSERS" | sed 's/ /%20/g'); do
  dir=$(printf '%s' "$dir" | sed 's/%20/ /g')
  [ -d "$dir" ] || continue
  mkdir -p "$dir/NativeMessagingHosts"
  cat > "$dir/NativeMessagingHosts/$NAME.json" <<JSON
{
  "name": "$NAME",
  "description": "Localdeck: list listening TCP ports",
  "path": "$DEST/localdeck-host",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$CHROME_ID/"]
}
JSON
  note "$(basename "$dir" | sed 's/User Data/Arc/')"
done

if [ -d "$FIREFOX" ]; then
  mkdir -p "$FIREFOX_HOSTS"
  cat > "$FIREFOX_HOSTS/$NAME.json" <<JSON
{
  "name": "$NAME",
  "description": "Localdeck: list listening TCP ports",
  "path": "$DEST/localdeck-host",
  "type": "stdio",
  "allowed_extensions": ["$FIREFOX_ID"]
}
JSON
  note "Firefox"
fi

say ""
say "✓ Localdeck installed in $DEST"
if [ -n "$registered" ]; then
  say "✓ Port helper enabled for: $registered"
else
  say "! No supported browser profile found yet. Open your browser once and run this again to enable the port helper."
fi
say ""
say "Last step, only the first time:"
say "  1. Open chrome://extensions (edge://extensions, brave://extensions…) and turn on Developer mode."
say "  2. Drag the \"extension\" folder onto that page, or click \"Load unpacked\" and choose:"
say "     $DEST/extension"
say ""
say "Updating later: run this command again, then click ↻ on Localdeck in that page."

if [ "$(uname -s)" = Darwin ] && [ -z "${LOCALDECK_NO_OPEN:-}" ]; then
  printf '%s' "$DEST/extension" | pbcopy 2>/dev/null && say "(The folder path is in your clipboard: press ⌘⇧G in the file picker and paste it.)"
  open "$DEST" 2>/dev/null || true
  for app in "Google Chrome" "Brave Browser" "Microsoft Edge" "Arc" "Chromium"; do
    if open -Ra "$app" 2>/dev/null; then
      open -a "$app" "chrome://extensions" 2>/dev/null || true
      break
    fi
  done
fi
