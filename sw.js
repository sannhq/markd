// Markd. service worker: offline app + notifications.
//
// Offline: the app page is "network first". Online you always get the newest deploy (so the in-app "Update ready" check keeps working);
// with no signal (or a very slow one) you get the last copy that loaded. Images, icons and the web fonts / libraries it uses are
// kept after their first use and refreshed in the background.

const APP_CACHE = "markd-app-v107";   // only caches named markd-app-* are managed here; "markd-meta" (reminders) and others are left alone
const PRECACHE = ["journal-spines.webp", "journal-cover.webp", "journal-tease.css?v=2", "journal-tease.js?v=2", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "badge-mono.png",
  "icons/apple-touch-icon.png", "a.webp", "b.webp", "c.webp", "d.webp", "e.webp",
  "tarot.html", "F1.webp", "F2.webp", "F3.webp", "F4.webp", "F5.webp", "F6.webp", "F7.webp", "MIRROR1.webp", "SUN1.webp", "TIMB1.webp", "TIMB2.webp", "VE1.webp", "VE2.webp", "VE3.webp", "VE4.webp", "VE5.webp", "VE6.webp", "VE7.webp", "VE8.webp", "back.webp"];
// Libraries the yearly tarot needs, saved at install so it also opens offline. Tailwind sends no CORS headers, so it is kept as an opaque copy.
const TAROT_LIBS = ["https://cdn.tailwindcss.com/", "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"];
const THIRD_PARTY = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com", "unpkg.com"];
const verOf = (res) => (res.headers.get("etag") || "") + "|" + (res.headers.get("last-modified") || "") + "|" + (res.headers.get("content-length") || "");

// Keep a copy of the app page, tagged with the server version it came from (the app reads this tag to know if it is out of date).
// Split files (name?v=...) are listed in index.html. The page copy is saved only after all of them are saved, so offline never gets half an app.
const assetsIn = (html, base) => [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css)\?v=[\w.-]+)"/g)].map((m) => new URL(m[1], base).href);
async function putShell(cache, res) {
  const scope = self.registration.scope, key = new URL(scope).href;
  const html = await res.clone().text(), files = assetsIn(html, scope);
  const old = await cache.match(key), oldFiles = old ? assetsIn(await old.text(), scope) : [];
  await Promise.all(files.map(async (u) => {
    if (await cache.match(u)) return;
    const r = await fetch(u, { cache: "reload" });   // skip the browser HTTP cache so a stale copy is never saved
    if (!r.ok) throw new Error("asset " + u);
    await cache.put(u, r);
  }));
  const h = new Headers(res.headers); h.set("x-markd-ver", verOf(res)); h.delete("content-encoding"); h.delete("content-length");
  await cache.put(key, new Response(res.body, { status: res.status, statusText: res.statusText, headers: h }));
  // keep the current and previous versions, drop older ones
  const keep = new Set([...files, ...oldFiles]);
  for (const q of await cache.keys()) if (q.url.startsWith(scope) && /\.(js|css)\?v=/.test(q.url) && !keep.has(q.url)) await cache.delete(q);
}
async function precache() {
  const cache = await caches.open(APP_CACHE), scope = self.registration.scope;
  await Promise.allSettled([
    ...TAROT_LIBS.map((u) => fetch(u, { mode: u.includes("tailwind") ? "no-cors" : "cors" }).then((res) => { if (res.ok || res.type === "opaque") return cache.put(u, res); })),
    fetch(scope).then((res) => { if (res.ok && res.type === "basic") return putShell(cache, res); }),
    ...PRECACHE.map((f) => fetch(new URL(f, scope).href).then((res) => { if (res.ok && res.type === "basic") return cache.put(new URL(f, scope).href, res); }))
  ]);
}

// A failed precache never blocks the install. Take over right away when this file changes.
self.addEventListener("install", (event) => event.waitUntil(precache().catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter((n) => n.startsWith("markd-app-") && n !== APP_CACHE).map((n) => caches.delete(n)));
  await self.clients.claim();
})()));

async function handleNav(event, scope) {
  const cache = await caches.open(APP_CACHE), key = scope.href;
  const cached = await cache.match(key);
  const net = fetch(event.request).then((res) => {
    if (res && res.ok && res.type === "basic") event.waitUntil(putShell(cache, res.clone()).catch(() => {}));
    // A page can't be answered with a redirected response, so rebuild it as a plain one.
    return res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
  });
  if (!cached) return net;                                   // very first visit: nothing to fall back to
  try {
    const res = await Promise.race([net, new Promise((_, rej) => setTimeout(rej, 7000))]);
    return res.status >= 500 ? cached : res;                 // server trouble: show the saved copy
  } catch (_) {
    event.waitUntil(net.catch(() => {}));                    // offline or too slow: saved copy now, keep refreshing in the background
    return cached;
  }
}
async function staticSwr(event, req) {
  const cache = await caches.open(APP_CACHE), hit = await cache.match(req);
  if (hit && new URL(req.url).searchParams.has("v")) return hit;   // versioned file never changes
  // images and fonts: served straight from the saved copy, and only re-checked once it is a week old (no re-download on every use)
  if (hit && /\.(?:png|jpe?g|webp|svg|ico|gif|woff2?|ttf)$/i.test(new URL(req.url).pathname)) {
    const d = Date.parse(hit.headers.get("date") || "");
    if (d && Date.now() - d < 7 * 864e5) return hit;
  }
  const net = fetch(req).then((res) => { if (res && res.ok && res.type === "basic") cache.put(req, res.clone()).catch(() => {}); return res; });
  if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
  return net;
}
async function thirdParty(event, req) {
  // Re-ask with CORS so the answer is a normal (small, cacheable) response instead of an opaque one.
  const cache = await caches.open(APP_CACHE), hit = await cache.match(req.url);
  const net = fetch(new Request(req.url, { mode: "cors", credentials: "omit" }))
    .then((res) => { if (res && res.ok) cache.put(req.url, res.clone()).catch(() => {}); return res; })
    .catch(() => fetch(req));
  if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
  return net;
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;     // HEAD checks, uploads and media seeking go straight to the network
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  if (url.hostname === "cdn.tailwindcss.com") {
    event.respondWith(caches.open(APP_CACHE).then(async (c) => (await c.match(req.url)) || fetch(req).then((res) => { c.put(req.url, res.clone()).catch(() => {}); return res; })));
    return;
  }
  if (req.mode === "navigate") {
    if (url.origin === scope.origin && url.pathname === scope.pathname + "tarot.html") {   // yearly tarot: network first, saved copy offline
      event.respondWith(caches.open(APP_CACHE).then((c) => fetch(req).then((res) => { if (res.ok) c.put(new URL("tarot.html", scope).href, res.clone()).catch(() => {}); return res; })
        .catch(() => c.match(new URL("tarot.html", scope).href))));
      return;
    }
    if (url.origin === scope.origin && (url.pathname === scope.pathname || url.pathname === scope.pathname + "index.html")) event.respondWith(handleNav(event, scope));
    return;
  }
  if (url.origin === scope.origin) {
    if (!url.pathname.startsWith(scope.pathname) || url.pathname.endsWith("/sw.js")) return;
    if (url.pathname.endsWith(".webmanifest")) return;   // always straight from the network, so Chrome sees the newest share_target / install info
    if (/\.(?:png|jpe?g|webp|svg|ico|gif|woff2?|ttf|css|js|webmanifest)$/i.test(url.pathname)) event.respondWith(staticSwr(event, req));
    return;
  }
  if (THIRD_PARTY.includes(url.hostname)) event.respondWith(thirdParty(event, req));
});

// The app asks which server version its saved copy came from, and can tell a waiting worker to take over.
self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type === "SKIP_WAITING") self.skipWaiting();
  else if (d.type === "markd-get-ver") event.waitUntil((async () => {
    const c = await caches.open(APP_CACHE), r = await c.match(new URL(self.registration.scope).href);
    if (event.source) event.source.postMessage({ type: "markd-ver", v: r ? r.headers.get("x-markd-ver") : null });
  })());
});

// Tap a notification: open Markd., and handle the loan "Mark Returned" button.
// Only look at windows of THIS app (same folder), so the demo on the same domain never gets focused by mistake.
self.addEventListener("notificationclick", (event) => {
  const n = event.notification, d = n.data || {};
  n.close();
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    const wins = all.filter((c) => c.url.startsWith(self.registration.scope));
    const isReturn = event.action === "return" && d.loanKey;
    const tm = d.timer === true ? (event.action === "timer-stop" ? "stop" : "open") : "";   // reading-timer notification
    if (wins.length) {
      const w = wins[0];
      if (isReturn) w.postMessage({ type: "markd-loan-return", loanKey: d.loanKey });
      else if (tm) w.postMessage({ type: tm === "stop" ? "markd-timer-stop" : "markd-timer-open" });
      return w.focus();
    }
    const base = d.url || "./";
    return clients.openWindow(isReturn ? base + "?loanReturn=" + encodeURIComponent(d.loanKey) : tm ? base + "?timer=" + tm : base);
  })());
});

// Reminders while the app is closed (Android Chrome, installed app, Periodic Background Sync).
// The app saves what is due into the "markd-meta" cache; this only reads it. The browser decides when it runs.
const DAY_KEY = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
async function appInView() {
  const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
  return all.some((w) => w.url.startsWith(self.registration.scope) && w.visibilityState === "visible");
}
async function readMeta(c, key) { const r = await c.match(key); return r ? r.json() : null; }
const NOTE_BASE = { icon: "icon.svg", badge: "badge-mono.png", renotify: true, vibrate: [120, 60, 120], data: { url: "./" } };

// Daily "time to read" reminder (set up in Settings -> Reminder).
async function dailyReminder() {
  if (typeof Notification !== "undefined" && Notification.permission !== "granted") return;
  const c = await caches.open("markd-meta");
  const m = await readMeta(c, "/__reminder"); if (!m || !m.on) return;
  const now = new Date(), tk = DAY_KEY(now);
  if (m.last === tk) return;
  const sent = await c.match("/__reminder_sent"); if (sent && (await sent.text()) === tk) return;
  const [h, min] = String(m.time || "20:00").split(":").map(Number);
  if (now < new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min)) return;
  if (m.skip && m.lastRead === tk) return;          // already read today
  if (await appInView()) return;
  await c.put("/__reminder_sent", new Response(tk));
  await self.registration.showNotification(m.title || "Time to read", Object.assign({}, NOTE_BASE, { body: m.body || "Your book is waiting for you.", tag: "markd-daily" }));
}

// "Time to sync" reminder.
async function syncReminder() {
  if (typeof Notification !== "undefined" && Notification.permission !== "granted") return;
  const c = await caches.open("markd-meta");
  const m = await readMeta(c, "/__syncrem"); if (!m || !m.on || Date.now() < m.dueAt) return;
  const s = await c.match("/__syncrem_sent"), last = s ? Number(await s.text()) : 0;
  if (Date.now() - last < 6 * 3600 * 1000) return;
  if (await appInView()) return;
  await c.put("/__syncrem_sent", new Response(String(Date.now())));
  await self.registration.showNotification(m.title, Object.assign({}, NOTE_BASE, { body: m.body, tag: "markd-sync-reminder" }));
}

// Streak-saver: a second nudge at 21:30 when a streak of 3+ days would break today.
// Works from the last snapshot the app saved, even if you have not opened the app today.
const STREAK_COPY = (n) => [
  ["Your " + n + "-day streak ends tonight.", "A few pages is all it takes to keep it alive."],
  [n + " days in a row. Don't stop now.", "Ten minutes with your book saves the streak."],
  ["Streak check: " + n + " days on the line.", "Read a little before midnight and keep it going."]
][n % 3];
function streakAtRisk(m, now) {
  const k = m && m.sk; if (!k || m.streakOn === false) return 0;
  const tk = DAY_KEY(now), y = new Date(now); y.setDate(y.getDate() - 1);
  if (k.day === tk) return !k.readToday && !k.pending && k.cur >= 3 ? k.cur : 0;
  if (k.day === DAY_KEY(y)) return k.readToday && k.cur >= 3 ? k.cur : 0;   // read yesterday, app not opened today
  return 0;
}
async function streakReminder() {
  if (typeof Notification !== "undefined" && Notification.permission !== "granted") return;
  const c = await caches.open("markd-meta");
  const m = await readMeta(c, "/__reminder"); if (!m) return;
  const now = new Date(), tk = DAY_KEY(now);
  if (now.getHours() * 60 + now.getMinutes() < 21 * 60 + 30) return;
  const n = streakAtRisk(m, now); if (!n) return;
  if (m.lastRead === tk) return;
  const sent = await c.match("/__streak_sent"); if (sent && (await sent.text()) === tk) return;
  if (await appInView()) return;
  await c.put("/__streak_sent", new Response(tk));
  const t = STREAK_COPY(n);
  await self.registration.showNotification(t[0], Object.assign({}, NOTE_BASE, { body: t[1], tag: "markd-streak" }));
}

// App icon badge: loans due within a day (or overdue up to 14 days), plus 1 for a streak at risk after 21:30.
async function updateBadge() {
  if (!self.navigator || !self.navigator.setAppBadge) return;
  if (await appInView()) return;                       // the app manages the badge while it is open
  const c = await caches.open("markd-meta");
  const m = await readMeta(c, "/__reminder"); if (!m) return;
  const now = new Date(), t0 = new Date(DAY_KEY(now) + "T00:00:00");
  let n = 0;
  if (m.loanOn !== false) for (const d of m.loanDue || []) { const diff = Math.round((new Date(d + "T00:00:00") - t0) / 864e5); if (diff <= 1 && diff >= -14) n++; }
  if (now.getHours() * 60 + now.getMinutes() >= 21 * 60 + 30 && streakAtRisk(m, now)) n++;
  if (n > 0) await self.navigator.setAppBadge(n); else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
}

// Pass ending soon: one notification when 7 days or less are left on a 1-Year Pass (once per expiry date).
// The app writes {on, exp} into "markd-meta" under /__pass; this only reads it, and stays quiet while the app is open.
async function passReminder() {
  if (typeof Notification !== "undefined" && Notification.permission !== "granted") return;
  const c = await caches.open("markd-meta");
  const m = await readMeta(c, "/__pass"); if (!m || !m.on || !m.exp) return;
  const left = m.exp - Date.now(); if (left <= 0 || left > 7 * 864e5) return;
  const sent = await c.match("/__pass_sent"); if (sent && (await sent.text()) === String(m.exp)) return;
  if (await appInView()) return;
  await c.put("/__pass_sent", new Response(String(m.exp)));
  const d = Math.ceil(left / 864e5);
  await self.registration.showNotification("Your pass ends soon", Object.assign({}, NOTE_BASE, { body: "Your 1-Year Pass ends in " + d + " day" + (d === 1 ? "" : "s") + ". Renew to keep logging, or download a backup first.", tag: "markd-pass" }));
}

async function reminderTick() {
  try { await dailyReminder(); } catch (_) {}
  try { await streakReminder(); } catch (_) {}
  try { await passReminder(); } catch (_) {}
  try { await updateBadge(); } catch (_) {}
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "markd-reminder") event.waitUntil(reminderTick());
  else if (event.tag === "markd-sync-reminder") event.waitUntil(syncReminder().catch(() => {}));
  else if (event.tag === "markd-pass") event.waitUntil(passReminder().catch(() => {}));
});
