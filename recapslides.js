/* recapslides.js — satu-satunya gambar slide recap monthly / quarter / mid-year.
   Dipakai story viewer (recapstory.html) DAN pop up download (recap.js), jadi hasilnya selalu sama.
   Kanvas logis 1080x1920. S = data dari storyData() di recap.js. */
const W = 1080, H = 1920, CREAM = '#F6F1E9', SOFT = '#F6E3C4';
let FD = 'serif', FB = 'sans-serif';
const IMG = new Map();

const rgb = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c || '#888'; const h = x.fillStyle; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const dim = (c, k) => hex(rgb(c).map(v => v * k));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const on = c => lum(c) > .24 ? '#17100F' : '#FFFDF9';

function theme(t) {
  return { bg: [dim(t.p, .45), dim(t.p, .8), dim(t.g, .7), dim(t.s, .6)], c2: dim(t.s, .6), c3: dim(t.p, .85), p: t.p, g: t.g, s: t.s };
}

/* ---------- teks: selalu dikecilkan / dibungkus supaya tidak keluar frame ---------- */
const font = (size, o = {}) => `${o.it ? 'italic ' : ''}${o.w || 700} ${size}px ${o.body ? FB : FD}`;
function wrap(c, s, max) {
  const out = []; let line = '';
  for (const word of String(s).split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (c.measureText(next).width <= max || !line) line = next; else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  return out;
}
/* y = baseline baris pertama; mengembalikan baseline setelah baris terakhir */
function text(c, s, x, y, o = {}) {
  let size = o.size || 40; const max = o.max || 960, lines = o.lines || 1, min = o.min || 20;
  c.save(); c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = o.color || CREAM;
  if (o.ls && 'letterSpacing' in c) c.letterSpacing = o.ls + 'px';
  let arr;
  for (;;) {
    c.font = font(size, o); arr = lines > 1 ? wrap(c, s, max) : [String(s)];
    if ((arr.length <= lines && arr.every(l => c.measureText(l).width <= max)) || size <= min) break;
    size -= 2;
  }
  if (arr.length > lines) { arr = arr.slice(0, lines); arr[lines - 1] += '…'; }
  arr = arr.map(l => { let t = l; while (t.length > 2 && c.measureText(t).width > max) t = t.slice(0, -2).trimEnd() + '…'; return t; });
  const lh = size * (o.lh || 1.18);
  arr.forEach((l, i) => c.fillText(l, x, y + i * lh));
  c.restore();
  return y + (arr.length - 1) * lh;
}
const box = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
function shadowBox(c, x, y, w, h, r, fill) {
  c.save(); c.shadowColor = 'rgba(0,0,0,.42)'; c.shadowBlur = 34; c.shadowOffsetY = 18; box(c, x, y, w, h, r, fill); c.restore();
}
function cover(c, b, x, y, w, h, rot = 0, r = 16) {
  c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180);
  shadowBox(c, -w / 2, -h / 2, w, h, r, b.color || '#5b3a40');
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.clip();
  const im = IMG.get(b.src);
  if (im) { const k = Math.max(w / im.width, h / im.height); c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }
  else text(c, b.title, 0, -h * .08, { size: w * .14, max: w * .84, lines: 4, color: '#fff', it: 1 });
  c.restore();
}
/* susunan simetris di dalam area (top..top+h). 1 tengah, 2 kipas, 3 tengah + kanan kiri, 4 = 2+2, 5 = 3 atas + 2 bawah */
function fan(c, books, top, h) {
  const n = Math.min(5, books.length); if (!n) return;
  const row = (list, cy, cw) => {
    const ch = cw * 1.5;
    if (list.length === 1) cover(c, list[0], 540, cy, cw, ch, -3);
    else if (list.length === 2) { cover(c, list[0], 540 - cw * .43, cy + 8, cw, ch, -8); cover(c, list[1], 540 + cw * .43, cy + 8, cw, ch, 8); }
    else {
      cover(c, list[1], 540 - cw * .82, cy + 30, cw * .9, ch * .9, -10);
      cover(c, list[2], 540 + cw * .82, cy + 30, cw * .9, ch * .9, 10);
      cover(c, list[0], 540, cy - 8, cw, ch, 0);
    }
  };
  const mid = top + h / 2;
  if (n <= 3) return row(books.slice(0, n), mid, Math.min(n === 1 ? 640 : n === 2 ? 480 : 360, h / 1.6));
  const cw = Math.min(n === 4 ? 370 : 350, (h - 40) / 3.1), ch = cw * 1.5;
  const first = n === 4 ? 2 : 3;
  row(books.slice(0, first), top + ch / 2 + 20, cw);
  row(books.slice(first, n), top + h - ch / 2 - 20, cw);
}

/* ---------- rangka slide ---------- */
function background(c, S, k) {
  c.fillStyle = k.bg[0]; c.fillRect(0, 0, W, H);
  [[220, 420, 900, k.bg[1]], [900, 800, 800, k.bg[2]], [420, 1600, 900, k.bg[3]]].forEach(([x, y, r, col]) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r), [a, b, d] = rgb(col);
    g.addColorStop(0, `rgba(${a},${b},${d},.85)`); g.addColorStop(1, `rgba(${a},${b},${d},0)`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
  c.fillStyle = 'rgba(14,7,10,.2)'; c.fillRect(0, 0, W, H);
}
function chrome(c, S, n, total) {
  text(c, S.tag, 62, 138, { size: 34, body: 1, align: 'left', color: SOFT, ls: 5, max: 600 });
  text(c, `${n} / ${total}`, W - 62, 138, { size: 34, body: 1, align: 'right', color: SOFT, ls: 4, max: 300 });
  text(c, 'Markd.', 540, 1872, { size: 46, it: 1 });
}
/* judul besar + kalimat; mengembalikan y bawah header */
function head(c, title, sub, size = 138) {
  text(c, title, 540, 290, { size, it: 1, max: 960 });
  return text(c, sub, 540, 372, { size: 52, it: 1, w: 600, max: 920, lines: 3 }) + 30;
}
function chips(c, list, k, y, size = 42) {
  const h = size * 2.1, gap = 20, rows = [[]]; let used = 0;
  c.font = font(size, { body: 1 });
  list.forEach((s, i) => {
    let t = String(s); while (t.length > 4 && c.measureText(t).width > 860) t = t.slice(0, -2) + '…';
    const w = c.measureText(t).width + size * 1.6;
    if (used + w > 960 && used) { rows.push([]); used = 0; }
    rows[rows.length - 1].push({ t, w, i }); used += w + gap;
  });
  const fills = [CREAM, mix(k.g, '#ffffff', .6), k.c2, k.c3, SOFT];
  rows.forEach((r, j) => {
    let x = 540 - (r.reduce((a, b) => a + b.w, 0) + gap * (r.length - 1)) / 2;
    r.forEach(p => {
      const f = fills[p.i % fills.length];
      shadowBox(c, x, y + j * (h + gap), p.w, h, h / 2, f);
      text(c, p.t, x + p.w / 2, y + j * (h + gap) + h / 2 + size * .35, { size, body: 1, color: on(f), max: p.w - 20 });
      x += p.w + gap;
    });
  });
  return y + rows.length * (h + gap);
}
function stat(c, x, y, w, h, value, label, fill) {
  shadowBox(c, x, y, w, h, 40, fill);
  text(c, value, x + w / 2, y + h * .57, { size: h * .46, color: on(fill), max: w - 36 });
  text(c, label, x + w / 2, y + h * .82, { size: 30, body: 1, color: on(fill), max: w - 30 });
}

/* ---------- slide ---------- */
const DRAW = {
  cover(c, S, k) {
    text(c, `MARKD. ${S.kind} RECAP`, 70, 250, { size: 36, body: 1, align: 'left', color: SOFT, ls: 8, max: 940 });
    const words = S.mode === 'half' ? ['Your ' + S.year, 'halfway.'] : ['Your ' + S.name, 'in pages.'];
    text(c, words[0], 66, 420, { size: 180, align: 'left', max: 950 });
    text(c, words[1], 66, 600, { size: 180, align: 'left', it: 1, color: SOFT, max: 950 });
    c.save(); c.globalAlpha = .1; text(c, String(S.year), 540, 1350, { size: 520, max: 1040 }); c.restore();
    fan(c, S.top, 680, 1100);
  },

  tally(c, S, k) {
    text(c, `${S.up} TALLY`, 540, 225, { size: 36, body: 1, color: SOFT, ls: 8 });
    text(c, S.n, 540, 455, { size: 270 });
    text(c, `${S.n === 1 ? 'world' : 'different worlds'} you wandered through this ${S.per}.`, 540, 540, { size: 50, it: 1, w: 600, color: SOFT, max: 940 });
    let top = 580;
    if (S.delta) { chips(c, [S.delta], k, 590, 36); top = 675; }
    const all = S.books, n = all.length, area = 1540 - top;
    if (n === 1) fan(c, all, top + 20, area - 40);
    else if (n <= 5) fan(c, all, top + 20, area - 40);
    else {
      const list = all.slice(0, 20), more = S.n - list.length, avail = area - (more > 0 ? 80 : 20);
      const gap = 5, weight = list.map(b => Math.max(70, Math.min(1000, b.pages || 300)));
      const room = avail - gap * (list.length - 1);
      /* minimal 30px supaya judul terbaca, sisa ruang dibagi sebanding halaman */
      const spare = Math.max(0, room - 30 * list.length), ex = weight.map(w => w - 60), es = ex.reduce((a, b) => a + b, 0);
      const hs = ex.map(v => Math.min(140, 30 + v / es * spare));
      const total = hs.reduce((a, b) => a + b, 0) + gap * (list.length - 1);
      let y = top + (more > 0 ? 70 : 10) + (avail - total) / 2 + total;
      list.forEach((b, i) => {
        const h = hs[i], w = 590 + (i * 53 % 110), x = 60 + (700 - w) / 2;
        y -= h;
        c.save(); shadowBox(c, x, y, w, h, 9, b.color);
        c.beginPath(); c.roundRect(x, y, w, h, 9); c.clip();
        const im = IMG.get(b.src);
        if (im) { const s = Math.max(w / im.width, h / im.height); c.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); }
        c.fillStyle = 'rgba(0,0,0,.38)'; c.fillRect(x, y, w, h); c.restore();
        const size = Math.max(26, Math.min(44, h * .7));
        text(c, b.title, x + w / 2, y + h / 2 + size * .34, { size, min: 26, body: 1, color: '#fff', max: w - 36 });
        y -= gap;
      });
      if (more > 0) text(c, `+ ${more} more book${more === 1 ? '' : 's'}`, 410, y - 14, { size: 46, body: 1, color: SOFT });
      /* penggaris tinggi tumpukan */
      const ry = top + 90, rh = area - 120;
      box(c, 800, ry, 8, rh, 4, SOFT);
      for (let i = 0; i <= 12; i++) box(c, 814, ry + i * rh / 12 - 2, i % 3 ? 18 : 36, 4, 2, SOFT);
      const mid = ry + rh / 2;
      text(c, S.meters.toFixed(2) + 'm', 862, mid, { size: 90, align: 'left', max: 180 });
      text(c, 'tall stack', 862, mid + 56, { size: 36, body: 1, align: 'left', color: SOFT, max: 180 });
      text(c, S.tall, 862, mid + 110, { size: 30, body: 1, w: 500, align: 'left', max: 180, lines: 3 });
    }
    stat(c, 60, 1570, 465, 230, S.k(S.pages), 'pages turned', CREAM);
    stat(c, 555, 1570, 465, 230, S.perDay, 'books per day', mix(k.g, '#ffffff', .65));
  },

  formats(c, S, k) {
    text(c, `${S.tag} · FORMATS`, 540, 225, { size: 36, body: 1, color: SOFT, ls: 8 });
    text(c, 'Beyond Paper', 540, 380, { size: 140, it: 1 });
    text(c, 'Every story you lived in, however you took it in.', 540, 470, { size: 48, it: 1, w: 600, lines: 2, max: 900 });
    const list = S.formats, n = list.length, top = 550, h = 1190;
    const put = (f, x, y, w, rot) => {
      cover(c, f.book, x, y, w, w * 1.5, rot);
      const lw = Math.min(w + 30, 470), ly = y + w * .75 - 66;
      c.save(); c.translate(x, ly); c.rotate(rot * Math.PI / 360);
      const fill = [CREAM, mix(k.g, '#ffffff', .6), k.c2, k.c3][f.i];
      shadowBox(c, -lw / 2, 0, lw, 130, 26, fill);
      text(c, f.name, 0, 58, { size: 50, color: on(fill), max: lw - 30 });
      text(c, f.info, 0, 105, { size: 34, body: 1, color: on(fill), max: lw - 30 });
      c.restore();
    };
    if (n === 1) put(list[0], 540, top + h / 2 - 30, 620, -3);
    else if (n === 2) { put(list[0], 315, top + h / 2 - 40, 460, -6); put(list[1], 765, top + h / 2 + 40, 460, 6); }
    else {
      const cw = 350, ch = 525;
      put(list[0], 300, top + ch / 2 + 20, cw, -5); put(list[1], 780, top + ch / 2 + 50, cw, 5);
      if (n === 3) put(list[2], 540, top + h - ch / 2 - 20, cw, -2);
      else { put(list[2], 300, top + h - ch / 2 - 20, cw, 4); put(list[3], 780, top + h - ch / 2 + 5, cw, -4); }
    }
  },

  vibe(c, S, k) {
    text(c, `${S.up} MOOD`, 540, 215, { size: 36, body: 1, color: SOFT, ls: 8 });
    text(c, 'Your Vibe', 540, 370, { size: 160, it: 1 });
    const sub = text(c, S.vibeLine, 540, 460, { size: 52, it: 1, w: 600, lines: 3, max: 930 });
    const g = S.genres, n = g.length;
    let y = sub + 55;
    const bottom = S.tropes.length ? 1400 : 1680;
    if (n) {
      const h = Math.min(n === 1 ? 560 : n === 2 ? 390 : 300, (bottom - y) / n);
      y += (bottom - y - h * n) / 2;
      g.forEach((v, i) => {
        const fill = [CREAM, k.c2, k.c3][i];
        c.save(); c.translate(540, y + i * h + h / 2); c.rotate([-1.6, 1.3, -1][i] * Math.PI / 180);
        shadowBox(c, -485, -h / 2 + 6, 970, h - 12, 52, fill);
        text(c, v.name, -430, 4, { size: 100, it: 1, align: 'left', color: on(fill), max: 500 });
        text(c, v.count + (v.count === 1 ? ' book' : ' books'), -430, 76, { size: 46, body: 1, align: 'left', color: on(fill) });
        text(c, v.pct + '%', 435, h * .24, { size: Math.min(220, h * .72), align: 'right', color: on(fill), max: 370 });
        c.restore();
      });
    } else text(c, '?', 540, 1100, { size: 600, color: SOFT });
    if (S.tropes.length) chips(c, S.tropes.slice(0, 4), k, 1435, 38);
    text(c, S.vibeNote, 540, 1795, { size: 40, it: 1, w: 600, color: SOFT, max: 940 });
  },

  standout(c, S, k) {
    const s = S.standout;
    let y = head(c, 'The Standout', 'The one you had the most to say about.');
    const h = 1280 - y - 30, w = Math.min(560, h / 1.5);
    cover(c, s.book, 540, y + 20 + w * .75, w, w * 1.5, -3);
    y = y + 30 + w * 1.5;
    y = text(c, s.book.title, 540, y + 85, { size: 72, it: 1, lines: 2, max: 960 });
    text(c, 'by ' + s.book.author, 540, y + 62, { size: 42, body: 1, w: 500, color: SOFT });
    const sy = s.quote ? 1450 : 1540;
    stat(c, 50, sy, 310, 200, s.quotes, s.quotes === 1 ? 'quote' : 'quotes', CREAM);
    stat(c, 385, sy, 310, 200, s.reviews, s.reviews === 1 ? 'review' : 'reviews', mix(k.g, '#ffffff', .65));
    stat(c, 720, sy, 310, 200, s.rating ? '★' + s.rating.toFixed(1) : '—', s.rating ? 'rating' : 'not rated', mix(k.p, '#ffffff', .75));
    if (s.quote) text(c, `“${s.quote}”`, 540, 1718, { size: 40, it: 1, w: 600, lines: 3, max: 960, min: 30 });
  },

  rhythm(c, S, k) {
    text(c, `${S.up} CADENCE`, 540, 215, { size: 36, body: 1, color: SOFT, ls: 8 });
    text(c, 'The Rhythm', 540, 365, { size: 148, it: 1 });
    text(c, S.rhythmLine, 540, 450, { size: 48, it: 1, w: 600, lines: 2, max: 940 });
    const cx = 540, cy = 790, R = 230, t = S.time;
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = '#6B4F3B'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 40; c.shadowOffsetY = 18; c.fill(); c.restore();
    c.beginPath(); c.arc(cx, cy, R - 18, 0, 7); c.fillStyle = dim(k.p, .28); c.fill();
    const ang = h => (h % 12) / 12 * Math.PI * 2 - Math.PI / 2;
    for (let i = 1; i <= 12; i++) text(c, i, cx + Math.cos(ang(i)) * (R - 62), cy + Math.sin(ang(i)) * (R - 62) + 13, { size: 36, body: 1, color: SOFT });
    if (t) {
      c.beginPath(); c.arc(cx, cy, R - 30, ang(t.hour - 3), ang(t.hour + 1)); c.strokeStyle = mix(k.p, '#ffffff', .25); c.lineWidth = 18; c.lineCap = 'round'; c.stroke();
      const hand = (a, len, lw) => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); c.strokeStyle = CREAM; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); };
      hand(ang(t.hour), R * .42, 16); hand(-Math.PI / 2, R * .6, 9);
    } else text(c, '?', cx, cy + 60, { size: 170 });
    c.beginPath(); c.arc(cx, cy, 16, 0, 7); c.fillStyle = CREAM; c.fill();
    text(c, t ? t.label : 'Time unidentified', 540, 1085, { size: 46, body: 1, color: SOFT, max: 900 });
    text(c, 'PEAK DAY', 540, 1175, { size: 34, body: 1, ls: 8, color: SOFT });
    text(c, S.peakDay || 'Unidentified', 540, 1305, { size: 150, it: 1 });
    const bs = S.books.slice(0, 6), bw = Math.min(150, (940 - 14 * (bs.length - 1)) / bs.length);
    let x = 540 - (bw * bs.length + 14 * (bs.length - 1)) / 2;
    bs.forEach((b, i) => { const bh = bw * [1.55, 1.7, 1.45][i % 3]; cover(c, b, x + bw / 2, 1610 - bh / 2, bw, bh, 0, 8); x += bw + 14; });
    shadowBox(c, 60, 1610, 960, 30, 8, '#5a3d2a');
    S.pace.forEach((p, i) => {
      const px = 60 + i * 500;
      text(c, p.name, px, 1710, { size: 34, body: 1, align: 'left', color: SOFT, max: 220 });
      text(c, p.value, px + 460, 1712, { size: 46, it: 1, align: 'right', max: 240 });
      box(c, px, 1740, 460, 14, 7, 'rgba(246,241,233,.2)');
      if (p.fill) box(c, px, 1740, Math.max(14, 460 * p.fill), 14, 7, i ? k.c2 : mix(k.p, '#ffffff', .3));
    });
  },

  afterglow(c, S, k) {
    const a = S.aura;
    head(c, 'The Afterglow', a ? `Your reading aura turned out to be ${a.title}.` : 'Your aura is still unidentified. A few more finishes will reveal it.');
    text(c, a ? a.code : '?', 540, 735, { size: 230, max: 900, color: SOFT });
    const t = S.top.slice(0, 3);
    fan(c, t, 775, 500);
    text(c, (a ? a.title : S.arch).toUpperCase(), 540, 1355, { size: 66, body: 1, ls: 6, max: 960, lines: 2 });
    if (a) text(c, a.dims, 540, 1470, { size: 44, it: 1, color: SOFT, lines: 2, max: 940 });
    if (S.moods.length) chips(c, S.moods, k, a ? 1570 : 1500, 40);
  },

  letting(c, S, k) {
    const d = S.dnf, is = d.books.length > 0;
    let y = head(c, is ? 'Letting Go' : 'Author Spotlight', is ? 'Life is too short for chapters that feel like a chore.' : S.author ? 'One voice you kept returning to.' : 'Not a single book left behind.');
    const books = (is ? d.books : S.authorBooks).slice(0, 3);
    fan(c, books, y + 30, 1180 - y);
    const big = is ? (d.pct == null ? d.books.length : d.pct + '%') : S.authorBooks.length || S.n;
    text(c, big, 540, 1460, { size: 210 });
    text(c, is ? (d.pct == null ? 'set down' : 'read before you let go, on average') : big === 1 ? 'book finished' : 'books finished', 540, 1530, { size: 42, body: 1, color: SOFT, max: 940 });
    for (let i = 0; i < 10; i++) box(c, 90 + i * 91, 1565, 80, 30, 8, i < Math.round((is ? (d.pct || 0) / 10 : 10)) ? CREAM : 'rgba(246,241,233,.2)');
    const tags = is ? d.reasons : [S.author, ...S.genres.slice(0, 2).map(g => g.name), 'Zero DNFs'].filter(Boolean);
    chips(c, tags.slice(0, 4), k, 1640, 36);
  },

  final(c, S, k) {
    c.save(); c.translate(60, 200); card(c, S, k); c.restore();
  }
};

/* kartu penutup: zine brutalist, warna & font ikut tema. Ukuran 960x1600. */
function card(c, S, k) {
  let paper = k.g; while (lum(paper) < .5) paper = mix(paper, '#ffffff', .15);
  const ink = dim(k.p, .22), acc = k.p, white = '#FFFDF9';
  const hard = (x, y, w, h, fill, off = 14, line = 7, shade = ink) => {
    c.fillStyle = shade; c.fillRect(x + off, y + off, w, h);
    c.fillStyle = fill; c.fillRect(x, y, w, h);
    c.strokeStyle = ink; c.lineWidth = line; c.strokeRect(x, y, w, h);
  };
  const t = (s, x, y, o) => text(c, s, x, y, { align: 'left', color: ink, ...o });
  const rule = y => { c.fillStyle = ink; c.fillRect(50, y, 860, 10); };
  hard(0, 0, 940, 1580, paper, 18, 9);
  c.font = font(34, { body: 1 });
  const tagText = `${S.up} ${S.year} RECAP`, tw = Math.min(700, c.measureText(tagText).width + 60);
  c.fillStyle = ink; c.fillRect(50, 46, tw, 68);
  t(tagText, 80, 93, { size: 34, body: 1, color: paper, max: tw - 60 });
  t('YOUR FINAL', 46, 255, { size: 156, max: 850 });
  t('NOTE', 46, 395, { size: 156, max: 850 });
  rule(432);
  t('TOP BOOKS', 50, 505, { size: 40, body: 1 });
  const top = S.top.slice(0, 3), x0 = 470 - (top.length * 290 - 30) / 2;
  top.forEach((b, i) => {
    const x = x0 + i * 290;
    hard(x, 535, 260, 370, ink, 12);
    cover(c, b, x + 130, 720, 246, 356, 0, 0);
    text(c, b.title, x + 130, 960, { size: 36, min: 28, lines: 2, color: ink, max: 270 });
  });
  rule(1035);
  t('TOP AUTHORS', 50, 1100, { size: 40, body: 1 });
  (S.authors.length ? S.authors : ['Unidentified']).slice(0, 3).forEach((name, i) => {
    const y = 1125 + i * 92;
    hard(50, y, 850, 72, white, 8, 5);
    c.fillStyle = ink; c.fillRect(68, y + 13, 76, 46);
    text(c, '0' + (i + 1), 106, y + 48, { size: 32, body: 1, color: paper });
    t(name, 170, y + 52, { size: 46, body: 1, max: 700 });
  });
  t('TOP GENRE', 50, 1455, { size: 34, body: 1 });
  t(String(S.topGenre || 'Unidentified').toUpperCase(), 48, 1540, { size: 80, max: 500 });
  hard(600, 1420, 300, 130, acc, 12);
  text(c, 'AVG RATING', 750, 1462, { size: 28, body: 1, color: on(acc) });
  text(c, S.avg ? S.avg.toFixed(1) + ' / 5' : '—', 750, 1528, { size: 62, color: on(acc), max: 270 });
}

/* ---------- API ---------- */
export const RS = {
  theme,
  keys(S) {
    return ['cover', 'tally', ...(S.formats.some(f => f.i > 0) ? ['formats'] : []), 'vibe', 'standout', 'rhythm', 'afterglow', 'letting', 'final'];
  },
  names: { cover: 'Cover', tally: 'Tally', formats: 'Beyond Paper', vibe: 'Your Vibe', standout: 'Standout', rhythm: 'Rhythm', afterglow: 'Afterglow', letting: 'Letting Go', final: 'Final Note' },
  async load(S) {
    FD = S.fd; FB = S.fb;
    const books = [...S.top, ...S.books, ...S.formats.map(f => f.book), S.standout.book, ...S.dnf.books, ...S.authorBooks];
    await Promise.all([...new Set(books.map(b => b.src).filter(Boolean))].map(src => IMG.has(src) ? 0 : new Promise(done => {
      const im = new Image(); im.onload = () => { IMG.set(src, im); done(); }; im.onerror = done; im.src = src;
    })));
    try { await Promise.all([`700 60px ${FD}`, `italic 700 60px ${FD}`, `italic 600 60px ${FD}`, `700 40px ${FB}`, `500 40px ${FB}`].map(f => document.fonts.load(f, 'Markd'))); } catch {}
  },
  /* bg=false: latar transparan (viewer punya latar bergerak sendiri) */
  draw(c, key, S, { t = S.colors, bg = true } = {}) {
    FD = S.fd; FB = S.fb;
    const k = theme(t), keys = this.keys(S);
    c.save();
    if (bg) background(c, S, k);
    chrome(c, S, keys.indexOf(key) + 1, keys.length);
    DRAW[key](c, S, k);
    c.restore();
  },
  drawCard(c, S) { FD = S.fd; FB = S.fb; c.save(); card(c, S, theme(S.colors)); c.restore(); }
};
