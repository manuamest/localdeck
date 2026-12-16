# Security Model

Localdeck looks at a developer's own machine. It stays read-only and local.

## Extension

- Host permissions are limited to `localhost` and `127.0.0.1` (HTTP and HTTPS). The extension cannot read any other site.
- Probes send a plain `GET /` with `credentials: 'omit'`: no cookies or auth headers are sent, and none are read or stored.
- Only the page title, favicon URL, status, content type and timing are kept. Bodies are capped at 64 KB and discarded after parsing.
- No remote code, a background worker only for the optional badge and alerts, a strict extension CSP (`script-src 'self'; object-src 'none'`), no analytics.
- The last scan is cached in `storage.local` on the machine only. Settings are kept in `storage.sync`, which the browser syncs with the user's own profile.
- Notifications are an optional permission, requested only when alerts are turned on.

## Native helper

- Optional. Without it Localdeck only probes common ports from the browser.
- Started by the browser on demand and only for the Localdeck extension (`allowed_origins` / `allowed_extensions`).
- Answers two requests, `list` and `ping`. Anything else is rejected.
- Reads the OS port table and process names (`lsof`/`netstat` on macOS, `ss`/`lsof`/`/proc` on Linux, `netstat`/`tasklist` on Windows). It never connects to ports, signals processes or writes anything.
- Sees process names only for processes the current user may inspect.
- Installed per user, no administrator rights needed. The macOS/Linux helper is a readable shell script with no dependencies.
