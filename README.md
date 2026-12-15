# Reds Exploit Corner

A site for unblocked games, apps, media, and a web proxy. There are no ads, accounts, or chat. Settings and saves stay in your browser.

## Run locally

```bash
npm install
npm start
```

The server uses port 8080 by default. Set `PORT` to change it.

## Deploy to Render

The repo includes `render.yaml` for Render.

1. Push this repo to GitHub.
2. In Render, create a new Blueprint or Web Service from the repo.
3. Use the settings in `render.yaml`: build `npm install`, start `node .`, health check `/`.

No environment variables are needed. The free plan sleeps after a period with no traffic.

## Credits

- [Interstellar](https://github.com/UseInterstellar/Interstellar) for proxy code and navigation ideas
- [3kh0](https://gitlab.com/3kh0/3kh0-assets) for some game files
