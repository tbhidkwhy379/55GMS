(function freshApiRequests() {
  const nativeFetch = window.fetch;
  if (typeof nativeFetch !== "function") return;
  const shared = /^\/api\/(music|autocomplete)(\/|$)/;
  let count = 0;

  window.fetch = function (input, init) {
    let ours = false;
    try {
      const method = String((init && init.method) || "GET").toUpperCase();
      if (typeof input === "string" || input instanceof URL) {
        const url = new URL(input, location.href);
        ours =
          url.origin === location.origin && url.pathname.startsWith("/api/");
        if (
          ours &&
          (method === "GET" || method === "HEAD") &&
          !shared.test(url.pathname)
        ) {
          url.searchParams.set(
            "_",
            Date.now().toString(36) + (count++).toString(36),
          );
          input = url.href;
          init = Object.assign({}, init, { cache: "no-store" });
        }
      }
    } catch (error) {
      // Anything unexpected goes through untouched.
    }
    return nativeFetch.call(window, input, init);
  };
})();

(function applySavedTheme() {
  const allowedThemes = new Set([
    "blue",
    "legacy",
    "midnight",
    "forest",
    "sunset",
    "contrast",
  ]);
  const savedTheme = localStorage.getItem("siteTheme") || "legacy";
  const theme =
    savedTheme === "classic"
      ? "legacy"
      : allowedThemes.has(savedTheme)
        ? savedTheme
        : "legacy";
  document.documentElement.dataset.theme = theme;
})();

var tab = localStorage.getItem("tab");
if (tab) {
  try {
    var tabData = JSON.parse(tab);
  } catch {
    var tabData = {};
  }
} else {
  var tabData = {};
}

if (tabData.title) {
  document.title = tabData.title;
}

document.addEventListener("DOMContentLoaded", function () {
  if (tabData.icon) {
    var iconLink = document.querySelector('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = tabData.icon;
    }
  }
});

var panicKey = localStorage.getItem("panicKey") || "`";
var panicLink = localStorage.getItem("PanicLink") || "https://google.com";

document.addEventListener("keydown", function (e) {
  if (
    localStorage.getItem("gms-panic-enabled") !== "false" &&
    e.key === panicKey
  ) {
    window.top.location.href = panicLink;
  }
});

var blankerCheck = localStorage.getItem("aboutBlank");
if (blankerCheck === "true") {
  let inFrame;
  try {
    inFrame = window !== top;
  } catch (e) {
    inFrame = true;
  }
  if (!inFrame && !navigator.userAgent.includes("Firefox")) {
    const popup = open("about:blank", "_blank");
    if (!popup || popup.closed) {
      alert("Please allow popups and redirects for about:blank mode to work.");
    } else {
      popup.document.title = "My Drive - Google Drive";
      const link = popup.document.createElement("link");
      link.rel = "icon";
      link.href =
        "https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_32dp.png";
      popup.document.head.appendChild(link);
      const iframe = popup.document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.top =
        iframe.style.bottom =
        iframe.style.left =
        iframe.style.right =
          "0";
      iframe.style.width = iframe.style.height = "100%";
      iframe.style.margin = "0";
      iframe.style.border = iframe.style.outline = "none";
      iframe.src = location.href;
      popup.document.body.appendChild(iframe);
      location.replace("https://www.google.com");
    }
  }
}

function formatTime(date) {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
