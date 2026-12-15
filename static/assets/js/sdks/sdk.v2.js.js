// Stand-in for the Poki SDK: the game calls these, nothing is shown and no
// ad network or CDN script is loaded. Rewards are free: rewardedBreak always
// answers "watched".
(() => {
  const params = new URLSearchParams(window.location.search);
  const resolved = (value) => () => Promise.resolve(value);
  const noop = () => {};
  const sdk = {
    init: resolved(),
    initWithVideoHB: resolved(),
    commercialBreak: resolved(),
    rewardedBreak: resolved(true),
    prerollBreak: resolved(),
    displayAd: noop,
    destroyAd: noop,
    getLeaderboard: resolved([]),
    getSharableURL: () => Promise.resolve(window.location.href),
    shareableURL: () => Promise.resolve(window.location.href),
    getURLParam: (name) => params.get("gd" + name) ?? params.get(name) ?? "",
    getUser: resolved({}),
    getToken: resolved(""),
    login: resolved({}),
    getLanguage: () => (navigator.language || "en").toLowerCase().split("-")[0],
    getIsoLanguage: () => (navigator.language || "en").toLowerCase(),
    isAdBlocked: () => false,
    adBlocked: false,
  };
  window.PokiSDK = new Proxy(sdk, {
    get(target, name) {
      if (name in target) return target[name];
      if (typeof name !== "string" || name === "then") return undefined;
      return () => Promise.resolve();
    },
  });
})();
