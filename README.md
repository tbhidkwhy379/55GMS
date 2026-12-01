# 55GMS — Standalone Proxy Browser

55GMS is a fast, self-contained, **ad-free** web proxy browser built on Scramjet, Epoxy Transport, and a built-in Wisp v2 server. It runs out of the box with zero external database, Redis, or CDN dependencies.

---

## Features

- **100% Ad-Free & Tracker-Free**: No banner ads, AdSense, partner scripts, or analytics trackers.
- **Full Multi-Tab Browser Shell**:
  - Tab management: create, close, pin/unpin, drag-and-drop reorder, restore recently closed tabs, and session persistence across reloads.
  - Address & Search Omnibox: direct URL navigation and DuckDuckGo search with live autocomplete (`/api/autocomplete`).
  - Bookmarks & Quick Shortcuts: persistent bookmarks drawer and New Tab shortcuts.
  - Collapsible Bottom Dock & Fullscreen Mode: maximize screen real estate while browsing.
- **Self-Contained Proxy Stack**:
  - **Scramjet Core + Controller** served locally from `/assets/lib/` (`vendor-core.js`, `vendor-core.wasm`, `vendor-frame.js`, `vendor-page.js`, `vendor-worker.js`, `vendor-util.js`).
  - **Epoxy Transport** (`/assets/lib/vendor-net.js`) performing end-to-end TLS inside the browser via WebAssembly.
  - **Built-in Wisp v2 Server** (`@mercuryworkshop/wisp-js/server`) mounted automatically on `/api/live/` and `/wisp/`.

---

## Running in GitHub Codespaces

This repository includes a preconfigured `.devcontainer/devcontainer.json` so it starts automatically in GitHub Codespaces:

1. Click **Code** at the top of the repository -> **Codespaces** -> **Create codespace on main**.
2. Once the container finishes building (`npm install && npm run build`), the server starts automatically (`npm start`) on port `8080`.
3. In the **Ports** tab (or when the popup appears in the bottom-right corner), set port `8080`'s visibility to **Public** and open the forwarded `https://<codespace-name>-8080.app.github.dev` address in your browser.
   - If the server is not running yet, run `npm start` (or `node .`) in the terminal.

> **Note:** GitHub Codespaces automatically pauses inactive environments after a period of inactivity.

---

## Running Locally

### Prerequisites

- **Node.js 22+** and `npm`

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start in development mode (serves directly from static/)
npm run dev

# Or build the production bundle and start the server
npm run serve
```

Then open **http://localhost:8080** in your browser.

---

## Scripts & Testing

| Command | Description |
| --- | --- |
| `npm start` | Start the standalone proxy server (uses `dist/current/static` if built, otherwise `static/`) |
| `npm run dev` | Start the server directly from unminified `static/` sources |
| `npm run build` | Build and version static assets into `dist/current/static` |
| `npm run serve` | Build static assets and start the server |
| `npm test` | Run the proxy runtime, integrity, and HTTP performance unit tests |
| `npm run smoke` | Boot the server and verify `/`, `/b`, `/embed.html`, local vendor bundles, Wisp WebSocket upgrade, legacy redirects, and zero ads |

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+T` / `⌘T` | New tab |
| `Ctrl+Shift+T` / `⇧⌘T` | Reopen closed tab |
| `Ctrl+W` / `⌘W` | Close active tab |
| `Ctrl+L` / `⌘L` | Focus address/search bar |
| `Ctrl+R` / `⌘R` or `F5` | Reload active tab |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Cycle through tabs |
| `Ctrl+1` .. `Ctrl+9` | Switch to tab 1..8 or last tab (`9`) |
| `Alt+Left` / `Alt+Right` | Navigate Back / Forward |

---

## Environment Variables (Optional)

No `.env` file is required. Optional variables:

- `PORT` — HTTP & WebSocket listen port (default: `8080`)
- `HOST` — Listen address (default: `0.0.0.0`)
- `STATIC_ROOT` — Override the static directory (`static` or `dist/current/static`)
- `WISP_SERVER` — Set to `external` only if an external Wisp server (such as `epoxy-server` behind a reverse proxy) handles `/api/live/` and `/wisp/`
