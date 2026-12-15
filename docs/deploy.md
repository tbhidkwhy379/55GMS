# Deploying

The site runs on Render with `render.yaml`:

- runtime: Node
- plan: free
- build command: `npm install`
- start command: `node .`
- health check: `/`

No environment variables are needed. Render sets `PORT`. The app binds all interfaces.

The free plan sleeps when there is no traffic. The first request after sleep is slower.

## Local run

```bash
npm install
node .
```

`index.js` serves `STATIC_ROOT` if set, else `dist/current/static` if it exists, else `static/`. After `npm run build`, plain `node .` serves the built copy. To serve sources, run `STATIC_ROOT=static node .` or delete `dist/`.

## Build

`npm run build` writes a transformed copy of `static/` into `dist/`. Stages in `scripts/build/`:

1. `prepare`: copies `static/`, links `img/` and game folders.
2. `javascript`: minifies and obfuscates scripts in `assets/js/` and `misc/media/`.
3. `catalogue`: encodes JSON files in `assets/json/load/`.
4. `html`: obfuscates inline scripts, minifies pages, and encodes visible text.
5. `asset-version`: adds a per-build `?v=` to asset links.

Check a build with:

```bash
npm run build
node scripts/build/check-output.js
```

Open `/`, `/g`, `/a`, and `/s` to check the built site.
