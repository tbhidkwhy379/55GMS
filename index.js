import express from "express";
import { createServer } from "http";
import path from "path";
import { existsSync, readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";
import cors from "cors";
import "dotenv/config";
import {
  createCompression,
  setNoStoreHeaders,
  staticOptions,
} from "./utils/httpPerformance.js";

import { mountProxyAssets } from "./utils/proxyAssets.js";
import { mountGameAssetFallback } from "./utils/gameAssets.js";
import { mountLegacyPlayRedirects } from "./utils/legacyPlayPages.js";

// Production runs the Rust Wisp server (epoxy-server) beside this one, and
// Caddy sends /api/live/ and /wisp/ to it (docs/proxy-stack.md). Everywhere
// else (Codespaces, forks, a local copy) this process serves Wisp itself.
const wispExternal = process.env.WISP_SERVER === "external";
let wisp = null;
if (!wispExternal) {
  const { server, logging } = await import("@mercuryworkshop/wisp-js/server");
  logging.set_level(logging.ERROR);
  wisp = server;
}

import searchRoutes from "./routes/search.js";
import proxyRoutes from "./routes/music.js";
import { createKrillionRouter } from "./routes/krillion.js";
import { warmKrillion } from "./services/krillion.js";
import { inCodespaces } from "./utils/features.js";

try {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // Production serves the built site (npm run build, see docs/deploy.md).
  // Precedence: explicit STATIC_ROOT env > built tree if present > static/.
  // The path stays lexical (no realpath) so a dist/current symlink swap is
  // served on the next request without a restart.
  const builtStatic = path.resolve(__dirname, "dist/current/static");
  const staticRoot = path.resolve(
    __dirname,
    process.env.STATIC_ROOT ||
      (existsSync(builtStatic) ? builtStatic : "static"),
  );
  if (!existsSync(staticRoot)) {
    throw new Error(`STATIC_ROOT ${staticRoot} does not exist`);
  }

  // manifest.json sits beside the resolved root (built tree only). routes is
  // empty for now and nothing consumes it yet; a bad manifest never stops boot.
  let manifest = { routes: {} };
  const manifestPath = path.join(path.dirname(staticRoot), "manifest.json");
  if (existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch (e) {
      console.warn(`[static] ignoring unreadable manifest: ${e.message}`);
    }
  }

  const port = process.env.PORT || 8080;

  const app = express();
  app.use(createCompression());
  mountProxyAssets(app);
  const server = createServer(app);

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));
  app.use(cors());

  app.use((req, res, next) => {
    if (path.extname(req.url) === ".js") {
      res.setHeader("Content-Type", "application/javascript");
    }
    next();
  });

  // API answers must not be cached by a CDN.
  app.use("/api", (req, res, next) => {
    setNoStoreHeaders(res);
    next();
  });

  // The Krillion daily game's API, from the day's cached answers.
  app.use("/api/krillion", createKrillionRouter());
  warmKrillion();

  app.use("/api", searchRoutes);
  app.use("/api/music", proxyRoutes);

  // Saved tab icons from before the folder was renamed still point at the old path.
  app.use("/assets/cloaks", (req, res) => {
    res.redirect(301, "/assets/harry-potter" + req.url);
  });
  // The old one-page-per-game play pages go to the shared play page.
  mountLegacyPlayRedirects(app);
  app.use(express.static(staticRoot, staticOptions));
  // Game files that are not on disk are relayed from the assets mirror.
  mountGameAssetFallback(app, staticRoot);
  app.use((req, res, next) => {
    if (req.method === "GET" && !path.extname(req.url)) {
      const filePath = path.join(staticRoot, req.url + ".html");
      res.sendFile(filePath, (err) => {
        if (err) {
          next();
        }
      });
    } else {
      next();
    }
  });

  const routes = [
    { path: "/a", file: "apps.html" },
    { path: "/g", file: "games.html" },
    { path: "/s", file: "settings.html" },
    { path: "/b", file: "browser.html" },
    { path: "/", file: "index.html" },
    { path: "/d", file: "dashboard.html" },
    { path: "/-", file: "media.html" },
    { path: "/m", file: "media.html" },
    { path: "/l", file: "/assets/404/loading.html" },
  ];

  // Old address of the browser page; keep existing bookmarks working.
  app.get("/!", (req, res) => res.redirect("/b"));

  routes.forEach((route) => {
    app.get(route.path, (req, res) => {
      res.sendFile(path.join(staticRoot, route.file));
    });
  });

  app.use((req, res) => {
    const notFoundPage = path.join(staticRoot, "404.html");
    res.status(404).sendFile(notFoundPage);
  });

  server.removeAllListeners("upgrade");

  const upgradedSockets = new Set();

  server.on("upgrade", (req, socket, head) => {
    upgradedSockets.add(socket);
    socket.once("close", () => upgradedSockets.delete(socket));
    if (req.url.startsWith("/api/live/") || req.url.startsWith("/wisp/")) {
      // With WISP_SERVER=external these should never reach this process.
      if (wisp) wisp.routeRequest(req, socket, head);
      else socket.destroy();
    } else {
      socket.destroy();
    }
  });

  server.on("listening", () => {
    console.log(`\n------------------------------------`);
    console.log(`🔗 URL: http://localhost:${port}`);
    if (inCodespaces && process.env.CODESPACE_NAME) {
      const domain =
        process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ||
        "app.github.dev";
      console.log(
        `🌐 Codespace: https://${process.env.CODESPACE_NAME}-${port}.${domain}`,
      );
    }
    console.log(`📁 Static: ${staticRoot}`);
    console.log(`🔌 Wisp: ${wisp ? "built in" : "external"}`);
    console.log(`------------------------------------\n`);
    // Tells pm2 (wait_ready) this worker can take traffic. No-op otherwise.
    process.send?.("ready");
  });

  let shuttingDown = false;

  function shutdown(signal) {
    if (shuttingDown) {
      console.log("  Forcing exit.");
      process.exit(1);
    }
    shuttingDown = true;

    console.log("-----------------------------------------------");
    console.log(`  Shutting Down (Signal: ${signal})  `);
    console.log("-----------------------------------------------\n");

    // Don't hang forever if something refuses to close.
    setTimeout(() => {
      console.error("  Shutdown timed out, forcing exit.");
      process.exit(1);
    }, 5000).unref();

    server.close(() => {
      console.log("  Server has shut down.");
      process.exit(0);
    });

    // server.close() waits for open connections; end them so it can finish.
    for (const socket of upgradedSockets) socket.destroy();
    server.closeAllConnections();
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  server.on("error", (error) => {
    console.error("Server error:", error);
  });

  server.listen({ port });
} catch (e) {
  console.error("Failed to start server:", e);
  process.exit(1);
}
