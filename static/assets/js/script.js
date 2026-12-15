function script(text) {
  console.log(
    "%cScript Injection",
    "color: cyan; font-weight: 600; background: black; padding: 0 5px; border-radius: 5px",
    text,
  );
}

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

// ====================================
// ANALYTICS
// ====================================
const newScript = document.createElement("script");
newScript.setAttribute(
  "src",
  "https://www.googletagmanager.com/gtag/js?id=G-N0LG27M8L8",
);
function botSignals() {
  const ua = navigator.userAgent || "";
  let automation = "none";
  if (navigator.webdriver) automation = "webdriver";
  else if (
    /headless|phantomjs|puppeteer|playwright|selenium|bot|crawl|spider/i.test(
      ua,
    )
  )
    automation = "bot_ua";
  else if (!navigator.languages || !navigator.languages.length)
    automation = "no_languages";
  let framed = "no";
  try {
    if (window.top !== window.self) framed = "yes";
  } catch {
    framed = "yes";
  }
  return { automation, framed };
}
const inlinegascript = document.createElement("script");
inlinegascript.innerHTML = `window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-N0LG27M8L8', ${JSON.stringify(botSignals())});`;
document.head.append(newScript, inlinegascript);
script("Injected script 1/2");

// One "game_play" event per game opened, so Google Analytics can rank games by
// name. Game pages send it on load; games.js sends it for proxied games.
function trackGamePlay(name, type) {
  const gameName = String(name || "").trim();
  if (!gameName || typeof gtag !== "function") return;
  gtag("event", "game_play", {
    game_name: gameName.slice(0, 100),
    game_type: type,
  });
}

if (location.pathname.startsWith("/misc/play/")) {
  document.addEventListener("DOMContentLoaded", () => {
    const title = document.querySelector("#gameframe .titletext");
    if (title) trackGamePlay(title.textContent, "hosted");
  });
}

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
  // Set the Tab icon if saved tab data is there
  if (tabData.icon) {
    var iconLink = document.querySelector('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = tabData.icon;
    } else {
      console.warn('No link element with rel="icon" found');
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

// Notification functions
function formatTime(date) {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
