<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png">
  <img src="docs/images/hero-light.png" alt="Localdeck. Every port on your machine. One click away.">
</picture>

<p align="center">
  <a href="https://manuamest.github.io/localdeck/"><b>Try it in your browser&nbsp;&rsaquo;</b></a>
  &nbsp;&nbsp;
  <a href="#install">Install&nbsp;&rsaquo;</a>
  <br><br>
  English&nbsp;·&nbsp;<a href="docs/i18n/README.es.md">Español</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/demo-dark.gif">
    <img src="docs/images/demo-light.gif" alt="Start two dev servers in a terminal, the Localdeck icon counts them, click it to see both with their names and icons, and click one to open it.">
  </picture>
</p>

## Know what is running. Instantly.

A browser extension that lists what is listening on localhost: dev servers, APIs, notebooks and databases, with their name, icon and process. Click to open.

- **Zero setup.** Finds web servers on 86 common dev ports, right from the browser.
- **Every port.** The installer adds a tiny read-only helper that lists all listening ports and their processes.
- **Yours to shape.** Pin, hide and rename ports. 40+ settings: theme, glass, grid, grouping, badge, alerts, English or Spanish.
- **Private.** No account, no analytics. It only talks to `localhost`.

## Install

macOS and Linux:

```sh
curl -fsSL https://manuamest.github.io/localdeck/install.sh | sh
```

Then drag the Localdeck folder onto `chrome://extensions` with **Developer mode** on. Works in Chrome, Edge, Brave, Arc and Vivaldi. On Windows or Firefox, see [other setups](docs/architecture.md#other-setups).

<kbd>Alt</kbd>&thinsp;<kbd>Shift</kbd>&thinsp;<kbd>L</kbd> opens it, <kbd>/</kbd> filters, <kbd>Return</kbd> opens the first match.

## Develop

```sh
git clone https://github.com/manuamest/localdeck.git && cd localdeck
./install.sh && npm test && npm run test:host
```

No dependencies, no build step. See [architecture](docs/architecture.md) and [contributing](CONTRIBUTING.md). MIT license.
