/* Markd. v1.4.3 - Feature Tour (on demand, from Settings > Feature Tour).
   A list of short topics (3-4 stops each). Pick one, learn it in about 30 seconds, come back to the list.
   Separate from the welcome tour; reuses its look (.mkt / .mkt-hole / .mkt-tip) and adds an arrow, Back and a progress count.
   A stop whose target is not on screen (for example a rail-only item on a phone) is skipped on its own. */
(function () {
  "use strict";
  var $ = function (q) { return document.querySelector(q); };
  var tap = function (q) { var e = $(q); if (e) e.click(); };
  var seen = function (q) {
    var r = null;
    q.split(", ").some(function (s) { var e = $(s); if (e) { var b = e.getBoundingClientRect(); if (b.width > 0 && b.height > 0) { r = e; return true; } } return false; });
    return r;
  };
  var settingsOpen = function () { var v = $("#mp-settings-view"); return !!(v && v.style.display === "flex"); };
  var homeOpen = function () { var v = $("#home-view"); return !!(v && v.style.display === "flex"); };
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };

  /* ---- where to be before looking for the target ---- */
  function home() {
    if (settingsOpen()) history.back();
    if (!homeOpen() || settingsOpen()) setTimeout(function () { tap('[data-dock="home"]'); }, 150);
  }
  function dock(name) { return function () { var so = settingsOpen(); if (so) history.back(); setTimeout(function () { tap('[data-dock="' + name + '"]'); }, so ? 150 : 0); }; }
  function mypage() { dock("mypage")(); }
  function settings() {
    if (!settingsOpen()) {
      if (seen("#mp-gear")) tap("#mp-gear");                                          /* phone: the gear on My Page */
      else if (seen('[data-dock="settings"]')) tap('[data-dock="settings"]');         /* wide screen: the side rail */
      else { tap('[data-dock="mypage"]'); setTimeout(function () { tap("#mp-gear"); }, 450); }
    }
    setTimeout(function () { if (!seen(row("appearance"))) tap("#mp-set-back"); }, 350);
  }
  /* Library: open it, then show the "All" or "Browse" view. Whatever view the person had is put back when the topic ends. */
  var libPrev;
  function lib(mode) {
    return function () {
      if (!seen("#lib-mode-pills")) dock("search")();
      setTimeout(function () {
        var on = $("#lib-mode-pills .lib-pill.on"), want = $('#lib-mode-pills [data-m="' + mode + '"]');
        if (libPrev === undefined) libPrev = on ? on.dataset.m : null;
        if (want && want !== on) want.click();
      }, 350);
    };
  }
  function restoreLib() {
    var p = libPrev; libPrev = undefined;
    if (!p) return;
    var on = $("#lib-mode-pills .lib-pill.on"), want = $('#lib-mode-pills [data-m="' + p + '"]');
    if (want && want !== on) want.click();
  }
  /* phone: the menu rows sit in #mp-set-body; wide screen: in the left column #mp-set-nav */
  var row = function (v) { return '#mp-set-nav [data-ms="go"][data-v="' + v + '"], #mp-set-body [data-ms="go"][data-v="' + v + '"]'; };

  /* stop = [prepare, target selectors (first one on screen wins; null = centred card), title, text] */
  var TOPICS = [
    { id: "start", e: "🚀", t: "Start here", d: "Add books and log your reading", stops: [
      [home, '[data-dock="plus"]', "Add or Log ➕", "Tap + to add a book, or to log today’s reading."],
      [home, '[data-home-sec="reading"]', "Reading Now 📖", "Books you’re reading show up here. Log pages in a tap, and press and hold a book for quick actions."],
      [home, "#cal-mode-btn, #cal-panes", "Reading Calendar 🗓️", "Every day you read gets marked. Switch to Year in Pixels to see the whole year at a glance."],
      [home, '[data-dock="mypage"]', "My Page 👤", "Your stats, recaps and Settings live here."]
    ] },
    { id: "library", e: "📚", t: "Library", d: "Find and filter your books", stops: [
      [lib("all"), "#lib-mode-pills", "Your Library 📚", "Every book you’ve added lives here. These pills are different ways to look at the same books: by author, series, genre or format."],
      [lib("all"), "#library-search-input", "Search 🔍", "Type to search your own books. If a book isn’t in your library yet, the same box can look it up online so you can add it."],
      [lib("browse"), '#lib-mode-pills [data-m="browse"]', "Browse ✨", "Browse is for when you don’t know what to read next. It fills up with picks made from your own shelves, plus a few fun ways to choose."]
    ] },
    { id: "pick", e: "💌", t: "Can’t decide what to read?", d: "Blind Date, Roll the Dice, 1v1 Bracket", stops: [
      [lib("browse"), "[data-bld-open]", "Blind Date with a Book 💌", "A mystery read. You only see hints like the vibe and length, never the title or cover. Pick from your own TBR or discover something new, then unwrap it. You can skip up to 3 times."],
      [lib("browse"), '[data-brw="roll"]', "Roll the Dice 🎲", "Can’t pick? Markd. chooses a random book from your TBR."],
      [lib("browse"), '[data-brw="bracket"]', "1v1 Bracket 🥊", "Put 4 or 8 books head to head, one duel at a time, until a single winner is left."]
    ] },
    { id: "shelf", e: "🪴", t: "Your Shelf", d: "A bookcase you can decorate", stops: [
      [dock("shelf"), null, "Your Shelf 🪴", "A virtual bookcase for your books. Arrange them like a real shelf and decorate it with ornaments."],
      [dock("shelf"), "#sh-edit", "Rearrange ✏️", "Tap here to change your shelf: move books around, add ornaments, and choose a shape and material."],
      [dock("shelf"), ".sh-tab", "Every tab is its own shelf 🗂️", "All, Reading, Finished and the rest can each have their own shape and material."]
    ] },
    { id: "buddy", e: "👯", t: "Buddy Read", d: "Read the same book with friends", stops: [
      [home, null, "Buddy Read 📚", "Read the same book at the same time as friends (up to 5 readers) and chat about it without spoilers."],
      [home, "#brh", "Start one here 💬", "Pick a book and invite friends with a link. They can join from the link, no app needed."]
    ] },
    { id: "stats", e: "📊", t: "Stats & Recaps", d: "Your reading, in numbers and cards", stops: [
      [mypage, '[data-mp="tab"]', "Your Stats 📊", "Reader summary, goals, your year-long streak heatmap and top genres."],
      [mypage, '[data-mp="tab"][data-v="recap"]', "Recaps ✨", "Monthly and yearly recaps, made into cards you can share."]
    ] },
    { id: "safe", e: "🛡️", t: "Keep your data safe", d: "Sync, backups and copies", stops: [
      [home, "#sync-status-pill", "Is my data safe? 🟢", "Green means synced. Yellow means offline or waiting to sync. Red means this device only, or an error. Tap it for details."],
      [settings, row("data"), "Import, Export & Backup 💾", "Bring books in from CSV, XLSX, AO3 and more. Export or back up whenever you like."],
      [settings, row("cloud"), "Cloud Sync ☁️", "Back up and sync with Google Drive."],
      [settings, row("safety"), "Device & Safety 🛡️", "Lite mode for slower phones, local copies of your library, and a debug report if something looks off."]
    ] },
    { id: "yours", e: "🎨", t: "Make it yours", d: "Layout, themes and goals", stops: [
      [home, ".brh-lay", "Home Layout 🎛️", "Reorder or hide the sections on Home."],
      [settings, row("appearance"), "Appearance 🎨", "Daylight and Nightfall palettes, fonts and more."],
      [settings, row("goals"), "Reading Goals 🎯", "Yearly, monthly and weekly targets."]
    ] }
  ];

  var box = null, cur = null, curId = null, i = 0, run = 0, dir = 1, redrawT = 0;
  var doneList = function () { try { var a = JSON.parse(LS("markd_tour_topics") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  var markDone = function (id) { var a = doneList(); if (a.indexOf(id) < 0) { a.push(id); LS("markd_tour_topics", JSON.stringify(a)); } };

  function close() {
    run++; restoreLib();
    window.removeEventListener("resize", redraw); document.removeEventListener("keydown", onKey, true);
    if (box) { box.remove(); box = null; }
  }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); close(); } }
  function redraw() { clearTimeout(redrawT); redrawT = setTimeout(function () { if (box && cur) draw(i, dir); }, 200); }

  /* ---- the list of topics ---- */
  function menu() {
    run++; cur = null; curId = null; restoreLib();
    var done = doneList();
    box.className = "mkt mkt2 mid";
    box.innerHTML = '<div class="mkt-tip mkt2-menu" role="dialog" aria-modal="true"><h3>Feature Tour</h3><p>Pick something to explore. Each one takes about 30 seconds.</p><div class="mkt2-list">' +
      TOPICS.map(function (t) {
        var ok = done.indexOf(t.id) >= 0;
        return '<button type="button" class="mkt2-topic' + (ok ? " ok" : "") + '" data-topic="' + t.id + '"><span class="e" aria-hidden="true">' + t.e + '</span><span class="tx"><b>' + t.t + "</b><small>" + t.d + '</small></span><span class="ck">' + (ok ? "✓" : "›") + "</span></button>";
      }).join("") + '</div><div class="mkt2-nav"><button type="button" data-t="close">Close</button><span class="mkt2-pg">' + done.filter(function (id) { return TOPICS.some(function (t) { return t.id === id; }); }).length + " of " + TOPICS.length + " seen</span></div></div>";
  }
  function open(id) {
    var t = TOPICS.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    cur = t.stops; curId = id; draw(0, 1);
  }

  /* ---- one stop ---- */
  function draw(idx, d) {
    var n = ++run, s = cur && cur[idx];
    if (!s) return menu();
    i = idx; dir = d || 1;
    box.className = "mkt mkt2 mid"; box.innerHTML = "";
    if (s[1] === null) { s[0](); return setTimeout(function () { if (n === run) paint(s, null); }, 420); }
    s[0]();
    var tries = 0;
    (function look() {
      if (n !== run) return;
      var el = seen(s[1]);
      if (!el && ++tries < 22) return setTimeout(look, 150);
      if (!el) { var nx = idx + dir; return (nx < 0 || nx >= cur.length) ? (dir > 0 ? finish() : draw(0, 1)) : draw(nx, dir); }   /* nothing to point at on this screen: skip it */
      try { el.scrollIntoView({ block: "center", inline: "nearest" }); } catch (e) {}
      setTimeout(function () { if (n === run) paint(s, seen(s[1]) || el); }, 380);
    })();
  }
  function finish() { markDone(curId); menu(); }

  function paint(s, el) {
    var r = el && el.getBoundingClientRect();
    if (r && (!r.width || !r.height)) r = null;
    var last = i === cur.length - 1;
    box.className = "mkt mkt2" + (r ? "" : " mid");
    box.innerHTML = (r ? '<span class="mkt-hole"></span>' : "") +
      '<div class="mkt-tip" role="dialog" aria-modal="true">' + (r ? '<i class="mkt2-arrow"></i>' : "") +
      "<h3>" + s[2] + "</h3><p>" + s[3] + "</p>" +
      '<div class="mkt2-nav"><button type="button" data-t="topics">Topics</button>' +
      '<span class="mkt2-pg">' + (i + 1) + " / " + cur.length + "</span>" +
      '<span class="mkt2-btns">' + (i > 0 ? '<button type="button" data-t="back">Back</button>' : "") + '<button type="button" data-t="next">' + (last ? "Done" : "Next") + "</button></span></div></div>";
    if (!r) return;
    var hole = box.firstChild.style, tip = box.lastChild, ts = tip.style, w = tip.offsetWidth, vw = document.documentElement.clientWidth;
    hole.left = r.left - 4 + "px"; hole.top = r.top - 4 + "px"; hole.width = r.width + 8 + "px"; hole.height = r.height + 8 + "px";
    var cx = r.left + r.width / 2, left = Math.min(Math.max(8, cx - w / 2), Math.max(8, vw - w - 8));
    ts.left = left + "px"; ts.transform = "none";
    var th = tip.offsetHeight, below = r.bottom + 18 + th <= innerHeight - 8, y = below ? r.bottom + 18 : r.top - th - 18;
    var arrow = tip.firstChild;
    if (y < 8) { y = Math.max(8, innerHeight - th - 8); arrow.style.display = "none"; }   /* no room next to the target: pin the card and drop the arrow */
    ts.top = y + "px";
    arrow.className = "mkt2-arrow " + (below ? "up" : "down");
    arrow.style.left = Math.min(Math.max(18, cx - left - 8), w - 34) + "px";
  }

  function start() {
    if (box) close();
    box = document.createElement("div"); document.body.appendChild(box);
    window.addEventListener("resize", redraw); document.addEventListener("keydown", onKey, true);
    box.addEventListener("click", function (e) {
      e.stopPropagation();
      var tp = e.target.closest("[data-topic]");
      if (tp) return open(tp.dataset.topic);
      var b = e.target.closest("[data-t]"); if (!b) return;
      var t = b.dataset.t;
      if (t === "close") close();
      else if (t === "topics") menu();
      else if (t === "back") draw(Math.max(0, i - 1), -1);
      else if (i >= cur.length - 1) finish();
      else draw(i + 1, 1);
    });
    menu();
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-tour="start"]');
    if (b) { e.preventDefault(); start(); }
  });
  window.mkTour = { start: start, close: close };
})();
