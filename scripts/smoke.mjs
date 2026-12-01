// Boot the server and verify the standalone proxy browser, local vendor bundles,
// Wisp WebSocket endpoint, legacy route redirects, and absence of ads.
//
//   node scripts/smoke.mjs            # serve what `node .` serves (built if
//                                     # dist/current exists, else static/)
//   node scripts/smoke.mjs --source   # force the un-built sources
//   node scripts/smoke.mjs --port 8123

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { client as wispClient } from "@mercuryworkshop/wisp-js/client";

const ROOT = path.resolve(fileURLToPath(import.meta.url), "../..");
const args = process.argv.slice(2);
const portArg = args.indexOf("--port");
const PORT = portArg !== -1 ? Number(args[portArg + 1]) : 8199;
const BASE = `http://localhost:${PORT}`;
const forceSource = args.includes("--source");

// The bundles frame-runtime.js, sw.js and embed.html load locally for standalone proxy operation.
const checks = [
  { url: "/embed.html", status: 200, type: "text/html" },
  { url: "/", status: 200, type: "text/html" },
  { url: "/b", status: 200, type: "text/html" },
  { url: "/assets/js/frame-runtime.js", status: 200, type: "javascript" },
  { url: "/assets/js/browser.js", status: 200, type: "javascript" },
  { url: "/assets/js/script.js", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-net.js?v=3.0.1-1", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-core.js", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-frame.js", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-util.js", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-page.js", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-worker.js", status: 200, type: "javascript" },
  { url: "/assets/lib/vendor-core.wasm", status: 200, type: "wasm" },
  { url: "/sw.js", status: 200, type: "javascript" },
  { url: "/g", status: 302, type: "" },
  { url: "/a", status: 302, type: "" },
  { url: "/c", status: 302, type: "" },
  { url: "/s", status: 302, type: "" },
  { url: "/_ads/serve", status: 404, type: "" },
  { url: "/ads.txt", status: 404, type: "" },
  { url: "/assets/json/ads.json", status: 404, type: "" },
];

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(deadlineMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < deadlineMs) {
    try {
      const res = await fetch(`${BASE}/embed.html`, { redirect: "manual" });
      if (res.status < 500) return true;
    } catch {
      // not up yet
    }
    await wait(300);
  }
  return false;
}

function checkWispHandshake(wsUrl, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const conn = new wispClient.ClientConnection(wsUrl);
    const timer = setTimeout(
      () => reject(new Error("Wisp handshake timed out")),
      timeoutMs,
    );
    conn.onopen = () => {
      clearTimeout(timer);
      const version = conn.wisp_version;
      conn.close();
      resolve(version);
    };
    conn.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Wisp websocket error"));
    };
    conn.onclose = () => {
      clearTimeout(timer);
      reject(new Error("Wisp closed before handshake"));
    };
  });
}

async function main() {
  const env = { ...process.env, PORT: String(PORT) };
  if (forceSource) env.STATIC_ROOT = "static";

  const server = spawn("node", ["."], {
    cwd: ROOT,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverLog = "";
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));

  let failed = 0;
  try {
    if (!(await waitForServer())) {
      console.error(`[smoke] server never answered on ${BASE}\n${serverLog}`);
      process.exitCode = 1;
      return;
    }
    console.log(`[smoke] server up on ${BASE}\n`);

    for (const c of checks) {
      let line;
      try {
        const res = await fetch(new URL(c.url, BASE), { redirect: "manual" });
        const type = res.headers.get("content-type") || "";
        const ok =
          res.status === c.status && (!c.type || type.includes(c.type));
        if (!ok) failed++;
        line = `${ok ? "ok  " : "FAIL"} ${c.url}\n       status ${res.status} (want ${c.status}), type "${type}"${c.type ? ` (want *${c.type}*)` : ""}`;
      } catch (err) {
        failed++;
        line = `FAIL ${c.url}\n       ${err.message}`;
      }
      console.log(line);
    }

    // Verify root HTML is the proxy browser shell and contains no ad markers.
    try {
      const rootHtml = await (await fetch(new URL("/", BASE))).text();
      const isBrowserShell =
        rootHtml.includes("browser.js") && rootHtml.includes("browser.css");
      const hasNoAds =
        !/data-55gms-ad|site-ad|purpleads|googlesyndication|gms-ads/i.test(
          rootHtml,
        );
      const ok = isBrowserShell && hasNoAds;
      if (!ok) failed++;
      console.log(
        `${ok ? "ok  " : "FAIL"} / serves standalone proxy browser shell with zero ad markup`,
      );
    } catch (err) {
      failed++;
      console.log(`FAIL checking / HTML: ${err.message}`);
    }

    // The served core bundle must still publish the global the rest of the
    // stack destructures; an empty/HTML body would pass the type check in
    // theory but fail here.
    try {
      const body = await (
        await fetch(new URL("/assets/lib/vendor-core.js", BASE))
      ).text();
      const defines = /self\.\$jet=/.test(body) && body.length > 1000;
      if (!defines) failed++;
      console.log(
        `${defines ? "ok  " : "FAIL"} vendor-core defines $jet (${body.length} bytes)`,
      );
    } catch (err) {
      failed++;
      console.log(`FAIL reading vendor-core body: ${err.message}`);
    }

    // Verify built-in Wisp WebSocket server accepts connections on /api/live/.
    try {
      const version = await checkWispHandshake(`ws://127.0.0.1:${PORT}/api/live/`);
      console.log(`ok   Wisp WebSocket handshake on /api/live/ (Wisp v${version})`);
    } catch (err) {
      failed++;
      console.log(`FAIL Wisp WebSocket handshake: ${err.message}`);
    }
  } finally {
    server.kill("SIGTERM");
  }

  console.log(
    failed ? `\n[smoke] ${failed} check(s) FAILED` : `\n[smoke] all checks passed`,
  );
  process.exitCode = failed ? 1 : 0;
}

main();
