const installButton = document.getElementById("installAppButton");
const installHelp = document.getElementById("installAppHelp");
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches
  || window.navigator.standalone === true;
let installPrompt = null;

if (window.Capacitor?.getPlatform?.() === "android") {
  document.documentElement.classList.add("capacitor-android");
}

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js", {
      scope: "./",
      updateViaCache: "none"
    })
      .then((registration) => registration.update())
      .catch(() => console.warn("Offline app shell could not be enabled."));
  }, {once: true});
}

if (!isStandalone && isIos && installHelp) {
  installHelp.hidden = false;
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  if (installButton) installButton.hidden = false;
});

installButton?.addEventListener("click", async () => {
  if (!installPrompt) return;
  try {
    await installPrompt.prompt();
    await installPrompt.userChoice;
  } finally {
    installPrompt = null;
    installButton.hidden = true;
  }
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  if (installButton) installButton.hidden = true;
  if (installHelp) installHelp.hidden = true;
});
