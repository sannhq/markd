// Markd. service worker. Notifications only: the app itself is not cached here.

// Take over right away when this file changes.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Tap a notification: open Markd., and handle the loan "Mark Returned" button.
// Only look at windows of THIS app (same folder), so the demo on the same domain never gets focused by mistake.
self.addEventListener("notificationclick", (event) => {
  const n = event.notification, d = n.data || {};
  n.close();
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    const wins = all.filter((c) => c.url.startsWith(self.registration.scope));
    const isReturn = event.action === "return" && d.loanKey;
    if (wins.length) {
      const w = wins[0];
      if (isReturn) w.postMessage({ type: "markd-loan-return", loanKey: d.loanKey });
      return w.focus();
    }
    const base = d.url || "./";
    return clients.openWindow(isReturn ? base + "?loanReturn=" + encodeURIComponent(d.loanKey) : base);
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

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "markd-reminder") event.waitUntil(dailyReminder().catch(() => {}));
  else if (event.tag === "markd-sync-reminder") event.waitUntil(syncReminder().catch(() => {}));
});
