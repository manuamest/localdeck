# Architecture

Localdeck is a Manifest V3 browser extension with an optional native messaging helper. There is no server. Scans run when the popup opens; a small background worker only runs when the toolbar badge or new-service alerts are on.

```
extension/
  manifest.json      MV3 for Chromium (scripts/package.sh derives the Firefox one)
  popup.html/.css/.js UI and orchestration
  options.html/.css/.js settings page with a live popup preview
  background.js      toolbar badge and alerts on an alarm
  theme.css          shared tokens: black, white, liquid glass, light/dark
  lib/settings.js    settings defaults, validation and sync storage
  lib/view.js        filtering, sorting, grouping and row text
  lib/i18n.js        English and Spanish strings
  lib/scan.js        decides which ports to probe and merges results
  lib/native.js      talks to the helper (dev.localdeck.host), null when missing
  lib/ports.js       default port list, browser-blocked ports, concurrency helper
  lib/probe.js       HTTP probe: title, favicon, content type, timing
  lib/classify.js    framework/runtime hints from title, port and process name
install.sh           one-command installer for macOS and Linux (curl | sh)
native-host/
  localdeck-host     POSIX sh helper for macOS (lsof + netstat) and Linux (ss, lsof or /proc)
  localdeck_host.py  Python helper used on Windows (netstat + tasklist)
  install.ps1        Windows registration (HKCU registry)
```

## Scan

1. Ask the helper for listening ports (2 s timeout). If it answers, use that list (mode `native`); otherwise expand `DEFAULT_PORT_SPEC` (mode `probe`).
2. Probe each port reachable through localhost, 24 at a time, skipping ports browsers refuse to fetch (the Fetch spec's "bad ports").
3. A probe tries `http://localhost:<port>/`, then `https://` if that fails or the server says it wants HTTPS. HTML bodies are read up to 64 KB for the title and favicon; anything else is closed immediately.
4. In `probe` mode only ports that answered are listed. In `native` mode every listener is listed; those that did not answer HTTP are kind `tcp` and appear in the **All** tab.

The last result is cached in `storage.local`, so the popup renders instantly and refreshes in place.

## Extension ID

`manifest.json` carries a public `key`, so the unpacked extension always gets the ID `ebkaooaoabmahokcppblingbigfikjbf`. The helper's Chromium manifest allows only that origin. A store build gets a different ID; pass it with `LOCALDECK_EXTENSION_ID=... sh install.sh` (or `-ExtensionId` on Windows).

## Installer

`install.sh` copies `extension/` and `native-host/localdeck-host` into one folder (`~/Localdeck` on macOS, `~/.local/share/localdeck` on Linux), downloading the source from GitHub when it is not run from a clone (`LOCALDECK_REF` picks the branch or tag). It writes the native messaging manifest into each Chromium-family browser profile root and Firefox's host folder that exists, then tells the user how to load the extension. Browsers do not allow a script to install an unpacked extension, so that one step stays manual until Localdeck is published on the stores.

## Other setups

- **Windows:** clone the repository, load `extension\` from `chrome://extensions` (Developer mode → Load unpacked), and run `native-host\install.ps1` (needs Python 3) for the full port list.
- **Firefox 128+:** run the installer to enable the helper, run `sh scripts/package.sh`, then load `dist/firefox/manifest.json` from `about:debugging#/runtime/this-firefox`. Firefox keeps unsigned extensions only until it restarts.
- **Uninstall:** `curl -fsSL https://manuamest.github.io/localdeck/install.sh | sh -s -- --uninstall`, then remove the extension from the extensions page.
- **Without the helper:** Localdeck still works; it probes 86 common ports over HTTP. The helper adds every listening port (databases included) with process and PID, using `lsof`/`netstat` on macOS, `ss` or `/proc` on Linux and `netstat`/`tasklist` on Windows.

## Store packages

`sh scripts/package.sh` writes `dist/localdeck-chrome-<version>.zip` (Chrome Web Store, Edge Add-ons) and `dist/localdeck-firefox-<version>.zip` (addons.mozilla.org). Both drop the `key` field, because stores assign their own ID. The Firefox build swaps the service worker for an event page (`background.scripts`) and adds the gecko ID, since Chrome rejects `background.scripts` in MV3 and Firefox does not run extension service workers. Once the store ID exists, add it to `allowed_origins` in the helper manifest written by `install.sh` and `install.ps1`.
