/* Markd. · batch 2 · "Add from AniList / MyAnimeList / AO3"
 *
 * Opens from the Add Book search sheet (the rows under "Can't find it? Add it yourself").
 * Nothing here saves a book by itself: a successful import fills the normal Add Book form
 * (through window.MkImportBridge, defined at the end of app.js) so the person can still edit everything.
 *
 *  - AniList     : username -> public manga/manhwa/light novel list -> pick one -> details + cover
 *  - MyAnimeList : exported manga .xml (or .xml.gz) -> pick one -> details + cover (via Jikan)
 *  - AO3         : downloaded .html -> read on this device -> review tags + cover -> form
 *
 * Covers are squeezed to WebP (<= 50 KB) when the image host allows it; otherwise the original link is kept.
 */
(function () {
  'use strict';
  if (window.MkImport) return;

  var KINDS = { anilist: 'Add from AniList', mal: 'Add from MyAnimeList', ao3: 'Add from AO3' };
  var ST = { reading: 'Currently Reading', wtr: 'Want to Read (WTR)', done: 'Finished', hold: 'On Hold', dnf: 'DNF' };
  var FILTERS = [['all', 'All', null], ['reading', 'Reading', ST.reading], ['done', 'Completed', ST.done],
    ['wtr', 'Planning', ST.wtr], ['hold', 'Paused', ST.hold], ['dnf', 'Dropped', ST.dnf]];
  var STATUS_SHORT = {}; STATUS_SHORT[ST.reading] = 'Reading'; STATUS_SHORT[ST.wtr] = 'Planning'; STATUS_SHORT[ST.done] = 'Completed';
  STATUS_SHORT[ST.hold] = 'Paused'; STATUS_SHORT[ST.dnf] = 'Dropped';
  var MAX_KB = 50;

  var S = { kind: null, view: 'start', items: [], q: '', filter: 'all', busyMsg: '', err: '', seq: 0, ao3: null, skipImgs: false, bulk: null };
  var root = null;

  var $ = function (s) { return root ? root.querySelector(s) : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var bridge = function () { return window.MkImportBridge; };
  var toast = function (m) { try { bridge().toast(m); } catch (e) { /* ignore */ } };
  var p2 = function (n) { return String(n).padStart(2, '0'); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ---------- small helpers ---------- */
  async function fj(url, opt, ms) {
    var c = new AbortController();
    var t = setTimeout(function () { c.abort(); }, ms || 12000);
    try { return await fetch(url, Object.assign({ signal: c.signal }, opt || {})); } finally { clearTimeout(t); }
  }
  function cleanText(html) {
    var s = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '');
    var ta = document.createElement('textarea'); ta.innerHTML = s; s = ta.value;
    return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function stripSrc(s) {
    return String(s || '').replace(/\s*\(Source:[^)]*\)\s*$/i, '').replace(/\s*\[Written by[^\]]*\]\s*$/i, '').trim();
  }
  function flipName(n) {
    n = String(n || '').trim();
    var m = n.match(/^([^,]+),\s*([^,]+)$/);
    return m ? (m[2].trim() + ' ' + m[1].trim()) : n;
  }
  function ymd(y, m, d) { return (y && m && d) ? (y + '-' + p2(m) + '-' + p2(d)) : ''; }

  /* ---------- image squeezing (<= 50 KB WebP) ---------- */
  var WEBP = null;
  function webpOk() {
    if (WEBP === null) {
      try { var c = document.createElement('canvas'); c.width = c.height = 1; WEBP = c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { WEBP = false; }
    }
    return WEBP;
  }
  function loadImg(u, cors) {
    return new Promise(function (res, rej) {
      var im = new Image();
      if (cors) im.crossOrigin = 'anonymous';
      im.referrerPolicy = 'no-referrer';
      var t = setTimeout(function () { im.onload = im.onerror = null; im.src = ''; rej(new Error('timeout')); }, 9000);
      im.onload = function () { clearTimeout(t); res(im); };
      im.onerror = function () { clearTimeout(t); rej(new Error('load')); };
      im.src = u;
    });
  }
  function toBlob(c, type, q) { return new Promise(function (r) { try { c.toBlob(function (b) { r(b); }, type, q); } catch (e) { r(null); } }); }
  function blobToData(b) { return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(String(f.result)); }; f.onerror = rej; f.readAsDataURL(b); }); }
  async function squeeze(im, maxKB) {
    maxKB = maxKB || MAX_KB;
    var w = im.naturalWidth, h = im.naturalHeight;
    if (!w || !h) return null;
    var types = webpOk() ? ['image/webp', 'image/jpeg'] : ['image/jpeg'];
    for (var ti = 0; ti < types.length; ti++) {
      var type = types[ti], s = Math.min(1, 720 / Math.max(w, h));
      for (var pass = 0; pass < 7; pass++) {
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
        var x = c.getContext('2d');
        if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(im, 0, 0, c.width, c.height);
        var qs = [0.8, 0.66, 0.52, 0.4, 0.3];
        for (var qi = 0; qi < qs.length; qi++) {
          var b = await toBlob(c, type, qs[qi]);
          if (!b) return null;                       // tainted canvas or no encoder
          if (type === 'image/webp' && b.type !== 'image/webp') break;
          if (b.size <= maxKB * 1024) return b;
        }
        s *= 0.8;
      }
    }
    return null;
  }
  /* cover for AniList / MAL: data URL when the host allows it, '' otherwise */
  async function coverData(u) {
    try { var im = await loadImg(u, true); var b = await squeeze(im); return b ? await blobToData(b) : ''; } catch (e) { return ''; }
  }

  /* ---------- AniList ---------- */
  var AL_LIST = 'query($u:String,$c:Int){MediaListCollection(userName:$u,type:MANGA,chunk:$c,perChunk:500){hasNextChunk lists{isCustomList entries{status score(format:POINT_10_DECIMAL) progress startedAt{year month day} completedAt{year month day} media{id format countryOfOrigin chapters volumes coverImage{medium} title{romaji english native}}}}}}';
  var AL_ONE = 'query($id:Int){Media(id:$id,type:MANGA){id format countryOfOrigin chapters description(asHtml:false) genres tags{name rank isMediaSpoiler isGeneralSpoiler} coverImage{extraLarge large} title{romaji english native} startDate{year} staff(sort:RELEVANCE,perPage:8){edges{role node{name{full}}}}}}';
  var AL_STATUS = { CURRENT: ST.reading, REPEATING: ST.reading, PLANNING: ST.wtr, COMPLETED: ST.done, DROPPED: ST.dnf, PAUSED: ST.hold };

  function alType(f, c) {
    if (f === 'NOVEL') return 'Light Novel';
    if (c === 'KR') return 'Manhwa';
    if (c === 'CN' || c === 'TW') return 'Manhua';
    return 'Manga';
  }
  async function alPost(query, vars) {
    var r = await fj('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query: query, variables: vars }) }, 15000);
    var j = null; try { j = await r.json(); } catch (e) { /* ignore */ }
    if (r.status === 429) throw new Error('busy');
    if (j && j.errors && j.errors.length) {
      var e0 = j.errors[0], msg = String(e0.message || '');
      if (/private/i.test(msg)) throw new Error('private');
      if (e0.status === 404 || /not found/i.test(msg)) throw new Error('nouser');
      throw new Error('api');
    }
    if (!r.ok || !j) throw new Error('http');
    return j.data;
  }
  async function alList(user) {
    var seen = new Map(), chunk = 1, more = true, guard = 0;
    while (more && guard++ < 12) {
      var d = await alPost(AL_LIST, { u: user, c: chunk });
      var col = d && d.MediaListCollection;
      if (!col) throw new Error('nouser');
      (col.lists || []).filter(function (l) { return !l.isCustomList; }).forEach(function (l) { (l.entries || []).forEach(function (e) { if (e.media) seen.set(e.media.id, e); }); });
      (col.lists || []).filter(function (l) { return l.isCustomList; }).forEach(function (l) { (l.entries || []).forEach(function (e) { if (e.media && !seen.has(e.media.id)) seen.set(e.media.id, e); }); });
      more = !!col.hasNextChunk; chunk++;
    }
    var out = [];
    seen.forEach(function (e) {
      var m = e.media, t = m.title || {};
      out.push({
        src: 'al', id: m.id, title: t.english || t.romaji || t.native || 'Untitled', alt: [t.romaji, t.native].filter(Boolean).join(' '),
        type: alType(m.format, m.countryOfOrigin), status: AL_STATUS[e.status] || ST.reading,
        read: e.progress || 0, total: m.chapters || 0, score: e.score || 0,
        start: ymd((e.startedAt || {}).year, (e.startedAt || {}).month, (e.startedAt || {}).day),
        end: ymd((e.completedAt || {}).year, (e.completedAt || {}).month, (e.completedAt || {}).day),
        thumb: (m.coverImage || {}).medium || ''
      });
    });
    out.sort(function (a, b) { return a.title.localeCompare(b.title); });
    return out;
  }
  async function alDetail(id) {
    var d = await alPost(AL_ONE, { id: id });
    var m = d && d.Media; if (!m) return null;
    var t = m.title || {}, edges = (m.staff && m.staff.edges) || [];
    var story = edges.filter(function (x) { return /story/i.test(x.role || ''); }).map(function (x) { return x.node.name.full; });
    var author = (story.length ? story : edges.slice(0, 1).map(function (x) { return x.node.name.full; })).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 2).join(', ');
    var tags = (m.tags || []).filter(function (x) { return !x.isMediaSpoiler && !x.isGeneralSpoiler && (x.rank || 0) >= 50; }).map(function (x) { return x.name; });
    return {
      title: t.english || t.romaji || t.native || '', author: author, synopsis: stripSrc(cleanText(m.description)),
      year: (m.startDate && m.startDate.year) ? String(m.startDate.year) : '', chapters: m.chapters || 0,
      type: alType(m.format, m.countryOfOrigin), genres: m.genres || [], tropes: tags,
      coverUrl: (m.coverImage && (m.coverImage.extraLarge || m.coverImage.large)) || ''
    };
  }

  /* ---------- MyAnimeList ---------- */
  var MAL_STATUS = { reading: ST.reading, completed: ST.done, 'on-hold': ST.hold, onhold: ST.hold, dropped: ST.dnf, 'plan to read': ST.wtr,
    '1': ST.reading, '2': ST.done, '3': ST.hold, '4': ST.dnf, '6': ST.wtr };
  async function readText(file) {
    var buf = await file.arrayBuffer(), u = new Uint8Array(buf);
    if (u[0] === 0x1f && u[1] === 0x8b) {
      if (typeof DecompressionStream === 'undefined') throw new Error('gz');
      var s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      return await new Response(s).text();
    }
    return new TextDecoder('utf-8').decode(buf);
  }
  function parseMal(xml) {
    var doc = new DOMParser().parseFromString(xml, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('bad');
    var nodes = Array.prototype.slice.call(doc.getElementsByTagName('manga'));
    if (!nodes.length) throw new Error(doc.getElementsByTagName('anime').length ? 'anime' : 'empty');
    var out = nodes.map(function (n) {
      var g = function (tag) { var e = n.getElementsByTagName(tag)[0]; return e ? String(e.textContent || '').trim() : ''; };
      var date = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) && v.indexOf('0000') !== 0 && v.indexOf('-00') < 0 ? v : ''; };
      var title = g('manga_title'), id = parseInt(g('manga_mangadb_id'), 10) || 0;
      if (!title) return null;
      return {
        src: 'mal', id: id, title: title, alt: '', type: '',
        status: MAL_STATUS[g('my_status').toLowerCase()] || ST.reading,
        read: parseInt(g('my_read_chapters'), 10) || 0, total: parseInt(g('manga_chapters'), 10) || 0,
        score: parseFloat(g('my_score')) || 0, start: date(g('my_start_date')), end: date(g('my_finish_date')), thumb: ''
      };
    }).filter(Boolean);
    if (!out.length) throw new Error('empty');
    out.sort(function (a, b) { return a.title.localeCompare(b.title); });
    return out;
  }
  async function malDetail(id) {
    if (!id) return null;
    var r = null;
    for (var i = 0; i < 2; i++) {
      r = await fj('https://api.jikan.moe/v4/manga/' + id, {}, 10000);
      if (r.status !== 429) break;
      await sleep(1300);
    }
    if (!r || !r.ok) throw new Error('http');
    var m = (await r.json()).data; if (!m) return null;
    var tm = { Manga: 'Manga', Manhwa: 'Manhwa', Manhua: 'Manhua', 'Light Novel': 'Light Novel', Novel: 'Book', 'One-shot': 'Manga', Doujinshi: 'Manga', OEL: 'Comic' };
    var names = function (a) { return (a || []).map(function (x) { return x.name; }).filter(Boolean); };
    return {
      title: m.title_english || m.title || '', author: names(m.authors).slice(0, 2).map(flipName).join(', '),
      synopsis: stripSrc(m.synopsis), year: (m.published && m.published.prop && m.published.prop.from && m.published.prop.from.year) ? String(m.published.prop.from.year) : '',
      chapters: m.chapters || 0, type: tm[m.type] || 'Manga', genres: names(m.genres).concat(names(m.demographics)), tropes: names(m.themes),
      coverUrl: (m.images && m.images.jpg && (m.images.jpg.large_image_url || m.images.jpg.image_url)) || ''
    };
  }

  /* ---------- AO3 (downloaded .html; also works with a saved AO3 page) ---------- */
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function blockText(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('br'), function (b) { b.replaceWith('\n'); });
    Array.prototype.forEach.call(c.querySelectorAll('p,div,li,blockquote,h1,h2,h3,h4,h5,h6'), function (b) { b.append('\n\n'); });
    return c.textContent.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function parseAo3(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var pre = doc.querySelector('#preface') || doc.body;

    /* dt/dd pairs: "Additional Tags:", "Language:", "Series:", "Stats:" ... */
    var pairs = {};
    Array.prototype.forEach.call(doc.querySelectorAll('dt'), function (dt) {
      var label = txt(dt).replace(/:$/, '').toLowerCase(); if (!label) return;
      var dds = [], n = dt.nextElementSibling;
      while (n && n.tagName === 'DD') { dds.push(n); n = n.nextElementSibling; }
      if (!(label in pairs)) pairs[label] = dds;
    });
    var tagsOf = function (label) {
      var out = [];
      (pairs[label] || []).forEach(function (dd) {
        var as = dd.querySelectorAll('a');
        if (as.length) Array.prototype.forEach.call(as, function (a) { out.push(txt(a)); });
        else txt(dd).split(',').forEach(function (x) { out.push(x.trim()); });
      });
      return out.filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    };

    var title = txt(doc.querySelector('#preface h1')) || txt(doc.querySelector('h2.title.heading')) || txt(doc.querySelector('h1'));
    var author = Array.prototype.map.call(doc.querySelectorAll('a[rel="author"]'), txt).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ');
    if (!author) author = txt(doc.querySelector('.byline')).replace(/^by\s+/i, '');
    var dt = String(doc.title || '').replace(/\s*\[Archive of Our Own\]\s*$/i, '').trim();
    if (dt) {
      var parts = dt.split(' - ');
      if (!title) title = parts.length >= 3 ? parts.slice(0, -2).join(' - ') : parts[0];
      if (!author && parts.length >= 2) author = parts[parts.length >= 3 ? parts.length - 2 : 1];
    }

    /* summary */
    var summary = '';
    var sEl = doc.querySelector('.summary blockquote') || doc.querySelector('blockquote.summary');
    if (sEl) summary = blockText(sEl);
    else {
      var cands = pre.querySelectorAll('p,h3,h4,b,strong,dt');
      for (var i = 0; i < cands.length && !summary; i++) {
        if (/^summary:?$/i.test(txt(cands[i]))) {
          var n = cands[i].nextElementSibling;
          while (n && n.tagName !== 'BLOCKQUOTE') n = n.nextElementSibling;
          if (n) summary = blockText(n);
        }
      }
    }

    /* stats */
    var statsTxt = (pairs.stats || []).map(txt).join(' ') + ' ' + ['published', 'updated', 'completed', 'words', 'chapters'].map(function (k) { return k + ': ' + (pairs[k] || []).map(txt).join(' '); }).join(' ');
    var wm = statsTxt.match(/Words:\s*([\d.,]+)/i) || txt(pre).match(/Words:\s*([\d.,]+)/i);
    var cm = statsTxt.match(/Chapters:\s*(\d+)\s*\/\s*(\d+|\?)/i) || txt(pre).match(/Chapters:\s*(\d+)\s*\/\s*(\d+|\?)/i);
    var pm = statsTxt.match(/Published:\s*(\d{4})/i) || txt(pre).match(/Published:\s*(\d{4})/i);
    var pubM = statsTxt.match(/Published:\s*(\d{4}-\d{2}-\d{2})/i), cmpM = statsTxt.match(/Completed:\s*(\d{4}-\d{2}-\d{2})/i), updM = statsTxt.match(/Updated:\s*(\d{4}-\d{2}-\d{2})/i);
    var words = wm ? parseInt(wm[1].replace(/\D/g, ''), 10) || 0 : 0;
    var posted = cm ? parseInt(cm[1], 10) : 1;
    var open = !!(cm && cm[2] === '?');
    var total = cm ? (open ? posted : parseInt(cm[2], 10)) : 1;

    /* series: "Part 2 of Name" */
    var series = '', seriesNum = '';
    var sd = (pairs.series || [])[0];
    if (sd) {
      var a = sd.querySelector('a'); series = a ? txt(a) : '';
      var pn = txt(sd).match(/Part\s+(\d+)/i); seriesNum = pn ? pn[1] : '';
      if (!series) { var mm = txt(sd).match(/of\s+(.+)$/i); series = mm ? mm[1].trim() : ''; }
    }

    /* images */
    var seen = {}, imgs = [];
    Array.prototype.forEach.call(doc.querySelectorAll('img'), function (im) {
      var u = String(im.getAttribute('src') || im.getAttribute('data-src') || '').trim();
      if (!u) return;
      if (!/^(https?:)?\/\//i.test(u) && !/^data:image\//i.test(u)) return;
      if (u.indexOf('//') === 0) u = 'https:' + u;
      u = u.replace(/^http:/i, 'https:');
      if (/archiveofourown\.org\/(images|assets)\//i.test(u) || seen[u]) return;
      seen[u] = 1; imgs.push(u);
    });

    var wid = String(html).match(/archiveofourown\.(?:org|com|net)\/works\/(\d+)/i);
    var aoLang = txt((pairs.language || [])[0]);
    var looksAo3 = !!(pairs['additional tags'] || pairs.stats || pairs.fandom || pairs.rating || pairs.language || /archiveofourown/i.test(html));
    if (!title || !looksAo3) throw new Error('notao3');

    return {
      title: title, author: author, summary: summary, tags: tagsOf('additional tags').slice(0, 60), language: aoLang,
      fandoms: tagsOf('fandom').concat(tagsOf('fandoms')).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 12),
      ships: tagsOf('relationship').concat(tagsOf('relationships')).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 20),
      rating: tagsOf('rating')[0] || '',
      year: pm ? pm[1] : '', words: words, posted: posted, open: open, total: Math.max(1, total || 1), series: series, seriesNum: seriesNum, imgs: imgs.slice(0, 24), workId: wid ? wid[1] : '',
      warnings: tagsOf('archive warning').concat(tagsOf('archive warnings')).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 10),
      category: tagsOf('category').concat(tagsOf('categories')).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 6),
      characters: tagsOf('character').concat(tagsOf('characters')).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 30),
      published: pubM ? pubM[1] : '', completed: cmpM ? cmpM[1] : '', updated: updM ? updM[1] : ''
    };
  }

  /* ---------- AO3 helpers: work links, share titles, and Bookmarks / History pages ---------- */
  var AO3_LINK = /https?:\/\/(?:www\.)?(?:archiveofourown\.(?:org|com|net)|ao3\.org)\/works\/(\d+)[^\s]*/i;
  function ao3Link(raw) {
    var m = String(raw || '').match(AO3_LINK);
    return m ? { id: m[1], url: 'https://archiveofourown.org/works/' + m[1] } : null;
  }
  /* Android's Share sends the page title: "Fic Title - Author - Fandom [Archive of Our Own]".
     Fandoms and titles can both contain " - ", so this is a best guess the person checks in the form. */
  function parseShareTitle(t) {
    t = String(t || '').replace(/https?:\/\/\S+/g, '').replace(/\s*\[Archive of Our Own\]\s*$/i, '').trim();
    if (!t) return { title: '', author: '' };
    var parts = t.split(' - ');
    if (parts.length >= 3) return { title: parts[0].trim(), author: parts[1].trim() };
    return { title: t, author: '' };
  }
  function num(v) { return parseInt(String(v || '').replace(/[^\d]/g, ''), 10) || 0; }
  function parseAo3List(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var out = [], seen = {};
    Array.prototype.forEach.call(doc.querySelectorAll('li.blurb'), function (el) {
      try {
        var a = el.querySelector('.heading a[href*="/works/"]'); if (!a) return;
        var id = ((a.getAttribute('href') || '').match(/\/works\/(\d+)/) || [])[1];
        if (!id || seen[id]) return; seen[id] = 1;
        var list = function (q) { return Array.prototype.map.call(el.querySelectorAll(q), txt).filter(Boolean); };
        var authors = list('a[rel="author"]').filter(function (v, i, arr) { return arr.indexOf(v) === i; });
        var chap = txt(el.querySelector('dd.chapters')).match(/(\d[\d,]*)\s*\/\s*(\d[\d,]*|\?)/);
        var posted = chap ? num(chap[1]) : 1, open = !!(chap && chap[2] === '?');
        var total = chap && !open ? num(chap[2]) : posted;
        var wipEl = el.querySelector('.required-tags .iswip');
        var wipTitle = wipEl ? String(wipEl.getAttribute('title') || '') : '';
        var ratingEl = el.querySelector('.required-tags .rating');
        var sum = el.querySelector('blockquote.userstuff.summary');
        var note = el.querySelector('.user.module blockquote.notes, .user.module .notes');
        out.push({
          workId: id, url: 'https://archiveofourown.org/works/' + id, title: txt(a), author: authors.join(', ') || 'Anonymous',
          fandoms: list('.fandoms a.tag'), ships: list('li.relationships a.tag'), tags: list('li.freeforms a.tag'),
          warnings: list('li.warnings a.tag'), characters: list('li.characters a.tag'),
          category: txt(el.querySelector('span.category .text')).split(/\s*,\s*/).filter(Boolean),
          rating: ratingEl ? txt(ratingEl.querySelector('.text')) || String(ratingEl.getAttribute('title') || '') : '',
          words: num(txt(el.querySelector('dd.words'))), posted: Math.max(1, posted), total: Math.max(1, total), open: open || /progress/i.test(wipTitle),
          summary: sum ? blockText(sum) : '', note: note ? txt(note) : '', updated: txt(el.querySelector('p.datetime'))
        });
      } catch (e) { /* skip one broken entry */ }
    });
    return out;
  }
  async function prepImg(u) {
    var isData = /^data:/i.test(u), im = null;
    try { im = await loadImg(u, !isData); } catch (e) { im = null; }
    if (!im) {            /* host sends no CORS headers: keep the link if it is a real image */
      try {
        var im2 = await loadImg(u, false);
        if (Math.min(im2.naturalWidth, im2.naturalHeight) < 90) return null;
        return { src: u, data: '', thumb: u, raw: true, kb: 0 };
      } catch (e2) { return null; }
    }
    if (Math.min(im.naturalWidth, im.naturalHeight) < 90) return null;
    var b = await squeeze(im);
    if (!b) return { src: u, data: '', thumb: u, raw: true, kb: 0 };
    var data = await blobToData(b);
    return { src: u, data: data, thumb: data, raw: false, kb: Math.max(1, Math.round(b.size / 1024)) };
  }
  async function scanImages(urls, seq) {
    var A = S.ao3, idx = 0;
    var worker = async function () {
      while (idx < urls.length && seq === S.seq && !S.skipImgs) {
        var u = urls[idx++], r = null;
        try { r = await prepImg(u); } catch (e) { r = null; }
        if (seq !== S.seq) return;
        A.done++;
        if (r) A.imgs.push(r);
        paintCovs();
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (seq !== S.seq) return;
    A.loading = false;
    if (!A.touched && A.imgs.length === 1) A.pick = 0;
    paintCovs();
  }

  /* ---------- the sheet ---------- */
  function ensure() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'imx-sheet';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="imx-box" role="dialog" aria-label="Import a book"><div class="imx-grab"><i></i></div>' +
      '<div class="imx-head"><button type="button" class="imx-back" data-imx="back" aria-label="Back" hidden>\u2039</button>' +
      '<div class="imx-title"></div><button type="button" class="imx-x" data-imx="close" aria-label="Close">\u2715</button></div>' +
      '<div class="imx-body"></div></div>';
    document.body.appendChild(root);
    root.addEventListener('click', function (e) {
      if (e.target === root) { close(); return; }
      var t = e.target.closest('[data-imx]');
      if (t) { if (t.tagName === 'A') e.preventDefault(); act(t.dataset.imx, t); }
    });
    root.addEventListener('input', function (e) {
      if (e.target.id === 'imx-q') {
        if (S.view === 'bulk' && S.bulk) { S.bulk.q = e.target.value; renderBulk(); }
        else { S.q = e.target.value; renderList(); }
      }
    });
    root.addEventListener('keydown', function (e) {
      if (e.target.id === 'imx-user' && e.key === 'Enter') { e.preventDefault(); act('alfind'); }
      if (e.target.id === 'imx-link' && e.key === 'Enter') { e.preventDefault(); act('ao3link'); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('open')) close(); });
  }
  function open(kind) {
    if (!KINDS[kind]) return;
    ensure();
    S.seq++; S.kind = kind; S.view = 'start'; S.items = []; S.q = ''; S.filter = 'all'; S.err = ''; S.ao3 = null; S.bulk = null; S.skipImgs = false;
    root.classList.add('open'); root.setAttribute('aria-hidden', 'false');
    render();
    if (kind === 'anilist') setTimeout(function () { var i = $('#imx-user'); if (i && !i.value && root.classList.contains('open')) i.focus(); }, 320);
  }
  function close() {
    if (!root) return;
    S.seq++; S.ao3 = null; S.bulk = null; S.items = [];
    root.classList.remove('open'); root.setAttribute('aria-hidden', 'true');
  }
  function goStart(err) { S.seq++; S.view = 'start'; S.err = err || ''; S.ao3 = null; S.bulk = null; S.items = []; render(); }
  function busy(msg) { S.view = 'busy'; S.busyMsg = msg; render(); }

  function render() {
    var body = $('.imx-body'); if (!body) return;
    $('.imx-title').textContent = KINDS[S.kind] || 'Import';
    $('.imx-back').hidden = S.view === 'start';
    var h = '';
    if (S.view === 'start') h = startHtml();
    else if (S.view === 'busy') h = '<div class="imx-busy"><div class="imx-spin"></div><div>' + esc(S.busyMsg) + '</div></div>';
    else if (S.view === 'pick') h = pickHtml();
    else if (S.view === 'review') h = reviewHtml();
    else if (S.view === 'bulk') h = bulkHtml();
    body.innerHTML = h;
    body.scrollTop = 0;
    if (S.view === 'pick') renderList();
    if (S.view === 'review') { paintCovs(); paintTags(); }
    if (S.view === 'bulk') renderBulk();
  }
  function startHtml() {
    var err = S.err ? '<p class="imx-err">' + esc(S.err) + '</p>' : '';
    if (S.kind === 'anilist') {
      var saved = ''; try { saved = localStorage.getItem('markd_anilist_user') || ''; } catch (e) { /* ignore */ }
      return '<p class="imx-lede">Type your AniList username. Your manga, manhwa and light novel list comes in, you pick one, and its cover is filled in for you.</p>' +
        '<label class="imx-lab" for="imx-user">AniList username</label>' +
        '<input id="imx-user" class="imx-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="yourname" value="' + esc(saved) + '">' +
        '<button type="button" class="imx-go" data-imx="alfind">Find my list</button>' + err +
        '<p class="imx-fine">Needs an internet connection. Your list has to be public on AniList.</p>';
    }
    if (S.kind === 'mal') {
      return '<p class="imx-lede">On MyAnimeList, open Export My List and export your <b>manga</b> list. Then choose the file here. Both .xml and .xml.gz work.</p>' +
        '<button type="button" class="imx-go" data-imx="malfile">Choose the export file</button>' + err +
        '<p class="imx-fine">The file is read on your device and not uploaded. Once you pick a title, its cover and details are fetched for that one title only.</p>';
    }
    return '<p class="imx-lede">Pick HTML or MHTML files from AO3. You can select up to 50 files at once, and mix single fics with Bookmarks or History pages. One fic: open it, choose Download, then HTML. Many fics: open My Bookmarks or History and save the page. On a computer use Ctrl+S or Cmd+S. In Chrome on Android use the \u22ee menu, then Download.</p>' +
      '<button type="button" class="imx-go" data-imx="ao3file">Choose HTML or MHTML file(s)</button>' + err +
      '<p class="imx-fine">Nothing is uploaded. The file is read on your device. Saving a Bookmarks or History page again later also brings in new chapters for fics you already have.</p>' +
      '<div class="imx-sec"><h4>Or add one fic from its link</h4>' +
      '<input id="imx-link" class="imx-in" type="url" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="archiveofourown.org/works/...">' +
      '<button type="button" class="imx-go imx-alt" data-imx="ao3link">Add from this link</button>' +
      '<button type="button" class="imx-go imx-alt" data-imx="ao3paste">Paste the link I copied</button>' +
      '<p class="imx-fine">A link alone only saves the link and the fic id. Using Share from your browser (Android) fills in the title and author too.</p></div>';
  }
  function pickHtml() {
    var counts = {};
    FILTERS.forEach(function (f) { counts[f[0]] = f[2] ? S.items.filter(function (i) { return i.status === f[2]; }).length : S.items.length; });
    var chips = FILTERS.filter(function (f) { return f[0] === 'all' || counts[f[0]]; }).map(function (f) {
      return '<button type="button" class="imx-chip' + (S.filter === f[0] ? ' on' : '') + '" data-imx="filter" data-f="' + f[0] + '">' + f[1] + '<em>' + counts[f[0]] + '</em></button>';
    }).join('');
    return '<div class="imx-bar"><input id="imx-q" class="imx-in" type="search" placeholder="Search your list" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(S.q) + '"></div>' +
      '<div class="imx-chips">' + chips + '</div><div class="imx-list"></div>';
  }
  function renderList() {
    var box = $('.imx-list'); if (!box) return;
    var want = (FILTERS.filter(function (f) { return f[0] === S.filter; })[0] || [])[2];
    var q = S.q.trim().toLowerCase();
    var rows = [];
    S.items.forEach(function (it, i) {
      if (want && it.status !== want) return;
      if (q && it.title.toLowerCase().indexOf(q) < 0 && (it.alt || '').toLowerCase().indexOf(q) < 0) return;
      rows.push([it, i]);
    });
    var cap = 150;
    box.innerHTML = rows.length ? rows.slice(0, cap).map(function (r) {
      var it = r[0], prog = it.read ? (it.read + (it.total ? '/' + it.total : '') + ' ch') : (it.total ? it.total + ' ch' : '');
      var line1 = [it.type, prog].filter(Boolean).join(' \u00b7 ');
      var line2 = [STATUS_SHORT[it.status], it.score ? '\u2605 ' + it.score : ''].filter(Boolean).join(' \u00b7 ');
      return '<button type="button" class="imx-row" data-imx="pick" data-i="' + r[1] + '"><span class="imx-cv">' +
        (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        '</span><span class="imx-tx"><b>' + esc(it.title) + '</b>' + (line1 ? '<small>' + esc(line1) + '</small>' : '') + (line2 ? '<em>' + esc(line2) + '</em>' : '') +
        '</span><span class="imx-chev">\u203a</span></button>';
    }).join('') + (rows.length > cap ? '<div class="imx-note">Showing the first ' + cap + '. Search to narrow it down.</div>' : '') : '<div class="imx-empty">Nothing matches.</div>';
    Array.prototype.forEach.call(root.querySelectorAll('.imx-chip'), function (c) { c.classList.toggle('on', c.dataset.f === S.filter); });
  }

  /* ---------- AO3 bulk screen (Bookmarks / History page) ---------- */
  var BULK_ST = [['Want to Read (WTR)', 'Want to read'], ['Currently Reading', 'Reading'], ['Finished', 'Finished']];
  var BULK_LBL = { 'Want to Read (WTR)': 'WTR', 'Currently Reading': 'Reading', 'Finished': 'Finished' };
  var BULK_ORDER = ['Want to Read (WTR)', 'Currently Reading', 'Finished'];
  function stKey(v) { return v === 'Finished' ? 'fin' : v === 'Currently Reading' ? 'cur' : 'wtr'; }
  function bst(B, i) { return B.st[i] || B.status; }
  function sumHtml(B, it, i) {
    var op = B.open.has(i);
    var bits = [];
    if (it.fandoms && it.fandoms.length) bits.push(it.fandoms.slice(0, 2).join(', '));
    if (it.ships && it.ships.length) bits.push(it.ships.slice(0, 3).join(', '));
    var h = '<span class="imx-sumt" data-imx="bsum" data-i="' + i + '" role="button" aria-expanded="' + (op ? 'true' : 'false') + '">' + (op ? 'Hide summary \u25b4' : 'Summary \u25be') + '</span>';
    if (op) h += '<span class="imx-sumbox">' + (bits.length ? '<i>' + esc(bits.join(' \u00b7 ')) + '</i>' : '') + (it.summary ? esc(it.summary) : 'No summary on this page.') + '</span>';
    return h;
  }
  function startBulk(list, src) {
    var b = bridge(), sel = new Set(), exist = {};
    list.forEach(function (it, i) {
      var ex = null;
      try { ex = b && b.ao3Lookup ? b.ao3Lookup(it.workId, it.title, it.author) : null; } catch (e) { ex = null; }
      var want = it.open ? it.posted : it.total;
      if (ex) { exist[i] = { title: ex.title, from: ex.pages, to: want, grow: want > ex.pages ? want - ex.pages : 0 }; if (exist[i].grow) sel.add(i); }
      else sel.add(i);
    });
    S.bulk = { items: list, sel: sel, exist: exist, q: '', status: 'Want to Read (WTR)', st: {}, open: new Set(), src: src || 'this page' };
    S.view = 'bulk'; render();
  }
  function bulkHtml() {
    var B = S.bulk, n = B.items.length, hasNew = B.items.some(function (_, i) { return !B.exist[i]; });
    return '<p class="imx-lede">Found <b>' + n + '</b> fic' + (n === 1 ? '' : 's') + ' in ' + esc(B.src || 'this page') + '. Untick any you don\u2019t want.</p>' +
      '<div class="imx-bar"><input id="imx-q" class="imx-in" type="search" placeholder="Search these fics" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(B.q) + '"></div>' +
      (hasNew ? '<div class="imx-sec-h"><h4>Set selected fics as</h4></div><div class="imx-chips">' + BULK_ST.map(function (x) {
        return '<button type="button" class="imx-chip" data-imx="bst" data-v="' + esc(x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div><p class="imx-hint">Tick some fics, then tap a status. Or tap the little status tag on a fic to change just that one.</p>' : '') +
      '<div class="imx-sec-h"><h4 id="imx-bcount"></h4><span><button type="button" data-imx="ball">All</button><button type="button" data-imx="bnone">None</button></span></div>' +
      '<div class="imx-list"></div>' +
      '<div class="imx-foot"><button type="button" class="imx-go" data-imx="bgo"></button></div>';
  }
  function renderBulk() {
    var B = S.bulk, box = $('.imx-list'); if (!B || !box) return;
    var q = B.q.trim().toLowerCase(), rows = [];
    B.items.forEach(function (it, i) {
      if (q && (it.title + ' ' + it.author + ' ' + it.fandoms.join(' ')).toLowerCase().indexOf(q) < 0) return;
      rows.push(i);
    });
    var cap = 200;
    box.innerHTML = rows.length ? rows.slice(0, cap).map(function (i) {
      var it = B.items[i], ex = B.exist[i], on = B.sel.has(i);
      var prog = it.open ? it.posted + ' ch so far' : it.total > 1 ? it.posted + '/' + it.total + ' ch' : '1 ch';
      var line1 = [it.author, prog, it.words ? it.words.toLocaleString('en-US') + ' words' : ''].filter(Boolean).join(' \u00b7 ');
      var tag = ex ? (ex.grow ? 'In your library \u00b7 +' + ex.grow + ' new chapter' + (ex.grow === 1 ? '' : 's') : 'In your library \u00b7 up to date') : 'New';
      return '<button type="button" class="imx-row imx-brow' + (on ? ' on' : '') + '" data-imx="btog" data-i="' + i + '"><span class="imx-ck">' + (on ? '\u2713' : '') + '</span>' +
        '<span class="imx-tx"><b>' + esc(it.title) + '</b><small>' + esc(line1) + '</small><em>' + esc(tag) + '</em>' + sumHtml(B, it, i) + '</span>' +
        (ex ? '' : '<span class="imx-pill s-' + stKey(bst(B, i)) + '" data-imx="bcyc" data-i="' + i + '" role="button" aria-label="Change status">' + esc(BULK_LBL[bst(B, i)] || '') + '</span>') + '</button>';
    }).join('') + (rows.length > cap ? '<div class="imx-note">Showing the first ' + cap + '. Search to narrow it down.</div>' : '') : '<div class="imx-empty">Nothing matches.</div>';
    var add = 0, upd = 0;
    B.sel.forEach(function (i) { if (B.exist[i]) upd++; else add++; });
    var c = $('#imx-bcount'); if (c) c.textContent = B.sel.size + ' of ' + B.items.length + ' selected';
    var go = $('[data-imx="bgo"]');
    if (go) {
      var parts = []; if (add) parts.push('Add ' + add); if (upd) parts.push('Update ' + upd);
      go.textContent = parts.length ? parts.join(' \u00b7 ') : 'Nothing selected'; go.disabled = !parts.length;
    }
    var selNew = []; B.sel.forEach(function (i) { if (!B.exist[i]) selNew.push(i); });
    var common = selNew.length && selNew.every(function (i) { return bst(B, i) === bst(B, selNew[0]); }) ? bst(B, selNew[0]) : '';
    Array.prototype.forEach.call(root.querySelectorAll('[data-imx="bst"]'), function (c2) { c2.classList.toggle('on', c2.dataset.v === common); c2.disabled = !selNew.length; });
  }
  function bulkGo() {
    var B = S.bulk, b = bridge(); if (!B || !b || !b.ao3Bulk) { goStart('Something went wrong on our side. Reload the app and try again.'); return; }
    var picked = []; B.items.forEach(function (it, i) { if (B.sel.has(i)) { var c = Object.assign({}, it); c.status = bst(B, i); picked.push(c); } });
    if (!picked.length) return;
    var st = B.status;
    close();
    try { b.ao3Bulk(picked, st); } catch (e) { console.warn('ao3 bulk failed', e); toast('Something went wrong while adding those fics.'); }
  }

  /* ---------- quick add from a link / share / clipboard ---------- */
  function quickAdd(raw, hint) {
    var u = ao3Link(raw), b = bridge(); if (!u || !b) return false;
    var ex = null; try { ex = b.ao3Lookup(u.id, '', ''); } catch (e) { ex = null; }
    close();
    if (ex) { toast('\u201c' + ex.title + '\u201d is already in your library.'); return true; }
    var t = parseShareTitle(hint);
    b.openAdd();
    setTimeout(function () {
      try {
        b.apply({ title: t.title, author: t.author, total: 1, current: 0, status: 'Want to Read (WTR)', storyType: 'AO3', app: 'AO3', unit: 'chapters',
          ao3: { id: u.id, url: u.url, syncedAt: Math.floor(Date.now() / 1000) },
          note: t.title ? 'Filled in from the AO3 link. Check the title and author, then save.' : 'AO3 link saved. Type the title and author, then save.' });
      } catch (e) { console.warn('ao3 quick add failed', e); }
    }, 140);
    return true;
  }
  async function pasteLink() {
    var txt0 = '';
    try { txt0 = await navigator.clipboard.readText(); } catch (e) { txt0 = ''; }
    if (!ao3Link(txt0)) { S.err = txt0 ? 'There is no AO3 work link on your clipboard.' : "Couldn't read your clipboard. Paste the link into the box instead."; render(); return; }
    quickAdd(txt0, '');
  }
  function clipBanner() {
    var sheet = document.getElementById('fb-sheet'); if (!sheet || !sheet.classList.contains('open')) return;
    if (document.getElementById('imx-clip')) return;
    var read = navigator.clipboard && navigator.clipboard.readText; if (!read) return;
    var go = function () {
      navigator.clipboard.readText().then(function (t) {
        var u = ao3Link(t); if (!u) return;
        var seen = ''; try { seen = localStorage.getItem('markd_ao3_clip_seen') || ''; } catch (e) { /* ignore */ }
        if (seen === u.id) return;
        var b = bridge(), ex = null; try { ex = b && b.ao3Lookup(u.id, '', ''); } catch (e) { ex = null; }
        if (ex) return;
        var list = document.getElementById('fb-list'); if (!list || !list.parentNode || document.getElementById('imx-clip')) return;
        var d = document.createElement('div'); d.id = 'imx-clip';
        d.innerHTML = '<span>AO3 link on your clipboard</span><button type="button" data-c="add">Add it</button><button type="button" data-c="x" aria-label="Dismiss">\u2715</button>';
        d.addEventListener('click', function (e) {
          var k = e.target.getAttribute && e.target.getAttribute('data-c'); if (!k) return;
          try { localStorage.setItem('markd_ao3_clip_seen', u.id); } catch (e2) { /* ignore */ }
          d.remove();
          if (k === 'add') quickAdd(t, '');
        });
        list.parentNode.insertBefore(d, list);
      }).catch(function () { /* no permission or tab not focused: stay quiet */ });
    };
    /* Only look when the browser already allows it, so nobody gets a permission prompt they didn't ask for. */
    try {
      navigator.permissions.query({ name: 'clipboard-read' }).then(function (r) { if (r.state === 'granted') go(); }, function () { /* unsupported */ });
    } catch (e) { /* unsupported */ }
  }
  function watchAddSheet() {
    var sheet = document.getElementById('fb-sheet'); if (!sheet || sheet._imxWatch) return;
    sheet._imxWatch = true;
    var was = sheet.classList.contains('open');
    new MutationObserver(function () {
      var now = sheet.classList.contains('open');
      if (now && !was) setTimeout(clipBanner, 350);
      if (!now) { var d = document.getElementById('imx-clip'); if (d) d.remove(); }
      was = now;
    }).observe(sheet, { attributes: true, attributeFilter: ['class'] });
  }
  /* Android "Share to Markd.": the manifest sends ?share_url=...&share_title=... to the app */
  function readIncomingShare() {
    var raw = '', hint = '';
    try {
      var p = new URLSearchParams(location.search);
      raw = [p.get('share_url'), p.get('share_text'), p.get('url'), p.get('text')].filter(Boolean).join(' ');
      hint = p.get('share_title') || p.get('title') || '';
    } catch (e) { return; }
    if (!ao3Link(raw)) return;
    try { history.replaceState({}, document.title, location.pathname + location.hash); } catch (e) { /* ignore */ }
    var tries = 0, t = setInterval(function () {
      var home = document.getElementById('home-view'), sp = document.getElementById('mk-splash');
      var splashUp = sp && sp.offsetParent !== null && getComputedStyle(sp).display !== 'none' && getComputedStyle(sp).opacity !== '0';
      if (++tries > 300) { clearInterval(t); return; }
      if (!home || home.style.display !== 'flex' || splashUp || !bridge() || document.getElementById('mk-lifemail')) return;
      clearInterval(t);
      quickAdd(raw, hint);
    }, 400);
  }

  /* ---------- AO3 review screen ---------- */
  function reviewHtml() {
    var A = S.ao3, M = A.meta;
    var facts = [M.open ? (M.posted + (M.posted === 1 ? ' chapter' : ' chapters') + ' so far') : M.total > 1 ? (M.posted + '/' + M.total + ' chapters') : '1 chapter', M.words ? M.words.toLocaleString('en-US') + ' words' : ''].filter(Boolean).join(' \u00b7 ');
    return '<div class="imx-top"><span class="imx-cv" id="imx-prev"></span><span class="imx-tx"><b>' + esc(M.title) + '</b>' +
      '<small>' + esc(M.author ? 'by ' + M.author : 'Author not found') + '</small>' +
      (M.series ? '<small>' + esc(M.series + (M.seriesNum ? ' \u00b7 Part ' + M.seriesNum : '')) + '</small>' : '') +
      '<em>' + esc(facts) + '</em></span></div>' +
      (M.summary ? '<div class="imx-sec"><h4>Summary</h4><p class="imx-sum">' + esc(M.summary) + '</p></div>' : '') +
      '<div class="imx-sec"><h4>Cover</h4><div class="imx-covs" id="imx-covs"></div><p class="imx-covnote" id="imx-covnote"></p></div>' +
      (M.tags.length ? '<div class="imx-sec"><div class="imx-sec-h"><h4>Tags to keep as tropes<em id="imx-tagn"></em></h4><span><button type="button" data-imx="tagall">All</button><button type="button" data-imx="tagnone">None</button></span></div>' +
        '<div class="imx-tags">' + M.tags.map(function (t, i) { return '<button type="button" class="imx-tag" data-imx="tag" data-i="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="imx-foot"><button type="button" class="imx-go" data-imx="ao3use">Use this fic</button></div>';
  }
  function paintTags() {
    var A = S.ao3; if (!A) return;
    Array.prototype.forEach.call(root.querySelectorAll('.imx-tag'), function (b) { b.classList.toggle('on', A.sel.has(+b.dataset.i)); });
    var n = $('#imx-tagn'); if (n) n.textContent = A.sel.size + '/' + A.meta.tags.length;
  }
  function paintCovs() {
    var A = S.ao3, box = $('#imx-covs'); if (!A || !box) return;
    var h = '<button type="button" class="imx-cc none' + (A.pick < 0 ? ' on' : '') + '" data-imx="cov" data-i="-1">No cover<span class="imx-tick">\u2713</span></button>';
    A.imgs.forEach(function (im, i) {
      h += '<button type="button" class="imx-cc' + (A.pick === i ? ' on' : '') + '" data-imx="cov" data-i="' + i + '" aria-label="Use this image as the cover">' +
        '<img src="' + esc(im.thumb) + '" alt="" referrerpolicy="no-referrer">' + '<small>' + (im.raw ? 'linked' : im.kb + ' KB') + '</small><span class="imx-tick">\u2713</span></button>';
    });
    box.innerHTML = h;
    var note = $('#imx-covnote');
    if (note) {
      var msg = '';
      if (A.loading) msg = A.meta.imgs.length ? ('Looking at the images in the file\u2026 ' + Math.min(A.done, A.meta.imgs.length) + '/' + A.meta.imgs.length + ' ') : '';
      else if (!A.imgs.length) msg = A.meta.imgs.length ? 'None of the images in this file could be used.' : 'No images found in this file. A cover will be generated for you.';
      else if (A.imgs.length > 1 && A.pick < 0) msg = 'Tap the image you want as the cover.';
      else if (A.imgs.length === 1 && A.imgs[0].raw) msg = 'The site hosting this image blocks copying it, so the original link is used instead of a small WebP.';
      else if (A.imgs.length) msg = 'Pictures are shrunk to WebP, 50 KB or less.';
      note.innerHTML = esc(msg) + (A.loading && A.meta.imgs.length ? '<a href="#" data-imx="skipimg" style="color:var(--terracotta);font-weight:700">Skip</a>' : '');
    }
    var pv = $('#imx-prev');
    if (pv) { var sel = A.pick >= 0 ? A.imgs[A.pick] : null; pv.innerHTML = sel ? '<img src="' + esc(sel.thumb) + '" alt="" referrerpolicy="no-referrer">' : ''; }
  }

  /* ---------- actions ---------- */
  function chooseFile(accept, handler) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.style.display = 'none';
    inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.remove(); if (f) handler(f); });
    document.body.appendChild(inp);
    inp.click();
  }
  function chooseFiles(accept, handler) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.multiple = true; inp.style.display = 'none';
    inp.addEventListener('change', function () { var fs = inp.files ? Array.prototype.slice.call(inp.files) : []; inp.remove(); if (fs.length) handler(fs); });
    document.body.appendChild(inp);
    inp.click();
  }
  var ERR = {
    nouser: "I couldn't find that AniList user. Check the spelling and try again.",
    private: 'That AniList list is private. Make it public in your AniList settings, then try again.',
    busy: 'AniList is busy right now. Wait a minute and try again.',
    empty: 'There is nothing on that list yet.',
    anime: 'That looks like your anime list. Export your manga list from MyAnimeList instead.',
    bad: "That doesn't look like a MyAnimeList export file.",
    gz: "This browser can't open .gz files. Unzip it first, then choose the .xml file.",
    notao3: "That doesn't look like an AO3 page. For one fic use Download, then HTML. For many, save your Bookmarks or History page."
  };
  function errMsg(e, fallback) {
    var m = e && e.message;
    if (ERR[m]) return ERR[m];
    return fallback;
  }

  async function doAniList() {
    var inp = $('#imx-user'), user = (inp ? inp.value : '').trim().replace(/^@/, '');
    if (!user) { S.err = 'Type your AniList username first.'; render(); return; }
    var seq = ++S.seq;
    busy('Getting your AniList list\u2026');
    try {
      var items = await alList(user);
      if (seq !== S.seq) return;
      if (!items.length) { goStart(ERR.empty); return; }
      try { localStorage.setItem('markd_anilist_user', user); } catch (e) { /* ignore */ }
      S.items = items; S.q = ''; S.filter = 'all'; S.view = 'pick'; render();
    } catch (e) {
      if (seq !== S.seq) return;
      goStart(errMsg(e, "Couldn't reach AniList. Check your connection and try again."));
    }
  }
  async function doMal(file) {
    var seq = ++S.seq;
    busy('Reading your list\u2026');
    try {
      var items = parseMal(await readText(file));
      if (seq !== S.seq) return;
      S.items = items; S.q = ''; S.filter = 'all'; S.view = 'pick'; render();
    } catch (e) {
      if (seq !== S.seq) return;
      goStart(errMsg(e, "Couldn't read that file. Export your manga list again and retry."));
    }
  }
  /* Chrome on Android saves "Download page" as .mhtml: pull the HTML part out of it */
  function mhtmlToHtml(text) {
    if (!/^(?:From|Subject|MIME-Version|Date|Snapshot-Content-Location)\s*:/mi.test(text.slice(0, 2000)) || !/multipart\/related/i.test(text.slice(0, 4000))) return text;
    var bm = text.match(/boundary="?([^"\r\n;]+)"?/i); if (!bm) return text;
    var parts = text.split('--' + bm[1]);
    for (var i = 0; i < parts.length; i++) {
      var sp = parts[i].search(/\r?\n\r?\n/); if (sp < 0) continue;
      var head = parts[i].slice(0, sp), body = parts[i].slice(sp).replace(/^\r?\n\r?\n/, '');
      if (!/content-type:\s*text\/html/i.test(head)) continue;
      var cs = (head.match(/charset="?([\w-]+)/i) || [])[1] || 'utf-8';
      var enc = ((head.match(/content-transfer-encoding:\s*([\w-]+)/i) || [])[1] || '').toLowerCase();
      var bytes;
      if (enc === 'base64') { var bin = atob(body.replace(/\s+/g, '')); bytes = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k); }
      else if (enc === 'quoted-printable') {
        var q = body.replace(/=\r?\n/g, ''), out = [];
        for (var j = 0; j < q.length; j++) {
          var c = q.charCodeAt(j);
          if (c === 61 && /^[0-9A-Fa-f]{2}$/.test(q.substr(j + 1, 2))) { out.push(parseInt(q.substr(j + 1, 2), 16)); j += 2; }
          else if (c < 128) out.push(c);
          else { var u = unescape(encodeURIComponent(q.charAt(j))); for (var m = 0; m < u.length; m++) out.push(u.charCodeAt(m)); }
        }
        bytes = new Uint8Array(out);
      } else return body;
      try { return new TextDecoder(cs).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
    }
    return text;
  }
  async function doAo3(file) {
    var seq = ++S.seq;
    busy('Reading the file on your device\u2026');
    try {
      var text = mhtmlToHtml(await file.text());
      if (/class="[^"]*\bblurb\b/i.test(text) && !/id=["']preface["']/i.test(text)) {
        var list = parseAo3List(text);
        if (seq !== S.seq) return;
        if (list.length) { startBulk(list); return; }
      }
      var meta = parseAo3(text);
      if (seq !== S.seq) return;
      var sel = new Set(); meta.tags.slice(0, 8).forEach(function (t, i) { sel.add(i); });
      S.skipImgs = false;
      S.ao3 = { meta: meta, imgs: [], pick: -1, touched: false, loading: meta.imgs.length > 0, done: 0, sel: sel };
      S.view = 'review'; render();
      if (meta.imgs.length) scanImages(meta.imgs, seq);
    } catch (e) {
      if (seq !== S.seq) return;
      goStart(errMsg(e, "Couldn't read that file. Try downloading the fic as HTML again."));
    }
  }
  var MAX_FILES = 50;
  function itemFromSingle(M) {
    return { workId: M.workId, url: 'https://archiveofourown.org/works/' + M.workId, title: M.title, author: M.author || 'Anonymous',
      fandoms: M.fandoms || [], ships: M.ships || [], tags: M.tags || [], rating: M.rating || '', words: M.words || 0,
      posted: Math.max(1, M.posted || 1), total: Math.max(1, M.total || 1), open: !!M.open, summary: M.summary || '', note: '', updated: '',
      series: M.series || '', seriesNum: M.seriesNum || '', language: M.language || '', year: M.year || '',
      warnings: M.warnings || [], category: M.category || [], characters: M.characters || [], published: M.published || '', completed: M.completed || '', updated: M.updated || '' };
  }
  async function doAo3Many(files) {
    var seq = ++S.seq, over = files.length > MAX_FILES;
    if (over) files = files.slice(0, MAX_FILES);
    var byId = {}, order = [], bad = 0, noId = 0;
    try {
      for (var f = 0; f < files.length; f++) {
        if (seq !== S.seq) return;
        busy('Reading file ' + (f + 1) + ' of ' + files.length + '\u2026');
        await new Promise(function (r) { setTimeout(r, 0); });
        try {
          var text = mhtmlToHtml(await files[f].text());
          var isList = /class="[^"]*\bblurb/i.test(text) && !/id=["']preface["']/i.test(text);
          var found = isList ? parseAo3List(text) : [itemFromSingle(parseAo3(text))];
          if (!found.length) { bad++; continue; }
          found.forEach(function (it) {
            if (!it.workId) { noId++; return; }
            if (!byId[it.workId]) { byId[it.workId] = it; order.push(it.workId); }
            else if (!isList) { byId[it.workId] = it; }   /* a full fic file beats a list line */
          });
        } catch (e) { bad++; }
      }
    } catch (e) { if (seq !== S.seq) return; goStart(errMsg(e, "Couldn't read those files.")); return; }
    if (seq !== S.seq) return;
    var list = order.map(function (id) { return byId[id]; });
    if (!list.length) { goStart("I couldn't find any AO3 fics in those files. Choose HTML or MHTML files saved from AO3."); return; }
    startBulk(list, files.length + (files.length === 1 ? ' file' : ' files'));
    var notes = [];
    if (over) notes.push('Only the first ' + MAX_FILES + ' files were read.');
    if (bad) notes.push(bad + (bad === 1 ? ' file' : ' files') + " couldn't be read.");
    if (noId) notes.push(noId + (noId === 1 ? ' fic' : ' fics') + ' without an AO3 work id ' + (noId === 1 ? 'was' : 'were') + ' skipped.');
    if (notes.length) setTimeout(function () { toast(notes.join(' ')); }, 250);
  }
  async function pickItem(i) {
    var it = S.items[i]; if (!it) return;
    var seq = ++S.seq, d = null, soft = '';
    busy('Getting details and the cover\u2026');
    try { d = it.src === 'al' ? await alDetail(it.id) : await malDetail(it.id); } catch (e) { d = null; }
    if (seq !== S.seq) return;
    if (!d) soft = "Couldn't reach " + (it.src === 'al' ? 'AniList' : 'MyAnimeList') + ' for the cover and details, so only the basics came in.';
    var cover = '';
    if (d && d.coverUrl) {
      busy('Fitting the cover\u2026');
      cover = (await coverData(d.coverUrl)) || d.coverUrl;
      if (seq !== S.seq) return;
    } else if (it.thumb) cover = it.thumb;
    var total = it.total > 0 ? it.total : (d && d.chapters > 0 ? d.chapters : 0);
    if (!total) total = Math.max(it.read, 1);
    var meta = {
      title: (d && d.title) || it.title, author: (d && d.author) || '', synopsis: (d && d.synopsis) || '', year: (d && d.year) || '',
      total: total, current: it.read, status: it.status, storyType: (d && d.type) || it.type || 'Manga', unit: 'chapters',
      genres: (d && d.genres) || [], tropes: (d && d.tropes) || [], cover: cover,
      rating: it.score ? Math.round(it.score) / 2 : 0, startDate: it.start, endDate: it.end
    };
    var notes = [soft, (!it.total && !(d && d.chapters)) ? 'Total chapters are not listed, so check the numbers.' : ''].filter(Boolean);
    finish(meta, notes.join(' '));
  }
  function useAo3() {
    var A = S.ao3; if (!A) return;
    var M = A.meta, pick = A.pick >= 0 ? A.imgs[A.pick] : null, br = bridge();
    var ao3 = M.workId ? { id: M.workId, url: 'https://archiveofourown.org/works/' + M.workId, words: M.words || 0, wip: !!M.open, syncedAt: Math.floor(Date.now() / 1000), rating: M.rating || '', fandoms: (M.fandoms || []).slice(0, 12), ships: (M.ships || []).slice(0, 20), tags: (M.tags || []).slice(0, 100),
      warnings: (M.warnings || []).slice(0, 10), category: (M.category || []).slice(0, 6), characters: (M.characters || []).slice(0, 30), language: M.language || '', published: M.published || '', completed: M.completed || '', updated: M.updated || '' } : null;
    /* A fic that is already on the shelf gets its chapters and word count refreshed instead of a second copy. */
    var ex = null; try { ex = ao3 && br && br.ao3Lookup ? br.ao3Lookup(M.workId, '', '') : null; } catch (e) { ex = null; }
    if (ex && br.ao3Bulk) {
      close();
      br.ao3Bulk([itemFromSingle(M)], 'Want to Read (WTR)');
      return;
    }
    var syn = M.summary + (M.words ? (M.summary ? '\n\n' : '') + M.words.toLocaleString('en-US') + ' words' : '');
    var keep = []; M.tags.forEach(function (t, i) { if (A.sel.has(i)) keep.push(t); });
    finish({
      title: M.title, author: M.author, synopsis: syn, year: M.year, total: M.total, current: 0, storyType: 'AO3', app: 'AO3', unit: 'chapters',
      series: M.series, seriesNum: M.seriesNum, language: M.language, tropesRaw: keep, cover: pick ? (pick.data || pick.src) : '', ao3: ao3
    }, '');
  }
  function finish(meta, note) {
    var b = bridge();
    if (!b) { goStart('Something went wrong on our side. Reload the app and try again.'); return; }
    try { b.apply(meta); } catch (e) { console.warn('import apply failed', e); goStart('Could not fill in the form. Try again.'); return; }
    close();
    if (note) setTimeout(function () { toast(note); }, 250);
  }

  function act(name, el) {
    var A = S.ao3;
    switch (name) {
      case 'close': close(); break;
      case 'back': goStart(); break;
      case 'alfind': doAniList(); break;
      case 'malfile': chooseFile('.xml,.gz,application/xml,text/xml,application/gzip,application/x-gzip', doMal); break;
      case 'ao3file': chooseFiles('.html,.htm,.mhtml,.mht,text/html,multipart/related,message/rfc822', function (fs) { if (fs.length === 1) doAo3(fs[0]); else doAo3Many(fs); }); break;
      case 'filter': S.filter = el.dataset.f; renderList(); break;
      case 'pick': pickItem(+el.dataset.i); break;
      case 'tag': if (A) { var i = +el.dataset.i; if (A.sel.has(i)) A.sel.delete(i); else A.sel.add(i); paintTags(); } break;
      case 'tagall': if (A) { A.meta.tags.forEach(function (t, i) { A.sel.add(i); }); paintTags(); } break;
      case 'tagnone': if (A) { A.sel.clear(); paintTags(); } break;
      case 'cov': if (A) { A.pick = +el.dataset.i; A.touched = true; paintCovs(); } break;
      case 'skipimg': S.skipImgs = true; if (A) { A.loading = false; if (!A.touched && A.imgs.length === 1) A.pick = 0; paintCovs(); } break;
      case 'ao3use': useAo3(); break;
      case 'ao3link': { var li = $('#imx-link'), v = li ? li.value : ''; if (!ao3Link(v)) { S.err = 'That is not an AO3 work link. It should look like archiveofourown.org/works/12345.'; render(); break; } quickAdd(v, ''); break; }
      case 'ao3paste': pasteLink(); break;
      case 'btog': if (S.bulk) { var bi = +el.dataset.i; if (S.bulk.sel.has(bi)) S.bulk.sel.delete(bi); else S.bulk.sel.add(bi); renderBulk(); } break;
      case 'bst': if (S.bulk) { S.bulk.sel.forEach(function (bi3) { if (!S.bulk.exist[bi3]) S.bulk.st[bi3] = el.dataset.v; }); renderBulk(); } break;
      case 'bsum': if (S.bulk) { var si = +el.dataset.i; if (S.bulk.open.has(si)) S.bulk.open.delete(si); else S.bulk.open.add(si); renderBulk(); } break;
      case 'bcyc': if (S.bulk) { var ci = +el.dataset.i, cur = bst(S.bulk, ci); S.bulk.st[ci] = BULK_ORDER[(BULK_ORDER.indexOf(cur) + 1) % BULK_ORDER.length]; renderBulk(); } break;
      case 'ball': if (S.bulk) { S.bulk.items.forEach(function (x, bi2) { S.bulk.sel.add(bi2); }); renderBulk(); } break;
      case 'bnone': if (S.bulk) { S.bulk.sel.clear(); renderBulk(); } break;
      case 'bgo': bulkGo(); break;
      default: break;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchAddSheet); else watchAddSheet();
  readIncomingShare();
  window.MkImport = { open: open, close: close, quickAdd: quickAdd, _t: { parseAo3List: parseAo3List, parseShareTitle: parseShareTitle, ao3Link: ao3Link, parseMal: parseMal, parseAo3: parseAo3, squeeze: squeeze, alType: alType, flipName: flipName, cleanText: cleanText } };
})();
