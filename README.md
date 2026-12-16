<div align="center">

<img src="./favicon.svg" alt="Localdeck" width="88" />

# Localdeck

**What is running on your localhost? One click, in your browser.**

![Chrome](https://img.shields.io/badge/Chrome-000000?style=for-the-badge&logo=googlechrome&logoColor=white)
![Firefox](https://img.shields.io/badge/Firefox-000000?style=for-the-badge&logo=firefoxbrowser&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-000000?style=for-the-badge&logo=microsoftedge&logoColor=white)
![Brave](https://img.shields.io/badge/Brave-000000?style=for-the-badge&logo=brave&logoColor=white)

<img src="docs/popup-light.png" alt="Localdeck popup, light" width="300" />
&nbsp;
<img src="docs/popup-dark.png" alt="Localdeck popup, dark, showing every port" width="300" />

</div>

Localdeck is a browser extension that lists the ports open on your machine and what is behind them: Vite, Next.js, FastAPI, Jupyter, Streamlit, Ollama, Docker containers, databases and anything else. Click a row to open it, hover to copy its URL.

## Install

**macOS and Linux**, one command, no sudo and nothing else to install:

```bash
curl -fsSL https://raw.githubusercontent.com/manuamest/localdeck/main/install.sh | sh
```

It puts Localdeck in `~/Localdeck` (macOS) or `~/.local/share/localdeck` (Linux), enables the port helper for every Chromium browser and Firefox it finds, and on macOS opens Chrome's extensions page and a Finder window with the folder.

Then, only the first time, load the extension: in `chrome://extensions` turn on **Developer mode** and drag the `extension` folder onto the page (or click **Load unpacked** and pick it; on macOS the path is already in your clipboard, press <kbd>⌘</kbd><kbd>⇧</kbd><kbd>G</kbd> and paste).

To update, run the same command and click ↻ on Localdeck. To remove it: `curl -fsSL https://raw.githubusercontent.com/manuamest/localdeck/main/install.sh | sh -s -- --uninstall`.

**Windows:** clone the repo, load `extension\` as above, and run `.\native-host\install.ps1` (needs Python 3) for the full port list.

**Firefox 128+:** the installer enables the helper, but Firefox only loads unsigned extensions temporarily: `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `extension/manifest.json`.

Open Localdeck from the toolbar or with <kbd>Alt</kbd>/<kbd>⌥</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd>. In the popup, <kbd>/</kbd> focuses the filter, <kbd>Enter</kbd> opens the first match and <kbd>R</kbd> rescans.

## Full port list

A browser extension cannot ask the operating system which ports are open. On its own, Localdeck **probes 86 common development ports** over HTTP from the browser, so it only finds HTTP servers on those ports.

The installer adds a tiny **port helper** that the browser starts on demand through [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging). With it Localdeck lists **every** listening port, databases and other non-HTTP services included, with the process that owns it. It is a plain shell script using tools the OS already has (`lsof` and `netstat` on macOS, `ss` or `/proc` on Linux) and it only reads the port table: it never opens, kills or connects to anything.

| | Without helper | With helper (default install) |
|---|---|---|
| Ports | 86 common dev ports | Every listening TCP port |
| Finds | HTTP(S) servers | HTTP servers and any other listener |
| Process name and PID | No | Yes, for your own processes |

## How it works

```
popup ──▶ native helper? ──yes──▶ every listening port + process
   │                 └──no───▶ curated list of dev ports
   └──▶ GET http://localhost:<port>/ (1.5 s timeout, 24 at a time)
          ├─ HTML  → title, favicon, framework hint      (Web)
          ├─ other → status and content type            (Web)
          └─ none  → listed only with the helper        (All)
```

No background process, no servers, no data leaves your machine. See [docs/architecture.md](docs/architecture.md) and [docs/security-model.md](docs/security-model.md).

## Development

```bash
npm test                 # extension logic (Node 20+, no dependencies)
npm run test:host        # port helpers (pytest)
```

The extension is plain ES modules with no build step: edit `extension/`, then reload it from the extensions page.

<div align="center">

## Support

If you find Localdeck useful, consider supporting the project:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-support-000000?style=for-the-badge&logo=buy-me-a-coffee&logoColor=white)](https://www.buymeacoffee.com/manuamest)

</div>
