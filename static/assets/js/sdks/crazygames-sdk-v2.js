// Stand-in for the CrazyGames SDK: the game calls these, nothing is shown and
// no ad network is loaded. Rewards are free: a rewarded request reports that
// the ad started and finished without an ad.
(() => {
  const noop = () => {};
  const resolved = (value) => () => Promise.resolve(value);
  const ad = {
    hasAdblock: resolved(false),
    requestAd(type, callbacks) {
      return Promise.resolve().then(() => {
        if (callbacks?.adStarted) callbacks.adStarted();
        if (callbacks?.adFinished) callbacks.adFinished();
      });
    },
  };
  const sdk = {
    environment: "crazygames",
    isQaTool: false,
    init: resolved(),
    ad,
    banner: { requestOverlayBanners: noop, requestBanner: noop },
    analytics: { trackOrder: noop, trackGameEvent: noop },
    game: {
      settings: { disableChat: false, muteAudio: false },
      gameplayStart: noop,
      gameplayStop: noop,
      happytime: noop,
      inviteLink: () => "",
      showInviteButton: noop,
      hideInviteButton: noop,
      loadingStart: noop,
      loadingStop: noop,
      sdkGameLoadingStart: noop,
      sdkGameLoadingStop: noop,
    },
    user: {
      isUserAccountAvailable: false,
      systemInfo: {
        countryCode: "US",
        locale: "en-US",
        browser: { name: "", version: "" },
        os: { name: "", version: "" },
        device: { type: "desktop" },
      },
      getUser: resolved(null),
      showAuthPrompt: noop,
      getToken: resolved(null),
      isUserAccountAvailable: false,
    },
    data: {
      getItem: resolved(null),
      setItem: noop,
      removeItem: noop,
      clear: noop,
    },
  };
  const api = new Proxy(sdk, {
    get(target, name) {
      if (name in target) return target[name];
      if (typeof name !== "string" || name === "then") return undefined;
      return noop;
    },
  });
  window.CrazyGames = { SDK: api };
})();
