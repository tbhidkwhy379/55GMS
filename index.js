import express from "express";
import { createServer } from "http";
import path from "path";
import { existsSync } from "fs";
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
import searchRoutes from "./routes/search.js";

// Production can run an external Wisp server when WISP_SERVER=external;
// everywhere else (Codespaces, local, standalone deployments) this process
// serves Wisp itself on /api/live/ and /wisp/.
const wispExternal = process.env.WISP_SERVER === "external";
let wisp = null;
if (!wispExternal) {
  const { server, logging } = await import("@mercuryworkshop/wisp-js/server");
  logging.set_level(logging.ERROR);
  wisp = server;
}

const inCodespaces = process.env.CODESPACES === "true";

try {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // Precedence: explicit STATIC_ROOT env > built tree if present > static/.
  const builtStatic = path.resolve(__dirname, "dist/current/static");
  const staticRoot = path.resolve(
    __dirname,
    process.env.STATIC_ROOT ||
      (existsSync(builtStatic) ? builtStatic : "static"),
  );
  if (!existsSync(staticRoot)) {
    throw new Error(`STATIC_ROOT ${staticRoot} does not exist`);
  }

  const port = Number(process.env.PORT) || 8080;
  const host = process.env.HOST || "0.0.0.0";

  const app = express();
  app.use(createCompression());
  mountProxyAssets(app);

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(cors());

  app.use((req, res, next) => {
    if (path.extname(req.path) === ".js") {
      res.setHeader("Content-Type", "application/javascript");
    }
    next();
  });

  app.use("/api", (req, res, next) => {
    setNoStoreHeaders(res);
    next();
  });

  app.use("/api", searchRoutes);

  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Saved tab icons from before the folder was renamed still point at the old path.
  app.use("/assets/cloaks", (req, res) => {
    res.redirect(301, "/assets/harry-potter" + req.url);
  });

  // Standalone proxy browser routes.
  const sendBrowser = (req, res) => {
    res.sendFile(path.join(staticRoot, "browser.html"));
  };

  app.get(
    ["/", "/b", "/browser", "/browser.html", "/index", "/index.html"],
    sendBrowser,
  );

  app.get(["/embed", "/embed.html"], (req, res) => {
    res.sendFile(path.join(staticRoot, "embed.html"));
  });

  // Redirect all legacy portal routes to the standalone proxy browser.
  const legacyRedirects = [
    "/!",
    "/g",
    "/games",
    "/games.html",
    "/a",
    "/apps",
    "/apps.html",
    "/d",
    "/dashboard",
    "/dashboard.html",
    "/-",
    "/m",
    "/media",
    "/media.html",
    "/s",
    "/settings",
    "/settings.html",
    "/c",
    "/chat",
    "/chat.html",
    "/chat/*",
    "/profile",
    "/account",
    "/account.html",
    "/login",
    "/login.html",
    "/signup",
    "/signup.html",
    "/premium",
    "/premium.html",
    "/admin",
    "/admin.html",
    "/handles",
    "/handles.html",
    "/choose-handle",
    "/choose-handle.html",
    "/privacy",
    "/privacy.html",
    "/l",
    "/misc",
    "/misc/*",
    "/play/*",
  ];

  app.get(legacyRedirects, (req, res) => {
    res.redirect(302, "/");
  });

  app.use(express.static(staticRoot, staticOptions));

  app.use((req, res) => {
    const notFoundPage = path.join(staticRoot, "404.html");
    res.status(404).sendFile(notFoundPage);
  });

  const server = createServer(app);
  const upgradedSockets = new Set();

  server.on("upgrade", (req, socket, head) => {
    upgradedSockets.add(socket);
    socket.once("close", () => upgradedSockets.delete(socket));
    if (
      wisp &&
      (req.url.startsWith("/api/live/") || req.url.startsWith("/wisp/"))
    ) {
      wisp.routeRequest(req, socket, head);
    } else {
      socket.destroy();
    }
  });

  server.on("listening", () => {
    console.log(`\n------------------------------------`);
    console.log(`🔗 Local:   http://localhost:${port}`);
    if (inCodespaces && process.env.CODESPACE_NAME) {
      const domain =
        process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ||
        "app.github.dev";
      console.log(
        `🌐 Codespace: https://${process.env.CODESPACE_NAME}-${port}.${domain}`,
      );
    }
    console.log(`📁 Static:  ${staticRoot}`);
    console.log(`🔌 Wisp:    ${wisp ? "built-in (/api/live/, /wisp/)" : "external"}`);
    console.log(`🚫 Ads:     disabled (standalone proxy browser)`);
    console.log(`------------------------------------\n`);
    process.send?.("ready");
  });

  let shuttingDown = false;

  function shutdown(signal) {
    if (shuttingDown) {
      process.exit(1);
    }
    shuttingDown = true;

    setTimeout(() => {
      process.exit(1);
    }, 5000).unref();

    server.close(() => {
      process.exit(0);
    });

    for (const socket of upgradedSockets) socket.destroy();
    server.closeAllConnections();
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  server.on("error", (error) => {
    console.error("Server error:", error);
  });

  server.listen({ port, host });
} catch (e) {
  console.error("Failed to start server:", e);
  process.exit(1);
}
