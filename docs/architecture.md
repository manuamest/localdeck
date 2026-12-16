# Architecture

Localdeck is a Manifest V3 browser extension with an optional native messaging helper. There is no server and no background script: everything runs when the popup opens.

```
extension/
  manifest.json      MV3, Chromium + Firefox (gecko id localdeck@manuamest.dev)
  popup.html/.css/.js UI and orchestration
  lib/scan.js        decides which ports to probe and merges results
  lib/native.js      talks to the helper (dev.localdeck.host), null when missing
  lib/ports.js       default port list, browser-blocked ports, concurrency helper
  lib/probe.js       HTTP probe: title, favicon, content type, timing
  lib/classify.js    framework/runtime hints from title, port and process name
native-host/
  localdeck_host.py  lists LISTEN sockets (Linux /proc, macOS lsof, Windows netstat)
  install.sh / .ps1  registers the helper for Chrome, Chromium, Brave, Edge, Firefox
```

## Scan

1. Ask the helper for listening ports (2 s timeout). If it answers, use that list (mode `native`); otherwise expand `DEFAULT_PORT_SPEC` (mode `probe`).
2. Probe each port reachable through localhost, 24 at a time, skipping ports browsers refuse to fetch (the Fetch spec's "bad ports").
3. A probe tries `http://localhost:<port>/`, then `https://` if that fails or the server says it wants HTTPS. HTML bodies are read up to 64 KB for the title and favicon; anything else is closed immediately.
4. In `probe` mode only ports that answered are listed. In `native` mode every listener is listed; those that did not answer HTTP are kind `tcp` and appear in the **All** tab.

The last result is cached in `storage.local`, so the popup renders instantly and refreshes in place.

## Extension ID

`manifest.json` carries a public `key`, so the unpacked extension always gets the ID `ebkaooaoabmahokcppblingbigfikjbf`. The helper's Chromium manifest allows only that origin. A store build gets a different ID; pass it with `LOCALDECK_EXTENSION_ID=... ./native-host/install.sh` (or `-ExtensionId` on Windows).
