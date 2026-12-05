const CACHE_NAME = "cadencea-ai-shell-v49";
const ASSET_VERSION = "49";
const APP_BASE = new URL("./", self.location.href);
const APP_SHELL = [
  "./",
  `./index.html?v=${ASSET_VERSION}`,
  "./get-cadei.html",
  `./style.css?v=${ASSET_VERSION}`,
  `./assistant-boot.js?v=${ASSET_VERSION}`,
  `./script.js?v=${ASSET_VERSION}`,
  `./android-updates.js?v=${ASSET_VERSION}`,
  `./android-capacitor.mjs?v=${ASSET_VERSION}`,
  `./capacitor-core.mjs?v=${ASSET_VERSION}`,
  `./pwa.js?v=${ASSET_VERSION}`,
  "./firebase.js",
  "./manifest.webmanifest",
  "./cadencea-mark.png",
  "./icons/incognito.svg",
  "./fonts/Rowdies-Light.ttf",
  "./fonts/Rowdies-Regular.ttf",
  "./fonts/Rowdies-Bold.ttf",
  "./fonts/OFL.txt",
  "./pwa-icons/cadei-apple-touch-180.png",
  "./pwa-icons/cadei-icon-192.png",
  "./pwa-icons/cadei-icon-512.png",
  "./pwa-icons/cadei-maskable-192.png",
  "./pwa-icons/cadei-maskable-512.png"
].map((path) => new URL(path, APP_BASE).href);
const APP_ROOT_PATH = APP_BASE.pathname;
const APP_INDEX_URL = new URL(`./index.html?v=${ASSET_VERSION}`, APP_BASE).href;
const CACHEABLE_PATHS = new Set(APP_SHELL
  .map((url) => new URL(url).pathname)
  .filter((path) => path !== APP_ROOT_PATH));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) =>
            (key.startsWith("cadencea-ai-shell-") || key.startsWith("cadence-ai-shell-"))
            && key !== CACHE_NAME
          )
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const requestedPath = new URL(request.url).pathname;
        const downloadPath = new URL("./get-cadei.html", APP_BASE).pathname;
        if (requestedPath === downloadPath) {
          return (await cache.match(new URL("./get-cadei.html", APP_BASE).href)) || Response.error();
        }
        return (await cache.match(APP_INDEX_URL)) || Response.error();
      })
    );
    return;
  }

  if (!CACHEABLE_PATHS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request)
      || await cache.match(url.pathname, { ignoreSearch: true });

    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        await cache.put(url.pathname, response.clone());
      }
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});
