/*
 * Service worker RestauManager.
 * Coquille hors ligne : navigations en réseau d'abord, actifs immuables de
 * Next en cache d'abord. Aucune donnée métier n'est mise en cache ici : elle
 * vit déjà dans localStorage / IndexedDB sur l'appareil.
 *
 * Incrémenter VERSION à chaque changement de stratégie pour purger les caches.
 */
const VERSION = "v1";
const SHELL_CACHE = `restaumanager-shell-${VERSION}`;
const ASSET_CACHE = `restaumanager-assets-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_ASSETS = 120;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        cache.addAll([
          OFFLINE_URL,
          "/manifest.webmanifest",
          "/icon-192x192.png",
          "/icon-512x512.png",
        ]),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheableAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/_next/image") ||
    pathname.startsWith("/images/") ||
    /\.(?:css|js|png|jpe?g|webp|avif|svg|ico|woff2?)$/.test(pathname)
  );
}

async function trimAssets(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ASSETS) {
    return;
  }
  await Promise.all(
    keys.slice(0, keys.length - MAX_ASSETS).map((key) => cache.delete(key)),
  );
}

async function handleNavigation(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    const offline = await caches.match(OFFLINE_URL);
    return offline ?? Response.error();
  }
}

async function handleAsset(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(ASSET_CACHE);
    await cache.put(request, response.clone());
    await trimAssets(cache);
  }
  return response;
}

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (isCacheableAsset(url.pathname)) {
    event.respondWith(handleAsset(request));
  }
});
