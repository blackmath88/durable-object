const version = "body-local-development";
const files = [
  "/",
  "/index.html",
  "/lab.html",
  "/story.html",
  "/style.css",
  "/living.css",
  "/prototype/index.html",
  ...["atlas", "north-star", "catalogue"].map(
    (x) => "/design/" + x + "/index.html",
  ),
  ...[
    "app",
    "entry",
    "learn",
    "atlas",
    "body",
    "draw",
    "engine",
    "inspector",
    "lessons",
    "living",
    "scenarios",
    "world",
  ].map((x) => "/src/" + x + ".js"),
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await Promise.all(
        files.map(async (file) => {
          const r = await fetch(file, { cache: "reload" });
          if (!r.ok) throw Error(file);
          // Pages canonicalises HTML paths. Store an unredirected copy for offline navigation.
          await cache.put(
            file,
            new Response(await r.arrayBuffer(), {
              headers: { "Content-Type": r.headers.get("Content-Type") },
            }),
          );
        }),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("body-") && key !== version)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== "GET") return;
  const path = url.pathname;
  const file = files.find(
    (x) =>
      x === path ||
      x.replace(/index\.html$/, "").replace(/\.html$/, "") === path,
  );
  if (file)
    e.respondWith(
      caches
        .open(version)
        .then(async (cache) => (await cache.match(file)) || fetch(e.request)),
    );
});
