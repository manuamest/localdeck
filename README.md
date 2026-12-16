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

Localdeck is not on the stores yet, so load it unpacked:

- **Chrome, Edge, Brave, Arc:** open `chrome://extensions`, turn on *Developer mode*, click *Load unpacked* and pick the `extension/` folder.
- **Firefox 128+:** open `about:debugging#/runtime/this-firefox`, click *Load Temporary Add-on* and pick `extension/manifest.json`. If Firefox asks, allow access to `localhost`.

Open it from the toolbar or with <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd>. Inside the popup, <kbd>/</kbd> focuses the filter, <kbd>Enter</kbd> opens the first match and <kbd>R</kbd> rescans.

## Full port list

A browser extension cannot ask the operating system which ports are open. Out of the box, Localdeck **probes about 90 common development ports** over HTTP from the browser. That needs nothing else installed, but it only finds HTTP servers on those ports.

To see **every** listening port, including databases and other non-HTTP services, and the process that owns each one, install the optional native helper. It is one small Python file (standard library only) that the browser starts on demand through [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging). It only reads the port table: it never opens, kills or connects to anything.

```bash
# macOS / Linux (needs python3)
./native-host/install.sh            # --uninstall to remove

# Windows (PowerShell, needs Python 3)
.\native-host\install.ps1           # -Uninstall to remove
```

Reopen the popup: the footer switches to *Native helper · all ports* and the **All** tab lists every port. The helper reads `/proc` on Linux, `lsof` on macOS and `netstat` on Windows.

| | Browser probe (default) | Native helper |
|---|---|---|
| Install | Nothing | One script |
| Ports | ~90 common dev ports | Every listening TCP port |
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
npm run test:host        # native helper (pytest)
```

The extension is plain ES modules with no build step: edit `extension/`, then reload it from the extensions page.

<div align="center">

## Support

If you find Localdeck useful, consider supporting the project:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-support-000000?style=for-the-badge&logo=buy-me-a-coffee&logoColor=white)](https://www.buymeacoffee.com/manuamest)

</div>
