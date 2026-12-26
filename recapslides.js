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
function chrome(c, S, n, total, row) {
  if (row) {
    text(c, S.tag, 62, 122, { size: 31, body: 1, align: 'left', color: SOFT, ls: 6, max: 420 });
    text(c, `${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, W - 62, 122, { size: 31, body: 1, align: 'right', color: SOFT, ls: 4, max: 260 });
  }
  text(c, 'Markd.', 540, 1868, { size: 44, it: 1 });
}
const eyebrow = (c, s) => text(c, s, 540, 122, { size: 31, body: 1, color: SOFT, ls: 9 });
/* judul besar + kalimat; mengembalikan y bawah header */
function head(c, title, sub, size = 122) {
  text(c, title, 540, 252, { size, it: 1, max: 940 });
  return text(c, sub, 540, 325, { size: 43, it: 1, w: 600, max: 860, lines: 2 }) + 20;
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
    text(c, `MARKD. ${S.kind} RECAP`, 66, 130, { size: 31, body: 1, align: 'left', color: SOFT, ls: 8, max: 940 });
    const words = S.mode === 'half' ? ['Your ' + S.year, 'halfway.'] : ['Your ' + S.name, 'in pages.'];
    text(c, words[0], 62, 290, { size: 150, align: 'left', max: 920 });
    text(c, words[1], 62, 440, { size: 150, align: 'left', it: 1, color: SOFT, max: 920 });
    c.save(); c.globalAlpha = .1; text(c, String(S.year), 540, 1230, { size: 480, max: 1000 }); c.restore();
    c.save(); c.translate(540, 1160); c.scale(.9, .9); c.translate(-540, -1160); fan(c, S.top, 610, 1100); c.restore();
  },

  tally(c, S, k) {
    eyebrow(c, `${S.up} TALLY`);
    text(c, S.n, 540, 322, { size: 205 });
    text(c, `This ${S.per}, you wandered through ${S.n} different ${S.n === 1 ? 'world' : 'worlds'}.`, 540, 398, { size: 43, it: 1, w: 600, color: SOFT, max: 700, lines: 2 });
    if (S.delta) {
      c.font = font(33, { body: 1 }); const w = Math.min(820, c.measureText(S.delta).width + 70);
      shadowBox(c, 540 - w / 2, 500, w, 72, 36, '#241917');
      text(c, S.delta, 540, 548, { size: 33, body: 1, max: w - 40 });
    }
    const all = S.books, n = all.length;
    if (n <= 5) fan(c, all, 640, 820);
    else {
      const list = all.slice(0, 20), more = S.n - list.length, gap = 5, bottom = 1500, top = more > 0 ? 680 : 630;
      const room = bottom - top - gap * (list.length - 1);
      const ex = list.map(b => Math.max(70, Math.min(1000, b.pages || 300)) - 60), sum = ex.reduce((a, b) => a + b, 0);
      const spare = Math.max(0, room - 28 * list.length), hs = ex.map(v => Math.min(96, 28 + v / sum * spare));
      let y = bottom;
      list.forEach((b, i) => {
        const h = hs[i], w = 580 + (i * 53 % 90), x = 62 + (670 - w) / 2 + (i % 3 - 1) * 8;
        y -= h;
        c.save(); shadowBox(c, x, y, w, h, 10, b.color);
        c.beginPath(); c.roundRect(x, y, w, h, 10); c.clip();
        const im = IMG.get(b.src);
        if (im) { const q = Math.max(w / im.width, h / im.height); c.drawImage(im, x + (w - im.width * q) / 2, y + (h - im.height * q) / 2, im.width * q, im.height * q); }
        c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(x, y, w, h); c.restore();
        const size = Math.max(25, Math.min(34, h * .7));
        text(c, b.title, x + 24, y + h / 2 + size * .34, { size, min: 25, body: 1, align: 'left', color: '#fff', max: w - 48 });
        y -= gap;
      });
      if (more > 0) text(c, `+ ${more} more book${more === 1 ? '' : 's'}`, 397, y - 14, { size: 37, body: 1, color: SOFT });
      box(c, 768, 680, 6, 820, 3, SOFT);
      for (let i = 0; i <= 14; i++) box(c, 778, 680 + i * 58.4, i % 3 ? 13 : 28, 4, 2, SOFT);
      text(c, S.meters.toFixed(2) + 'm', 818, 1085, { size: 78, align: 'left', max: 215 });
      text(c, 'TALL STACK', 818, 1137, { size: 25, body: 1, align: 'left', color: SOFT, ls: 3, max: 215 });
      text(c, S.tall, 818, 1190, { size: 29, body: 1, w: 500, align: 'left', max: 210, lines: 3 });
    }
    stat(c, 62, 1565, 462, 200, S.k(S.pages), 'PAGES TURNED', CREAM);
    stat(c, 556, 1565, 462, 200, S.perDay, 'BOOKS PER DAY', mix(k.g, '#ffffff', .65));
  },

  formats(c, S, k) {
    eyebrow(c, `${S.tag} · FORMATS`);
    text(c, 'Beyond Paper', 540, 285, { size: 122, it: 1 });
    text(c, 'Every story you lived in, however you took it in.', 540, 370, { size: 43, it: 1, w: 600, lines: 2, max: 860 });
    const list = S.formats, n = list.length, top = 500, h = 1190;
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
    eyebrow(c, `${S.up} MOOD`);
    text(c, 'Your Vibe', 540, 265, { size: 135, it: 1 });
    text(c, S.vibeLine, 540, 340, { size: 43, it: 1, w: 600, lines: 2, max: 800 });
    const g = S.genres, n = g.length;
    if (n) {
      const top = 500, bottom = 1335, h = Math.min(290, (bottom - top) / n), start = top + (bottom - top - h * n) / 2;
      [...g.keys()].reverse().forEach(i => {
        const v = g[i], fill = [CREAM, k.c2, k.c3][i];
        c.save(); c.translate(540, start + i * h + h / 2); c.rotate([-2, 1.4, -1][i] * Math.PI / 180);
        shadowBox(c, -475, -h / 2 - 4, 950, h + 8, 48, fill);
        text(c, v.count + (v.count === 1 ? ' BOOK' : ' BOOKS'), -420, -38, { size: 29, body: 1, align: 'left', color: on(fill), ls: 5 });
        text(c, v.name, -420, 54, { size: 84, it: 1, align: 'left', color: on(fill), max: 500 });
        text(c, v.pct + '%', 425, 54, { size: 160, align: 'right', color: on(fill), max: 330 });
        c.restore();
      });
    } else text(c, '?', 540, 1050, { size: 560, color: SOFT });
    /* kaki: kalimat di kiri, trope bertumpuk di kanan (seperti layout awal) */
    text(c, S.vibeNote, 62, 1505, { size: 41, it: 1, w: 600, align: 'left', max: 330, lines: 4 });
    S.tropes.slice(0, 4).forEach((t, i) => {
      const fill = [CREAM, mix(k.g, '#ffffff', .6), k.c2, k.c3][i];
      c.font = font(31, { body: 1 });
      const w = Math.min(580, c.measureText(t).width + 56), y = 1430 + i * 90;
      shadowBox(c, 1018 - w, y, w, 74, 37, fill);
      text(c, t, 1018 - w / 2, y + 48, { size: 31, min: 24, body: 1, color: on(fill), max: w - 40 });
    });
  },

  standout(c, S, k) {
    const s = S.standout;
    head(c, 'The Standout', 'The one you had the most to say about.');
    const w = 430, h = w * 1.5;
    cover(c, s.book, 540, 735, w, h, -3);
    if (s.rating) {
      const fill = mix(k.p, '#ffffff', .12);
      c.save(); c.translate(760, 430); c.rotate(6 * Math.PI / 180);
      shadowBox(c, -125, -38, 250, 76, 12, fill);
      text(c, `★ ${s.rating.toFixed(1)} · FAVORITE`, 0, 11, { size: 29, body: 1, color: on(fill), max: 220 });
      c.restore();
    }
    const top = 1115, ink = '#241917';
    shadowBox(c, 90, top, 900, 655, 36, CREAM);
    const quote = s.quote ? `“${s.quote}”` : 'No quote saved from this one yet.';
    /* quote ditengahkan di ruang atas kartu */
    let size = 46, lines;
    for (;;) { c.font = font(size, { it: 1, w: 600 }); lines = wrap(c, quote, 800); if (lines.length <= 5 || size <= 32) break; size -= 2; }
    const qy = top + 195 - (Math.min(5, lines.length) - 1) * size * .59 + size * .3;
    text(c, quote, 540, qy, { size, min: size, it: 1, w: 600, lines: 5, max: 800, color: ink });
    box(c, 390, top + 392, 300, 3, 1, 'rgba(36,25,23,.2)');
    text(c, s.book.title, 540, top + 465, { size: 55, it: 1, max: 800, min: 36, color: ink });
    text(c, 'by ' + s.book.author, 540, top + 517, { size: 31, body: 1, w: 500, max: 800, color: ink });
    [[`${s.quotes} ${s.quotes === 1 ? 'QUOTE' : 'QUOTES'}`, mix(k.g, '#ffffff', .6)], [`${s.reviews} ${s.reviews === 1 ? 'REVIEW' : 'REVIEWS'}`, '#241917']].forEach(([label, fill], i) => {
      const x = 300 + i * 250;
      box(c, x, top + 555, 230, 66, 33, fill);
      text(c, label, x + 115, top + 598, { size: 28, body: 1, color: on(fill), max: 200 });
    });
  },

  rhythm(c, S, k) {
    eyebrow(c, `${S.up} CADENCE`);
    text(c, 'The Rhythm', 540, 265, { size: 132, it: 1 });
    text(c, S.rhythmLine, 540, 340, { size: 43, it: 1, w: 600, lines: 2, max: 880 });
    let i = 0; const next = () => S.books[i++ % S.books.length];
    const plank = (x, y, w) => shadowBox(c, x, y, w, 32, 9, '#553a2c');
    const spines = (x, base, hs) => hs.forEach((h, j) => cover(c, next(), x + j * 68 + 30, base - h / 2, 60, h, 0, 6));
    const face = (x, base, w) => cover(c, next(), x + w / 2, base - w * .75, w, w * 1.5, 0, 8);
    const flat = (x, base, ws) => ws.forEach((w, j) => cover(c, next(), x, base - 24 - j * 50, w, 46, 0, 5));
    /* rak 1 + jam */
    spines(92, 750, [245, 290, 220]); face(330, 750, 195); plank(62, 750, 560);
    const cx = 838, cy = 610, R = 170, t = S.time;
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = '#6B4F3B'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 34; c.shadowOffsetY = 16; c.fill(); c.restore();
    c.beginPath(); c.arc(cx, cy, R - 15, 0, 7); c.fillStyle = dim(k.p, .28); c.fill();
    const ang = h => (h % 12) / 12 * Math.PI * 2 - Math.PI / 2;
    [12, 3, 6, 9].forEach(n => text(c, n, cx + Math.cos(ang(n)) * (R - 48), cy + Math.sin(ang(n)) * (R - 48) + 11, { size: 31, body: 1, color: SOFT }));
    if (t) {
      c.beginPath(); c.arc(cx, cy, R - 24, ang(t.hour - 3), ang(t.hour + 1)); c.strokeStyle = mix(k.p, '#ffffff', .25); c.lineWidth = 14; c.lineCap = 'round'; c.stroke();
      const hand = (a, len, lw) => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); c.strokeStyle = CREAM; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); };
      hand(ang(t.hour), R * .4, 12); hand(-Math.PI / 2, R * .58, 7);
      c.beginPath(); c.arc(cx, cy, 12, 0, 7); c.fillStyle = CREAM; c.fill();
    } else text(c, '?', cx, cy + 38, { size: 110 });
    text(c, t ? t.label : 'Time unidentified', cx, 838, { size: 31, body: 1, color: SOFT, max: 360 });
    /* rak 2: peak day di tengah-tengah tinggi baris, sebelah rak */
    text(c, 'PEAK DAY', 250, 955, { size: 30, body: 1, ls: 7, color: SOFT });
    text(c, S.peakDay || 'Unidentified', 250, 1070, { size: 118, it: 1, max: 380, min: 50 });
    flat(650, 1120, [250, 215, 180]); face(815, 1120, 180); plank(468, 1120, 550);
    /* rak 3 */
    face(92, 1455, 180); spines(410, 1455, [210, 250, 190]); flat(740, 1455, [220, 190]); plank(62, 1455, 830);
    box(c, 62, 1540, 956, 3, 1, 'rgba(246,241,233,.25)');
    S.pace.forEach((p, j) => {
      const y = 1630 + j * 100;
      text(c, p.name, 62, y, { size: 30, body: 1, align: 'left', color: SOFT, ls: 4, max: 260 });
      box(c, 345, y - 14, 420, 12, 6, 'rgba(246,241,233,.2)');
      if (p.fill) box(c, 345, y - 14, Math.max(12, 420 * p.fill), 12, 6, j ? k.c2 : mix(k.p, '#ffffff', .3));
      text(c, p.value, 1018, y + 4, { size: 42, it: 1, align: 'right', max: 230 });
    });
  },

  afterglow(c, S, k) {
    const a = S.aura;
    head(c, 'The Afterglow', a ? `Your reading aura turned out to be ${a.title}.` : 'Your aura is still unidentified. A few more finishes will reveal it.');
    c.save(); c.globalAlpha = .28; text(c, a ? a.code : '?', 540, 1130, { size: 590, max: 1010 }); c.restore();
    const t = S.top, side = (b, d) => cover(c, b, 540 + d * 235, 940, 300, 450, d * 10);
    if (t.length === 2) side(t[1], -1); else if (t.length > 2) { side(t[1], -1); side(t[2], 1); }
    cover(c, t[0], 540, 915, 360, 540, 0);
    box(c, 250, 1300, 580, 3, 1, 'rgba(246,241,233,.35)');
    text(c, (a ? a.title : S.arch).toUpperCase(), 540, 1385, { size: 46, body: 1, ls: 9, max: 900 });
    if (a) text(c, a.dims, 540, 1455, { size: 41, it: 1, color: SOFT, lines: 2, max: 900 });
    if (S.moods.length) chips(c, S.moods, k, 1575, 33);
  },

  letting(c, S, k) {
    const d = S.dnf, is = d.books.length > 0;
    const pill = is ? 'DNF' : '0 DNF';
    box(c, 470, 87, 140, 52, 26, '#241917'); text(c, pill, 540, 123, { size: 27, body: 1, ls: 3, max: 120 });
    head(c, is ? 'Letting Go' : 'Author Spotlight', is ? 'Life is too short for chapters that feel like a chore.' : S.author ? 'One voice you kept returning to.' : 'Not a single book left behind.');
    const bs = is ? d.books : S.authorBooks;
    if (bs.length === 1) cover(c, bs[0], 430, 970, 500, 750, -6);
    else { cover(c, bs[0], 270, 795, 390, 585, -7); cover(c, bs[1], 580, 1220, 390, 585, 6); }
    const big = is ? (d.pct == null ? d.books.length : d.pct + '%') : S.authorBooks.length || S.n;
    text(c, big, 920, 800, { size: 150, it: 1, max: 190 });
    text(c, is ? (d.pct == null ? 'SET DOWN' : 'AVG. STOPPED AT') : 'FINISHED', 920, 860, { size: 25, body: 1, color: SOFT, max: 200 });
    const fill = is ? (d.pct == null ? 0 : Math.round(d.pct / 10)) : 10;
    for (let i = 0; i < 10; i++) box(c, 835, 900 + i * 62, 172, 46, 10, 9 - i < fill ? CREAM : 'rgba(246,241,233,.2)');
    const tags = is ? d.reasons : [S.author, ...S.genres.slice(0, 2).map(g => g.name), 'Zero DNFs'].filter(Boolean);
    chips(c, tags.slice(0, 4), k, 1605, 31);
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
    chrome(c, S, keys.indexOf(key) + 1, keys.length, /standout|afterglow|letting/.test(key));
    DRAW[key](c, S, k);
    c.restore();
  },
  drawCard(c, S) { FD = S.fd; FB = S.fb; c.save(); card(c, S, theme(S.colors)); c.restore(); }
};
