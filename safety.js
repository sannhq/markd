/* Markd. v1.4.2 - Device & Safety
   1) error log (last 30) + "Copy debug info"   2) ask the browser to keep our data   3) Lite mode   4) local library snapshots
   Plain script, loaded before app.js. It never touches app.js internals: it reads/writes the same IndexedDB record the app already saves to. */
(function () {
  "use strict";
  var LS = function (k, v) {
    try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; }
    return null;
  };

  /* ---------- 1. error log ---------- */
  var ELK = "markd_errlog", EMAX = 30;
  function logErr(kind, msg, where) {
    try {
      var a = JSON.parse(LS(ELK) || "[]"), m = String(msg).slice(0, 300), last = a[a.length - 1];
      if (last && last.m === m && last.k === kind) { last.n = (last.n || 1) + 1; last.t = Date.now(); }
      else a.push({ t: Date.now(), k: kind, m: m, w: where ? String(where).slice(0, 160) : "" });
      if (a.length > EMAX) a = a.slice(-EMAX);
      LS(ELK, JSON.stringify(a));
    } catch (e) { /* logging must never throw */ }
  }
  window.addEventListener("error", function (ev) {
    var m = ev && ev.message || "";
    if (/ResizeObserver loop/i.test(m)) return;
    logErr("error", m || "error", ev && ev.filename ? (String(ev.filename).split("/").pop() + ":" + ev.lineno + ":" + ev.colno) : "");
  });
  window.addEventListener("unhandledrejection", function (ev) {
    var r = ev && ev.reason; logErr("promise", r && r.message ? r.message : String(r));
  });
  try {
    var ce = console.error;
    console.error = function () {
      try { logErr("console", Array.prototype.map.call(arguments, function (x) { return x && x.message ? x.message : (typeof x === "object" ? "[object]" : String(x)); }).join(" ")); } catch (e) {}
      return ce.apply(console, arguments);
    };
  } catch (e) {}

  /* ---------- 2. ask the browser to keep our data ---------- */
  function askPersist() {
    try {
      if (navigator.storage && navigator.storage.persist && navigator.storage.persisted)
        navigator.storage.persisted().then(function (p) { if (!p) return navigator.storage.persist(); }).catch(function () {});
    } catch (e) {}
  }
  var persistArmed = false;
  document.addEventListener("pointerdown", function () { if (persistArmed) return; persistArmed = true; setTimeout(askPersist, 2500); }, { once: true, passive: true });

  /* ---------- 3. Lite mode ---------- */
  function liteSetting() { var v = LS("markd_lite"); return v === "on" || v === "off" ? v : "auto"; }
  function autoLow() { var m = navigator.deviceMemory, c = navigator.hardwareConcurrency; return !!((m && m <= 2) || (c && c <= 4)); }
  function liteActive() { var v = liteSetting(); return v === "on" || (v === "auto" && autoLow()); }
  function applyLite() { document.documentElement.classList.toggle("mk-lite", liteActive()); }
  applyLite();

  /* ---------- 4. local snapshots ---------- */
  var GDB = "markd_c_guest", GST = "kv", GREC = "library", GLS = "markd_c_guest_library_state";
  var SDB = "markd_c_snap", SST = "s", SMETA = "markd_snap_meta", SKEEP = 5, DAY = 20 * 3600 * 1000;

  function fromLS(done) {
    try { var v = JSON.parse(LS(GLS) || "null"); done(v && Array.isArray(v.booksData) ? v : null); } catch (e) { done(null); }
  }
  function readLibrary() {
    return new Promise(function (res) {
      try {
        var rq = indexedDB.open(GDB);
        rq.onupgradeneeded = function () { try { rq.transaction.abort(); } catch (e) {} };   /* db did not exist yet: never create it here */
        rq.onerror = function () { fromLS(res); };
        rq.onsuccess = function () {
          var db = rq.result;
          try {
            if (!db.objectStoreNames.contains(GST)) { db.close(); return fromLS(res); }
            var g = db.transaction(GST, "readonly").objectStore(GST).get(GREC);
            g.onsuccess = function () { db.close(); var v = g.result; if (v && Array.isArray(v.booksData)) res(v); else fromLS(res); };
            g.onerror = function () { db.close(); fromLS(res); };
          } catch (e) { try { db.close(); } catch (_) {} fromLS(res); }
        };
      } catch (e) { fromLS(res); }
    });
  }
  function writeLibrary(data) {
    return new Promise(function (res, rej) {
      var viaLS = function () { try { localStorage.setItem(GLS, JSON.stringify(data)); res(); } catch (e) { rej(e); } };
      try {
        var rq = indexedDB.open(GDB);
        rq.onupgradeneeded = function () { try { rq.transaction.abort(); } catch (e) {} };
        rq.onerror = viaLS;
        rq.onsuccess = function () {
          var db = rq.result;
          try {
            if (!db.objectStoreNames.contains(GST)) { db.close(); return viaLS(); }
            var tx = db.transaction(GST, "readwrite"); tx.objectStore(GST).put(data, GREC);
            tx.oncomplete = function () { db.close(); LS(GLS, null); res(); };   /* drop the older localStorage copy so it can't win */
            tx.onerror = tx.onabort = function () { db.close(); rej(tx.error || new Error("write failed")); };
          } catch (e) { try { db.close(); } catch (_) {} rej(e); }
        };
      } catch (e) { viaLS(); }
    });
  }
  function snapDb() {
    return new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open(SDB, 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore(SST, { keyPath: "t" }); };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { rej(rq.error); };
      } catch (e) { rej(e); }
    });
  }
  function metas() { try { var a = JSON.parse(LS(SMETA) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function putSnap(lib, label) {
    if (!lib || !lib.booksData || !lib.booksData.length) return Promise.resolve(false);   /* never store (or rotate good copies out for) an empty library */
    var t = Date.now(), bytes = 0;
    try { bytes = JSON.stringify(lib).length; } catch (e) {}
    return snapDb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(SST, "readwrite"), st = tx.objectStore(SST);
        st.put({ t: t, data: lib });
        var all = metas(); all.push({ t: t, label: label, n: lib.booksData.length, bytes: bytes });
        all.sort(function (a, b) { return b.t - a.t; });
        var drop = all.slice(SKEEP); all = all.slice(0, SKEEP);
        drop.forEach(function (d) { st.delete(d.t); });
        tx.oncomplete = function () { db.close(); LS(SMETA, JSON.stringify(all)); res(true); };
        tx.onerror = tx.onabort = function () { db.close(); rej(tx.error); };
      });
    });
  }
  function getSnap(t) {
    return snapDb().then(function (db) {
      return new Promise(function (res, rej) {
        var g = db.transaction(SST, "readonly").objectStore(SST).get(t);
        g.onsuccess = function () { db.close(); res(g.result); };
        g.onerror = function () { db.close(); rej(g.error); };
      });
    });
  }
  function restoreSnap(t) {
    return getSnap(t).then(function (rec) {
      if (!rec || !rec.data || !Array.isArray(rec.data.booksData)) throw new Error("copy not found");
      return readLibrary().then(function (cur) { return putSnap(cur, "Before restore").catch(function () {}); }).then(function () {
        var d = rec.data; d.updatedAt = Date.now();   /* newest wins when the app picks which copy to load */
        return writeLibrary(d);
      });
    });
  }
  function buildToken() {
    try { return [].map.call(document.querySelectorAll('script[src*="?v="],link[href*="?v="]'), function (n) { return n.getAttribute("src") || n.getAttribute("href"); }).join("|"); } catch (e) { return ""; }
  }
  /* start reading right away so the copy is taken before the app can change anything on load */
  var earlyLib = readLibrary();
  function maybeSnap() {
    earlyLib.then(function (lib) {
      if (!lib || !lib.booksData || !lib.booksData.length) return;
      var tok = buildToken(), lastTok = LS("markd_snap_build"), last = +LS("markd_snap_t") || 0, label = null;
      if (lastTok === null) label = "First copy"; else if (tok && tok !== lastTok) label = "Before update"; else if (Date.now() - last > DAY) label = "Daily copy";
      if (!label) return;
      putSnap(lib, label).then(function (ok) { if (ok) { LS("markd_snap_t", String(Date.now())); LS("markd_snap_build", tok); } }).catch(function (e) { logErr("snapshot", e && e.message || "snapshot failed"); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(maybeSnap, 1500); }); else setTimeout(maybeSnap, 1500);

  /* ---------- debug report ---------- */
  function fmtB(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function debugText() {
    var est = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().catch(function () { return null; }) : Promise.resolve(null);
    var per = navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([est, per]).then(function (r) {
      var e = r[0], p = r[1], ver = document.querySelector(".mp-ver"), L = [];
      L.push("Markd. debug info");
      L.push("time: " + new Date().toISOString());
      L.push("app: " + (ver ? ver.textContent.trim() : "?") + " | build: " + buildToken());
      L.push("ua: " + navigator.userAgent);
      L.push("screen: " + screen.width + "x" + screen.height + " @" + (window.devicePixelRatio || 1) + " | viewport " + innerWidth + "x" + innerHeight);
      L.push("memory: " + (navigator.deviceMemory || "?") + " GB | cores: " + (navigator.hardwareConcurrency || "?"));
      L.push("lite: " + liteSetting() + " (active: " + liteActive() + ")");
      L.push("online: " + navigator.onLine + " | installed: " + (matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) + " | sw: " + (navigator.serviceWorker && navigator.serviceWorker.controller ? "active" : "none"));
      L.push("storage: " + (e ? fmtB(e.usage || 0) + " used of " + fmtB(e.quota || 0) : "?") + " | persistent: " + p);
      L.push("local copies: " + metas().length);
      var log = []; try { log = JSON.parse(LS(ELK) || "[]"); } catch (x) {}
      L.push("errors (" + log.length + "):");
      log.forEach(function (x) { L.push("  " + new Date(x.t).toISOString() + " [" + x.k + "]" + (x.n > 1 ? " x" + x.n : "") + " " + x.m + (x.w ? " @" + x.w : "")); });
      return L.join("\n");
    });
  }
  function copyText(txt) {
    return new Promise(function (res, rej) {
      var fb = function () {
        try {
          var ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-999px;top:0;opacity:0";
          document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length); var ok = document.execCommand("copy"); ta.remove(); ok ? res() : rej();
        } catch (e) { rej(e); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(res, fb); else fb();
    });
  }

  /* ---------- Settings page ---------- */
  function when(t) { try { return new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return String(t); } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pills() {
    var cur = liteSetting();
    return ["auto", "on", "off"].map(function (v) {
      return '<button type="button" class="sf-pill' + (cur === v ? " on" : "") + '" data-sf="lite" data-v="' + v + '" aria-pressed="' + (cur === v) + '">' + (v === "auto" ? "Auto" : v === "on" ? "On" : "Off") + "</button>";
    }).join("");
  }
  function liteNote() { var v = liteSetting(); return v === "auto" ? (autoLow() ? "Auto: on for this phone." : "Auto: off for this phone.") : (v === "on" ? "Lite mode is on." : "Lite mode is off."); }
  window.mkSafetyPage = function () {
    setTimeout(fill, 0);
    return '<div id="sf-root"><h2 class="mp-set-h">Device &amp; Safety</h2>' +
      '<p class="mp-subline">Keep Markd. smooth on slower phones, and safe if something goes wrong.</p>' +
      '<div class="mp-glass sf-card"><b>Lite mode</b><small>Turns off small looping animations and soft shadows so scrolling and dragging stay smooth on slower phones.</small><div class="sf-pills" id="sf-pills">' + pills() + '</div><small id="sf-lite-note">' + liteNote() + "</small></div>" +
      '<div class="mp-glass sf-card"><b>Copies on this device</b><small>Markd. keeps your last few copies of your library here: one a day, and one right before an update. Restoring replaces what is in the app now (a copy of it is saved first). If Google Drive sync is on, the restored version may sync to Drive too.</small><div id="sf-snaps"></div><button type="button" class="sf-btn" data-sf="snapnow">Save a copy now</button><small id="sf-snap-note"></small></div>' +
      '<div class="mp-glass sf-card"><b>Storage</b><small id="sf-store">Checking…</small></div>' +
      '<div class="mp-glass sf-card"><b>Problem report</b><small>If something looks wrong, copy this and send it to the developer. It lists recent errors and your phone type. It does not include your library.</small><div class="sf-row"><button type="button" class="sf-btn" data-sf="copy">Copy debug info</button><button type="button" class="sf-btn ghost" data-sf="clearlog">Clear log</button></div><small id="sf-copy-note"></small></div></div>';
  };
  function $(id) { return document.getElementById(id); }
  function fill() {
    var box = $("sf-snaps"); if (!box) return;
    var a = metas();
    box.innerHTML = a.length ? a.map(function (m) {
      return '<div class="sf-snap"><span><b>' + esc(m.label) + "</b><small>" + esc(when(m.t)) + " · " + (m.n | 0) + " books · " + fmtB(m.bytes || 0) + '</small></span><button type="button" class="sf-btn ghost" data-sf="restore" data-t="' + (+m.t) + '">Restore</button></div>';
    }).join("") : '<small class="sf-empty">No copies yet. The first one is saved the next time Markd. opens with books in it.</small>';
    var st = $("sf-store");
    if (st) {
      var e = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().catch(function () { return null; }) : Promise.resolve(null);
      var p = navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(function () { return null; }) : Promise.resolve(null);
      Promise.all([e, p]).then(function (r) {
        var t = r[0] ? fmtB(r[0].usage || 0) + " used on this device." : "Storage size unavailable.";
        t += r[1] === true ? " Your browser has agreed to keep Markd.'s data." : r[1] === false ? " Your browser may clear Markd.'s data if the phone runs low on space. Installing Markd. to your Home Screen helps, and so does an occasional backup." : "";
        var s2 = $("sf-store"); if (s2) s2.textContent = t;
      });
    }
  }
  var armed = null;
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-sf]"); if (!b) return;
    var act = b.dataset.sf;
    if (act === "lite") {
      LS("markd_lite", b.dataset.v); applyLite();
      var p = $("sf-pills"), n = $("sf-lite-note"); if (p) p.innerHTML = pills(); if (n) n.textContent = liteNote();
    } else if (act === "snapnow") {
      var note = $("sf-snap-note"); if (note) note.textContent = "Saving…";
      readLibrary().then(function (lib) {
        if (!lib || !lib.booksData || !lib.booksData.length) { if ($("sf-snap-note")) $("sf-snap-note").textContent = "Nothing to copy yet. Add a book first."; return; }
        return putSnap(lib, "Saved by you").then(function () { LS("markd_snap_t", String(Date.now())); fill(); if ($("sf-snap-note")) $("sf-snap-note").textContent = "Saved."; });
      }).catch(function () { if ($("sf-snap-note")) $("sf-snap-note").textContent = "Couldn't save a copy (storage full?)."; });
    } else if (act === "restore") {
      if (armed !== b) {
        if (armed) { armed.textContent = "Restore"; armed.classList.remove("warn"); }
        armed = b; b.textContent = "Tap again to restore"; b.classList.add("warn");
        var on = false; try { on = !!JSON.parse(LS("mkas_state") || "{}").on; } catch (e) {}
        if (on && $("sf-snap-note")) $("sf-snap-note").textContent = "Auto Sync is on. This will change your library on all devices, and books added after this copy will be removed.";
        setTimeout(function () { if (armed === b) { b.textContent = "Restore"; b.classList.remove("warn"); armed = null; } }, 4000);
        return;
      }
      armed = null; b.textContent = "Restoring…"; b.disabled = true;
      restoreSnap(+b.dataset.t).then(function () { location.reload(); }).catch(function (e) {
        logErr("restore", e && e.message || "restore failed"); b.disabled = false; b.textContent = "Restore"; b.classList.remove("warn");
        var n = $("sf-snap-note"); if (n) n.textContent = "Couldn't restore that copy. Nothing was changed.";
      });
    } else if (act === "copy") {
      debugText().then(copyText).then(function () { var n = $("sf-copy-note"); if (n) n.textContent = "Copied. Paste it into the chat."; })
        .catch(function () { var n = $("sf-copy-note"); if (n) n.textContent = "Couldn't copy. Try again."; });
    } else if (act === "clearlog") {
      LS(ELK, null); var n = $("sf-copy-note"); if (n) n.textContent = "Log cleared.";
    }
  });

  window.mkSafety = { logErr: logErr, readLibrary: readLibrary, putSnap: putSnap, restoreSnap: restoreSnap, metas: metas, debugText: debugText, applyLite: applyLite };
})();
