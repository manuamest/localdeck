# Localdeck Agent Instructions

Localdeck is an open source browser extension for developers. Its only job is to answer:

> What is running on my localhost ports?

## Product

- A popup that lists open local ports, what is behind each one, and opens it in one click.
- Works with zero setup by probing common development ports over HTTP.
- An optional native helper lists every listening TCP port with its process.

## Non-Goals

Localdeck is not a configurable dashboard, a bookmark or favorites manager, a Docker manager, a process supervisor, a monitoring tool or a port scanner for other machines. Reject features that need configuration or that do not help answer the question above.

## Principles

1. Zero setup first; the helper is an upgrade, never a requirement.
2. Show current local reality, not saved state.
3. Read-only: never kill processes, write to containers or send credentials.
4. Local only: host permissions stay limited to localhost and 127.0.0.1.
5. No build step and no runtime dependencies in the extension.

## Design

Minimal, monochrome and glassy: white and black only, translucent "liquid glass" surfaces with blur, a light sheen and soft shadows. Light and dark follow the system. No accent colors in the UI itself; each server's favicon is shown in full color so services are easy to tell apart.

## Testing

- `npm test` covers port parsing, HTTP probing against real local servers, classification and scan merging.
- `npm run test:host` covers the helper's parsers for Linux, macOS and Windows and an end-to-end Linux run.
