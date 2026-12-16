# Contributing to Localdeck

Thanks for your interest in contributing!

## Getting started

```bash
git clone https://github.com/manuamest/localdeck.git
cd localdeck
```

Run `./install.sh` from the clone (it uses your checkout instead of downloading) and load the folder it prints as an unpacked extension. There is no build step: edit files, then click reload on the extensions page.

## Running tests

```bash
npm test               # Node 20+
npm run test:host      # Python 3.9+ with pytest (tests both helpers)
```

All tests must pass before opening a PR.

## Making changes

1. Branch from `dev` following gitflow: `feature/your-idea`, `fix/the-bug`.
2. Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat(popup): ...`, `fix(host): ...`).
3. Keep diffs focused, then open a pull request into `dev`.

## Guidelines

- **Extension:** plain ES modules, no dependencies, no build step. Keep logic in `extension/lib/` and cover it with tests.
- **Port helpers:** read-only, no dependencies. `localdeck-host` must stay POSIX sh with BSD- and GNU-compatible tools (macOS and Linux); `localdeck_host.py` (Windows) uses only the standard library.
- **Privacy boundary:** never probe anything but localhost.

## Reporting bugs

Open a GitHub issue with steps to reproduce, your browser and version, OS, and whether the native helper is installed.
