const SHELL_CACHE = "speaq-shell-v5";
const TTS_CACHE = "speaq-tts-v1";
const MAX_TTS_ENTRIES = 250;
const MAX_SHELL_ENTRIES = 120;
const KEEP_CACHES = new Set([SHELL_CACHE, TTS_CACHE]);

const PRECACHE_URLS = [
  "/",
  "/manifest.webmanifest",
  "/icons/favicon.svg",
  "/icons/apple-touch-icon-180.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
];

const DEFAULT_TTS_VOICE = {
  shami: "Kore",
  algerian: "Puck",
  german: "Charon",
  bulgarian: "Aoede",
  lithuanian: "Leda",
};

function normalizeTtsText(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

function buildTtsCacheUrl(body) {
  if (!body || typeof body !== "object") return null;
  const dialectId = body.dialectId;
  if (
    typeof dialectId !== "string" ||
    !Object.prototype.hasOwnProperty.call(DEFAULT_TTS_VOICE, dialectId)
  ) {
    return null;
  }
  const normalized = normalizeTtsText(body.textArabic);
  if (!normalized) return null;
  const voiceName =
    typeof body.voiceName === "string" && body.voiceName.trim().length > 0
      ? body.voiceName.trim()
      : DEFAULT_TTS_VOICE[dialectId];
  const key = `${dialectId}|${voiceName}|${normalized}`;
  return new URL(`/__tts_cache__/${encodeURIComponent(key)}`, self.location.origin).href;
}

async function trimTtsCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_TTS_ENTRIES) return;
  const overflow = keys.length - MAX_TTS_ENTRIES;
  for (let i = 0; i < overflow; i++) {
    await cache.delete(keys[i]);
  }
}

async function trimShellCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_SHELL_ENTRIES) return;
  const precacheSet = new Set(
    PRECACHE_URLS.map((path) => new URL(path, self.location.origin).href)
  );
  let overflow = keys.length - MAX_SHELL_ENTRIES;
  for (let i = 0; i < keys.length && overflow > 0; i++) {
    if (precacheSet.has(keys[i].url)) continue;
    await cache.delete(keys[i]);
    overflow -= 1;
  }
}

function offlineJsonResponse() {
  return new Response(JSON.stringify({ error: "Offline" }), {
    status: 503,
    statusText: "Offline",
    headers: { "Content-Type": "application/json" },
  });
}

async function handleTtsRequest(request) {
  let cacheUrl = null;
  try {
    const body = await request.clone().json();
    cacheUrl = buildTtsCacheUrl(body);
  } catch {
    try {
      return await fetch(request);
    } catch {
      return offlineJsonResponse();
    }
  }

  if (!cacheUrl) {
    try {
      return await fetch(request);
    } catch {
      return offlineJsonResponse();
    }
  }

  const cacheKeyReq = new Request(cacheUrl, { method: "GET" });
  let cache = null;
  try {
    cache = await caches.open(TTS_CACHE);
    const cached = await cache.match(cacheKeyReq);
    if (cached) {
      return cached;
    }
  } catch {
    // Proceed to network fetch if Cache Storage is unavailable.
  }

  let response;
  try {
    response = await fetch(request);
  } catch {
    return offlineJsonResponse();
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (cache && response.status === 200 && contentType.startsWith("audio/")) {
    try {
      await cache.put(cacheKeyReq, response.clone());
      await trimTtsCache(cache);
    } catch {
      // Best-effort cache write; always return the live audio response.
    }
  }
  return response;
}

function staleWhileRevalidate(request) {
  return caches.open(SHELL_CACHE).then((cache) =>
    cache.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res.ok && res.type !== "opaque") {
            cache
              .put(request, res.clone())
              .then(() => trimShellCache(cache))
              .catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached || new Response("Offline", { status: 503, statusText: "Offline" }));
      return cached || networkFetch;
    })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !KEEP_CACHES.has(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (!event.data || typeof event.data !== "object") return;
  if (event.data.type === "CLEAR_TTS_CACHE") {
    event.waitUntil(caches.delete(TTS_CACHE));
  } else if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (
    request.method === "POST" &&
    url.origin === self.location.origin &&
    url.pathname === "/api/ai/tts"
  ) {
    event.respondWith(handleTtsRequest(request));
    return;
  }

  if (request.method !== "GET") return;

  if (
    url.hostname === "fonts.gstatic.com" ||
    url.hostname === "fonts.googleapis.com"
  ) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected && url.pathname === "/") {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put("/", copy));
          }
          return res;
        })
        .catch(
          async () =>
            (await caches.match(request)) ||
            (await caches.match("/")) ||
            new Response("Offline", { status: 503 })
        )
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
