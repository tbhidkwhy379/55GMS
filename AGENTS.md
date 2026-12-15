# AGENTS.md

This file gives simple guidance for agents working in this repo.

## Commands

```bash
npm install
npm start          # run the server (default port 8080)
npm run build      # build static/ into dist/
```

No database is needed. There are no accounts, chat, payments, or cloud saves.

## Layout

- `index.js`: Express server, static files, proxy assets, game asset fallback, and Wisp.
- `routes/`: Krillion, music proxy, and search routes.
- `services/`: Krillion data and scores.
- `utils/`: server helpers (compression, caching, game assets, redirects, proxy assets).
- `static/`: HTML pages, CSS, JS, images, JSON, and game pages.
- `static/misc/`: game pages. Most game files come from the `55gms/assets` repo on jsDelivr.
- `scripts/`: build, game import, and maintenance scripts.
- `test/`: small Node tests for proxy, media, and game loaders.

## Saves and rewards

- All user data stays in browser storage. Do not add server accounts or cloud saves.
- The site has no ads. Game reward SDK stubs return rewards without an ad.
- Local storage keys that start with `55gms`, `gms-`, or `gms:` are kept for compatibility.

## Game assets

Game pages in `static/misc/` load files from:

```html
<base href="https://cdn.jsdelivr.net/gh/55gms/assets@<commit>/misc/<folder>/" />
```

Use a commit hash, not `@main`. Run `node scripts/pin-game-assets.js` after changing assets. The server relays missing `/misc/` files from that mirror (`utils/gameAssets.js`).

Use relative paths inside a game page for game files. Use absolute `/assets/...` paths for site files before the `<base>`.

## Proxy

The proxy uses Mercury Workshop packages from `static/assets/sj/` and `static/assets/harry-potter/`. Wisp runs in `index.js` by default. See `docs/proxy-stack.md`.

## Deployment

Render uses `render.yaml` with `npm install`, `node .`, and health check `/`. See `docs/deploy.md`.

## Checks

`node --check <file>` checks syntax. `npm run build` runs the build. Prettier runs on pull requests via `.github/workflows/main.yml`.
