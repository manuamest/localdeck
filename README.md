<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png">
  <img src="docs/images/hero-light.png" alt="Localdeck. Every port on your machine. One click away. The Localdeck popup lists local services with their port, favicon, name and process.">
</picture>

<h3 align="center"><a href="https://manuamest.github.io/localdeck/">Try it in your browser at manuamest.github.io/localdeck&nbsp;&rsaquo;</a></h3>

<p align="center">
  Free and open source. Chrome, Edge, Brave, Arc, Vivaldi and Firefox, on macOS, Linux and Windows.
  <br>
  <a href="#install">Install&nbsp;&rsaquo;</a>
  &nbsp;&nbsp;
  <a href="#build-from-source">Build from source&nbsp;&rsaquo;</a>
  <br><br>
  English&nbsp;·&nbsp;<a href="docs/i18n/README.es.md">Español</a>
</p>

<br>

## Know what is running. Instantly.

Localdeck lists what is listening on your machine: dev servers, APIs, notebooks, databases, and the process behind each one. Click a row to open it. Nothing to configure.

No more guessing which terminal started what, or typing `localhost:5173` from memory.

<p align="center">
  <img src="docs/images/popup-light.png" alt="Localdeck popup in light mode, listing eight local web services." width="360">
  &nbsp;
  <img src="docs/images/popup-grid-dark.png" alt="Localdeck popup in dark mode, wide grid layout grouped by type, in Spanish." width="440">
</p>

<br>

## Every port, with names and icons.

Each service shows its page title and favicon. Localdeck recognizes Vite, Next.js, Astro, Angular, Storybook, FastAPI, Django, Flask, Jupyter, Streamlit, Gradio, Ollama, ComfyUI, Grafana, RabbitMQ and more, by title, port or process.

With the port helper, everything else that listens shows up too: Postgres, Redis, MongoDB, any TCP server, with its process and PID.

<br>

## Yours to shape.

Over forty settings, every one with a live preview of the popup.

<p align="center">
  <img src="docs/images/settings-dark.png" alt="The settings page in dark mode, with a live preview of the popup on the right." width="820">
</p>

| | |
|:--|:--|
| **Appearance** | Light, dark or system theme. Glass off, subtle, normal or strong. High contrast. Compact, comfortable or spacious. Narrow, regular or wide popup. Three text sizes. Filled, outline or plain port badges. Animations follow the system or not. English or Spanish. |
| **List** | List or grid. Open on Web or All. Sort by port, name, speed or process. Group by type or process. Show or hide the filter, favicons, APIs and non-local listeners. |
| **Details** | Framework, process, PID, response time, error status, content type and address, each on or off. |
| **Ports** | Pin ports to the top, hide ports you never want to see, give ports your own names (`3000 = Frontend`), and probe extra ports. |
| **Behavior** | Open in a new tab, a background tab, the current tab or a new window. Keep the popup open or not. Open via `localhost` or `127.0.0.1`. Copy the URL, `host:port` or the port. Refresh while open. |
| **Badge and alerts** | A count on the toolbar icon, background checks every 1 to 30 minutes, and a notification when a new service starts. |
| **Scanning** | Use the helper or not, try HTTPS, timeout per port and how many ports at once. |
| **Data** | Settings sync with your browser profile. Export, import, reset. |

<br>

## Keyboard first.

| | |
|:--|:--|
| <kbd>Alt</kbd>&thinsp;<kbd>Shift</kbd>&thinsp;<kbd>L</kbd> | Open Localdeck. Change it in your browser's extension shortcuts. |
| <kbd>/</kbd> | Filter by port or name. |
| <kbd>Return</kbd> | Open the first match. |
| <kbd>Esc</kbd> | Clear the filter. |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>&thinsp;click, or middle click | Open in the background. |
| <kbd>R</kbd> | Rescan. |
| <kbd>,</kbd> | Open settings. |
| Hover a row | Pin it, copy its address, or hide it. |

<br>

## Every port, or just the common ones.

A browser extension cannot ask the operating system which ports are open. On its own, Localdeck probes 86 common development ports over HTTP, right from the browser, so it finds web servers on the usual ports with nothing else installed.

The installer also sets up a tiny **port helper** that the browser starts on demand through [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging). With it, Localdeck lists every listening TCP port with the process that owns it. On macOS and Linux it is a short, readable shell script that uses tools the system already has (`lsof` and `netstat` on macOS, `ss` or `/proc` on Linux). On Windows it is one Python file.

| | Without the helper | With the helper |
|:--|:--|:--|
| Ports | 86 common development ports | Every listening TCP port |
| Finds | HTTP and HTTPS servers | Any listener, HTTP or not |
| Process and PID | No | Yes, for your own processes |

<br>

## Private by design.

No account. No analytics. No servers. Localdeck's permissions only reach `localhost` and `127.0.0.1`, it sends no cookies, and the helper only reads the port table: it never opens, kills or connects to anything. See the [security model](docs/security-model.md).

<br>

## Tech Specs

| | |
|:--|:--|
| **Browsers** | Chrome, Edge, Brave, Arc, Vivaldi and other Chromium browsers. Firefox 128 and later. |
| **Systems** | macOS (Apple silicon and Intel), Linux, Windows |
| **Dependencies** | None. No build step. |
| **Languages** | English, Spanish |
| **Network access** | Only `localhost` and `127.0.0.1` |
| **Price** | Free |
| **License** | MIT |

<br>

## Install

On **macOS and Linux**, paste this in a terminal. No sudo, nothing else to install:

```sh
curl -fsSL https://manuamest.github.io/localdeck/install.sh | sh
```

It puts Localdeck in `~/Localdeck` (macOS) or `~/.local/share/localdeck` (Linux) and enables the port helper for every browser it finds. Then, once:

1. Open `chrome://extensions` (or `edge://`, `brave://`…) and turn on **Developer mode**.
2. Drag the `extension` folder onto the page, or click **Load unpacked** and choose it. On macOS the installer opens the page and the folder for you, and copies the path to the clipboard.

To update, run the command again and click ↻ on Localdeck. To remove it, run it with `sh -s -- --uninstall`.

**Windows:** clone the repository, load the `extension` folder as above, and run `native-host\install.ps1` (needs Python 3) for the full port list.

**Firefox:** the installer enables the helper; load `extension/manifest.json` from `about:debugging#/runtime/this-firefox`. Firefox only keeps unsigned extensions until it restarts.

<br>

## Build from source

```sh
git clone https://github.com/manuamest/localdeck.git
cd localdeck
./install.sh          # installs from this checkout
npm test              # extension logic, Node 20+
npm run test:host     # port helpers, Python with pytest
```

The extension is plain ES modules with no dependencies and no build step: edit `extension/`, then click ↻ on the extensions page. `scripts/build-site.sh` builds the website, including a demo that runs the real popup on sample data. See [architecture](docs/architecture.md) and [contributing](CONTRIBUTING.md).

<br>

<p align="center">
  Made by <a href="https://github.com/manuamest">Manu Amestoy</a>.
  If Localdeck saves you time, <a href="https://www.buymeacoffee.com/manuamest">buy me a coffee</a>.
</p>
