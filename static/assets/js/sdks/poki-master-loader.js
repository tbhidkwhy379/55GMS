// Loads a Poki-template game's Unity loader after the site's Poki stub. It
// replaces the CDN master-loader so the game never loads the CDN ad SDK.
(() => {
  const current = document.currentScript;
  const rootRel = current?.dataset.root ?? "poki/";
  const config = window.config;
  const loaders = {
    unity: "unity.js",
    "unity-beta": "unity-beta.js",
    "unity-2020": "unity-2020.js",
  };
  const loader = loaders[config?.loader];
  if (!loader) return;
  if (config && !config.unityWebglLoaderUrl) {
    const [year, minor] = String(config.unityVersion || "").split(".");
    let prefix = "";
    if (rootRel.startsWith("patch/js/")) prefix = "patch/js/";
    else if (rootRel.startsWith("patch/sdkv3/")) prefix = "patch/sdkv3/";
    else if (rootRel.startsWith("loaders/")) prefix = "loaders/v3/";
    else if (rootRel.startsWith("poki/")) prefix = "/scripts/loaders/v3/";
    if (prefix) {
      config.unityWebglLoaderUrl =
        prefix +
        (year === "2019" && minor
          ? `UnityLoader.2019.${minor}.js`
          : "UnityLoader.js");
    }
  }
  const base = new URL(document.baseURI);
  const script = document.createElement("script");
  script.src = new URL(rootRel + loader, base).href;
  document.body.appendChild(script);
})();
