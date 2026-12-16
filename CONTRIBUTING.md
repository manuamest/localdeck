# Contributing to Localdeck

Thanks for your interest in contributing!

## Getting started

```bash
git clone https://github.com/manuamest/localdeck.git
cd localdeck
```

Load `extension/` as an unpacked extension (see the README), and optionally run `./native-host/install.sh`. There is no build step: edit files, then click reload on the extensions page.

## Running tests

```bash
npm test               # Node 20+
npm run test:host      # Python 3.9+ with pytest
```

All tests must pass before opening a PR.

## Making changes

1. Branch from `dev` following gitflow: `feature/your-idea`, `fix/the-bug`.
2. Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat(popup): ...`, `fix(host): ...`).
3. Keep diffs focused, then open a pull request into `dev`.

## Guidelines

- **Extension:** plain ES modules, no dependencies, no build step. Keep logic in `extension/lib/` and cover it with tests.
- **Native helper:** Python standard library only, read-only, one file.
- **Privacy boundary:** never probe anything but localhost.

## Reporting bugs

Open a GitHub issue with steps to reproduce, your browser and version, OS, and whether the native helper is installed.
