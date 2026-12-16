#!/usr/bin/env sh
# Install (or remove with --uninstall) the Localdeck native helper for the current user.
# Registers it with Chrome, Chromium, Brave, Edge and Firefox on Linux and macOS.
set -eu

NAME="dev.localdeck.host"
CHROME_EXTENSION_ID="${LOCALDECK_EXTENSION_ID:-ebkaooaoabmahokcppblingbigfikjbf}"
FIREFOX_EXTENSION_ID="localdeck@manuamest.dev"
SOURCE_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

case "$(uname -s)" in
  Darwin)
    BASE="$HOME/Library/Application Support"
    INSTALL_DIR="$BASE/Localdeck"
    CHROMIUM_DIRS="$BASE/Google/Chrome
$BASE/Chromium
$BASE/BraveSoftware/Brave-Browser
$BASE/Microsoft Edge"
    FIREFOX_DIR="$BASE/Mozilla/NativeMessagingHosts"
    ;;
  Linux)
    CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}"
    INSTALL_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/localdeck"
    CHROMIUM_DIRS="$CONFIG/google-chrome
$CONFIG/chromium
$CONFIG/BraveSoftware/Brave-Browser
$CONFIG/microsoft-edge"
    FIREFOX_DIR="$HOME/.mozilla/native-messaging-hosts"
    ;;
  *)
    echo "Unsupported system. On Windows run native-host/install.ps1." >&2
    exit 1
    ;;
esac

HOST_PATH="$INSTALL_DIR/localdeck_host.py"

each_manifest_dir() {
  # One directory per line: "Microsoft Edge" contains a space.
  printf '%s\n' "$CHROMIUM_DIRS"
}

if [ "${1:-}" = "--uninstall" ]; then
  each_manifest_dir | while IFS= read -r dir; do rm -f "$dir/NativeMessagingHosts/$NAME.json"; done
  rm -f "$FIREFOX_DIR/$NAME.json"
  rm -rf "$INSTALL_DIR"
  echo "Localdeck helper removed."
  exit 0
fi

command -v python3 >/dev/null 2>&1 || { echo "python3 is required." >&2; exit 1; }

mkdir -p "$INSTALL_DIR"
cp "$SOURCE_DIR/localdeck_host.py" "$HOST_PATH"
chmod 755 "$HOST_PATH"

chromium_manifest() {
  cat <<JSON
{
  "name": "$NAME",
  "description": "Localdeck: list listening TCP ports",
  "path": "$HOST_PATH",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$CHROME_EXTENSION_ID/"]
}
JSON
}

firefox_manifest() {
  cat <<JSON
{
  "name": "$NAME",
  "description": "Localdeck: list listening TCP ports",
  "path": "$HOST_PATH",
  "type": "stdio",
  "allowed_extensions": ["$FIREFOX_EXTENSION_ID"]
}
JSON
}

each_manifest_dir | while IFS= read -r dir; do
  if [ -d "$dir" ]; then
    mkdir -p "$dir/NativeMessagingHosts"
    chromium_manifest > "$dir/NativeMessagingHosts/$NAME.json"
    echo "Registered for $(basename "$dir")"
  fi
done

if [ -d "$(dirname "$FIREFOX_DIR")" ]; then
  mkdir -p "$FIREFOX_DIR"
  firefox_manifest > "$FIREFOX_DIR/$NAME.json"
  echo "Registered for Firefox"
fi

echo "Localdeck helper installed at $HOST_PATH. Reopen the Localdeck popup."
