import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getStaticCacheControl } from "./httpPerformance.js";

const require = createRequire(import.meta.url);
const packageDir = (name) => dirname(require.resolve(name));
const staticLib = (file) =>
  join(fileURLToPath(new URL("../static/assets/lib", import.meta.url)), file);

// Neutral vendor bundle paths served locally for standalone proxy operation.
export const proxyAssetFiles = {
  "/assets/lib/vendor-net.js": join(
    packageDir("@mercuryworkshop/epoxy-transport"),
    "index.js",
  ),
  "/assets/lib/vendor-core.js": staticLib("vendor-core.js"),
  "/assets/lib/vendor-core.wasm": staticLib("vendor-core.wasm"),
  "/assets/lib/vendor-frame.js": staticLib("vendor-frame.js"),
  "/assets/lib/vendor-page.js": staticLib("vendor-page.js"),
  "/assets/lib/vendor-worker.js": staticLib("vendor-worker.js"),
  "/assets/lib/vendor-util.js": staticLib("vendor-util.js"),
};

export function mountProxyAssets(app) {
  for (const [route, file] of Object.entries(proxyAssetFiles)) {
    // The cache header goes on through sendFile so it is only set when the
    // file is actually sent: set up front, it would also ride along on the 404
    // for a missing file, and browsers would keep that 404 for a day.
    const headers = { "Cache-Control": getStaticCacheControl(file) };
    app.get(route, (req, res, next) => {
      if (file.endsWith(".wasm")) {
        res.setHeader("Content-Type", "application/wasm");
      } else if (file.endsWith(".js")) {
        res.setHeader("Content-Type", "application/javascript");
      }
      res.sendFile(file, { headers }, (err) => err && next(err));
    });
  }
}
