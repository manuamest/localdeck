# Localdeck Agent Instructions

Localdeck is an open source browser extension for developers. Its only job is to answer:

> What is running on my localhost ports?

## Product

- A popup that lists open local ports, what is behind each one, and opens it in one click.
- Works with zero setup by probing common development ports over HTTP.
- An optional native helper lists every listening TCP port with its process.

## Non-Goals

Localdeck is not a dashboard builder, a bookmark manager, a Docker manager, a process supervisor, a monitoring tool or a port scanner for other machines. Reject features that do not help answer the question above.

## Principles

1. Zero setup first: the defaults must just work. Settings are optional refinements and the helper is an upgrade, never a requirement.
2. Show current local reality, not saved state.
3. Read-only: never kill processes, write to containers or send credentials.
4. Local only: host permissions stay limited to localhost and 127.0.0.1.
5. No build step and no runtime dependencies in the extension.

## Design

Minimal, monochrome and glassy: white and black only, translucent "liquid glass" surfaces with blur, a light sheen and soft shadows. Light and dark follow the system unless the user picks one in settings. No accent colors in the UI itself; each server's favicon is shown in full color so services are easy to tell apart.

## Testing

- `npm test` covers port parsing, HTTP probing against real local servers, classification and scan merging.
- `npm run test:host` covers the helper's parsers for Linux, macOS and Windows and an end-to-end Linux run.

## Settings

Every setting lives in `extension/lib/settings.js` (defaults, allowed values, validation) and has English and Spanish strings in `extension/lib/i18n.js`. Adding one means: default + choices there, strings in both languages, a row in `options.js`, and its effect in `view.js`, `popup.js` or `scan.js` with a test.

## Website

`site/` is the landing page, published to GitHub Pages from `main` by `.github/workflows/pages.yml`. `scripts/build-site.sh` copies the extension into it and runs the real popup on sample data through `site/demo-shim.js`.
