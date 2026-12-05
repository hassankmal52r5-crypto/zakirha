const PREFIX = "zakirha-";
const CACHE = PREFIX + "v1";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "icon.svg"];
const LIBS = [
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js",
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js",
  "https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js",
  "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js",
];
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ASSETS.map((a) => new Request(a, { cache: "reload" })));
    await Promise.all(LIBS.map((u) => c.add(new Request(u, { mode: "cors" })).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  // delete ONLY this app's old caches; sibling apps share this origin
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith(PREFIX)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// cache first (always opens from cache, even offline); refresh in background when online
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const same = url.origin === self.location.origin;
  const cdn = url.hostname === "cdn.jsdelivr.net";
  if (!same && !cdn) return;
  if (same && !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (cdn) {
      const hit0 = await c.match(e.request);
      if (hit0) return hit0;
      const r0 = await fetch(e.request).catch(() => null);
      if (r0 && r0.ok) c.put(e.request, r0.clone());
      return r0 || Response.error();
    }
    try {
      const res = await fetch(e.request, { cache: "no-store" });
      if (res && res.ok) c.put(e.request, res.clone());
      return inj(res, e.request);
    } catch (err) {
      const hit = (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" ? await c.match("index.html") : null);
      if (hit) return inj(hit, e.request);
      return new Response("offline", { status: 503, headers: { "content-type": "text/plain" } });
    }
  })());
});
function inj(res, req) {
  if (!res || !res.ok || req.mode !== "navigate") return Promise.resolve(res);
  var ct = res.headers.get("content-type") || "";
  if (ct.indexOf("text/html") < 0) return Promise.resolve(res);
  return res.clone().text().then(function (t) {
    if (t.indexOf("hk-credit") < 0) {
      var c = '<div id="hk-credit" style="position:fixed;bottom:3px;left:0;right:0;text-align:center;font-size:10px;font-family:system-ui,sans-serif;opacity:.45;pointer-events:none;z-index:99999;direction:ltr;line-height:1.4">Designed by R.t:Hassan kmal</div>', i = t.lastIndexOf("</body>");
      t = i < 0 ? t + c : t.slice(0, i) + c + t.slice(i);
    }
    return new Response(t, { status: res.status, statusText: res.statusText, headers: { "content-type": ct } });
  });
}
