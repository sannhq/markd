(()=>{
let qpBusy=false,qpTok=0,qpGM=null,qpSize=0,qpVibe='';const randomZine=()=>null;
const SFX = (() => {
            let ctx = null, master = null, on = false;
            function ensure() {
                if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.4; master.connect(ctx.destination); }
                if (ctx.state === 'suspended') ctx.resume();
                return ctx;
            }
            function tone(type, f0, f1, dur, vol, delay) {
                const c = ensure(); if (!c) return; const t = c.currentTime + (delay || 0);
                const o = c.createOscillator(), g = c.createGain(); o.type = type;
                o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
                g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
                o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
            }
            function noise(dur, vol, freq, q, delay) {
                const c = ensure(); if (!c) return; const t = c.currentTime + (delay || 0);
                const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
                for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
                const src = c.createBufferSource(); src.buffer = buf;
                const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
                const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
                src.connect(f); f.connect(g); g.connect(master); src.start(t);
            }
            const sounds = {
                click: () => tone('square', 1500, 900, 0.035, 0.04),
                pop: () => { tone('sine', 420, 920, 0.11, 0.16); tone('triangle', 900, 1400, 0.06, 0.05, 0.04); },
                remove: () => tone('sine', 700, 280, 0.12, 0.12),
                land: () => { tone('sine', 190, 90, 0.13, 0.18); tone('triangle', 520, 380, 0.07, 0.04, 0.02); },
                flip: () => { noise(0.15, 0.14, 2600, 0.8); noise(0.09, 0.07, 5200, 1, 0.07); },
                chime: () => { tone('triangle', 1046.5, 1046.5, 0.2, 0.08); tone('triangle', 1318.5, 1318.5, 0.2, 0.08, 0.08); tone('triangle', 1568, 1568, 0.3, 0.08, 0.16); },
                // original Y2K "ta-da" fanfare (synth arpeggio + shimmer + warm pad)
                fanfare: () => {
                    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone('triangle', f, f, 0.34, 0.1, i * 0.085); tone('sine', f * 2, f * 2, 0.26, 0.03, i * 0.085 + 0.01); });
                    [523.25, 659.25, 783.99, 1046.5].forEach(f => tone('sine', f, f, 0.95, 0.055, 0.46));
                    tone('square', 130.8, 130.8, 0.5, 0.035, 0.44);
                    [2093, 2637, 3136].forEach((f, i) => tone('sine', f, f * 1.01, 0.18, 0.025, 0.56 + i * 0.07));
                },
                heart: () => { tone('sine', 660, 990, 0.1, 0.12); tone('sine', 880, 1320, 0.14, 0.1, 0.09); tone('triangle', 1760, 1760, 0.16, 0.04, 0.17); },
                unheart: () => tone('sine', 520, 330, 0.12, 0.08),
                crank: () => { for (let i = 0; i < 7; i++) { tone('square', 340 + (i % 2) * 90, 220, 0.04, 0.05, i * 0.085); } noise(0.5, 0.05, 900, 1, 0.05); },
                rattle: () => { for (let i = 0; i < 9; i++) noise(0.05, 0.1, 1800 + Math.random() * 2500, 2, i * 0.055); },
                gumdrop: () => { tone('sine', 300, 120, 0.12, 0.2); tone('sine', 220, 110, 0.1, 0.12, 0.2); tone('triangle', 900, 700, 0.06, 0.05, 0.02); },
                ding: () => { tone('triangle', 1318.5, 1318.5, 0.32, 0.12); tone('sine', 2637, 2637, 0.2, 0.04, 0.005); tone('triangle', 988, 988, 0.4, 0.05, 0.02); },
                chord: () => { [[392, 0], [311.1, 0.01], [233.1, 0.02], [196, 0.03]].forEach(([f, d]) => { tone('square', f, f * .985, 0.42, 0.045, d); tone('triangle', f / 2, f / 2, 0.5, 0.05, d); }); },
                sparkle: () => { [1568, 1976, 2349, 2637].forEach((f, i) => tone('sine', f, f, 0.14, 0.06, i * 0.05)); }
            };
 return {play:k=>sounds[k]&&sounds[k]()};})();
function gmSVG() {
            return `<svg viewBox="0 0 260 330" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <defs>
                    <radialGradient id="gmGlass" cx=".36" cy=".28" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#e6f5fc" stop-opacity=".1"/><stop offset="1" stop-color="#bfe3f4" stop-opacity=".22"/></radialGradient>
                    <linearGradient id="gmSilver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".45" stop-color="#c9ced6"/><stop offset=".72" stop-color="#eef1f4"/><stop offset="1" stop-color="#a9b0ba"/></linearGradient>
                    <linearGradient id="gmSilverH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa3af"/><stop offset=".35" stop-color="#f6f8fa"/><stop offset=".7" stop-color="#c3c9d1"/><stop offset="1" stop-color="#8f98a4"/></linearGradient>
                    <linearGradient id="gmArch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b8591"/><stop offset="1" stop-color="#bcc3cc"/></linearGradient>
                    <radialGradient id="gmDial" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffe0ef"/><stop offset=".6" stop-color="#ff9ccb"/><stop offset="1" stop-color="#f06aa8"/></radialGradient>
                    <radialGradient id="gmPink" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffe3ef"/><stop offset="1" stop-color="#f4709f"/></radialGradient>
                    <radialGradient id="gmPinkL" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#fff2f8"/><stop offset=".7" stop-color="#ffc0da"/><stop offset="1" stop-color="#f79cc2"/></radialGradient>
                    <radialGradient id="gmBlue" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#e4f6ff"/><stop offset=".6" stop-color="#7cc4ee"/><stop offset="1" stop-color="#3d9bd8"/></radialGradient>
                    <radialGradient id="gmGreen" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#f6ffd2"/><stop offset=".55" stop-color="#8fd05a"/><stop offset="1" stop-color="#4aa044"/></radialGradient>
                    <radialGradient id="gmRed" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ff9d94"/><stop offset=".55" stop-color="#e5283a"/><stop offset="1" stop-color="#b8101f"/></radialGradient>
                    <radialGradient id="gmDonut" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffb4d6"/><stop offset="1" stop-color="#ea4f98"/></radialGradient>
                    <linearGradient id="gmFloppy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9eeff"/><stop offset="1" stop-color="#86b6ee"/></linearGradient>
                    <linearGradient id="gmCd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3e8f7"/><stop offset=".35" stop-color="#ffd3ea"/><stop offset=".7" stop-color="#dccbff"/><stop offset="1" stop-color="#c3e8f7"/></linearGradient>
                    <radialGradient id="gmStar" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff6b8"/><stop offset="1" stop-color="#ffcf3f"/></radialGradient>
                    <clipPath id="gmClip"><circle cx="130" cy="110" r="90"/></clipPath>
                </defs>
                <ellipse cx="130" cy="322" rx="84" ry="6" fill="#2a6288" opacity=".22"/>
                <g class="gm-all">
                    <path d="M76 304 V226 Q76 221 81 219 L125 199 Q130 197 135 199 L179 219 Q184 221 184 226 V304 Z" fill="url(#gmSilver)" stroke="#7d8793" stroke-width="1.6" stroke-linejoin="round"/>
                    <path d="M184 226 L196 226 Q200 226 200 230 V304 H184 Z" fill="url(#gmSilverH)" stroke="#7d8793" stroke-width="1.4" opacity=".92"/>
                    <rect x="83" y="226" width="5" height="72" rx="2" fill="#fff" opacity=".55"/>
                    <path d="M106 304 V276 Q106 260 130 260 Q154 260 154 276 V304 Z" fill="url(#gmArch)" stroke="#6f7a86" stroke-width="1.6"/>
                    <path d="M113 304 V279 Q113 267 130 267 Q147 267 147 279 V304 Z" fill="#8f99a5" opacity=".55"/>
                    <rect x="60" y="301" width="140" height="17" rx="3.5" fill="url(#gmSilver)" stroke="#7d8793" stroke-width="1.6"/>
                    <rect x="66" y="305" width="128" height="3" rx="1.5" fill="#fff" opacity=".7"/>
                    <circle cx="130" cy="110" r="90" fill="url(#gmGlass)"/>
                    <g clip-path="url(#gmClip)"><g id="gm-items"></g></g>
                    <circle cx="130" cy="110" r="90" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>
                    <circle cx="130" cy="110" r="92.5" fill="none" stroke="#9ccbe2" stroke-opacity=".55" stroke-width="1.4"/>
                    <path d="M62 82 A74 74 0 0 1 104 38" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".75"/>
                    <path d="M54 100 A78 78 0 0 1 58 88" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"/>
                    <path d="M196 140 A78 78 0 0 1 164 182" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".5"/>
                    <ellipse cx="130" cy="196" rx="44" ry="9" fill="url(#gmSilver)" stroke="#7d8793" stroke-width="1.5"/>
                    <path d="M92 194 Q130 206 168 194 L172 203 Q130 216 88 203 Z" fill="url(#gmSilver)" stroke="#7d8793" stroke-width="1.4"/>
                    <g transform="translate(130 238)">
                        <circle r="30" fill="url(#gmSilver)" stroke="#7d8793" stroke-width="1.8"/>
                        <circle r="24" fill="url(#gmDial)" stroke="#e6609f" stroke-width="1.2"/>
                        <ellipse cx="-8" cy="-12" rx="9" ry="4" fill="#fff" opacity=".45" transform="rotate(-25 -8 -12)"/>
                        <g class="gm-knob" id="gm-knob"><rect x="-27" y="-7.5" width="54" height="15" rx="7.5" fill="url(#gmSilver)" stroke="#7d8793" stroke-width="1.6"/></g>
                        <circle r="2.4" fill="#9aa3af" stroke="#6f7a86" stroke-width="1"/>
                    </g>
                </g>
            </svg>`;
        }
        // ---- things floating in the globe (soft 3D look; a few are website-flavoured: floppy, CD, sparkle) ----
        const GM_THINGS = [
            { r: 17, svg: () => `<path d="M0 15 C-15 8 -17 -4 -12 -9 C-7 -14 7 -14 12 -9 C17 -4 15 8 0 15Z" fill="url(#gmRed)" stroke="#b8101f" stroke-width="1"/><g fill="#fff1a8" opacity=".95"><ellipse cx="-6" cy="-3" rx="1.1" ry="1.6"/><ellipse cx="2" cy="-5" rx="1.1" ry="1.6"/><ellipse cx="8" cy="-2" rx="1.1" ry="1.6"/><ellipse cx="-2" cy="2" rx="1.1" ry="1.6"/><ellipse cx="5" cy="4" rx="1.1" ry="1.6"/><ellipse cx="-7" cy="5" rx="1.1" ry="1.6"/><ellipse cx="0" cy="9" rx="1.1" ry="1.6"/></g><path d="M0 -9 L-9 -14 L-4 -9 L-7 -5 L0 -8 L7 -5 L4 -9 L9 -14Z" fill="url(#gmGreen)" stroke="#2f7d33" stroke-width=".8" stroke-linejoin="round"/><ellipse cx="-7" cy="-5.5" rx="3.6" ry="2" fill="#fff" opacity=".55" transform="rotate(-35 -7 -5.5)"/>` },
            { r: 17, svg: () => `<path d="M-5 13 Q0 17 5 13 L3 9 L-3 9Z" fill="#8fd0f3" stroke="#2f88c4" stroke-width=".8"/><path d="M0 12 C-17 9 -20 -5 -11 -12 C-5 -17 5 -17 11 -12 C20 -5 17 9 0 12Z" fill="url(#gmBlue)" stroke="#2f88c4" stroke-width="1"/><path d="M0 11 L-12 -11 M0 11 L-6 -15 M0 11 L0 -16 M0 11 L6 -15 M0 11 L12 -11" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" fill="none"/>` },
            { r: 16, svg: () => `<circle r="16" fill="url(#gmGreen)"/><path d="M-14 -3 Q-4 -12 6 -8 Q16 -4 12 6" stroke="#f3ffd0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/><path d="M-12 7 Q-2 14 8 11" stroke="#f3ffd0" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/><ellipse cx="-6" cy="-9" rx="5" ry="3" fill="#fff" opacity=".65" transform="rotate(-30 -6 -9)"/>` },
            { r: 19, svg: () => `<path d="M-6 3 C-5 -6 -1 -12 3 -15 M8 5 C7 -4 5 -11 3 -15" fill="none" stroke="#3f8a3a" stroke-width="1.8" stroke-linecap="round"/><path d="M3 -15 C9 -20 16 -17 17 -13 C11 -12 6 -12 3 -15Z" fill="url(#gmGreen)" stroke="#2f7d33" stroke-width=".8"/><circle cx="-6" cy="8" r="8" fill="url(#gmRed)" stroke="#b8101f" stroke-width="1"/><circle cx="9" cy="10" r="7.5" fill="url(#gmRed)" stroke="#b8101f" stroke-width="1"/><ellipse cx="-9" cy="5" rx="2.6" ry="1.6" fill="#fff" opacity=".65" transform="rotate(-35 -9 5)"/><ellipse cx="6.5" cy="7.5" rx="2.4" ry="1.5" fill="#fff" opacity=".65" transform="rotate(-35 6.5 7.5)"/>` },
            { r: 17, svg: () => { let c = ''; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; c += `<circle cx="${(Math.cos(a) * 10.5).toFixed(1)}" cy="${(Math.sin(a) * 10.5).toFixed(1)}" r="6.4" fill="url(#gmDonut)"/>`; } return c + `<circle r="4.3" fill="#ffd0e5" opacity=".9"/><ellipse cx="-7" cy="-11" rx="4.5" ry="2.2" fill="#fff" opacity=".55" transform="rotate(-25 -7 -11)"/>`; } },
            { r: 17, svg: () => `<path d="M0 14 C-23 1 -14 -14 0 -6 C14 -14 23 1 0 14Z" fill="url(#gmPinkL)" stroke="#e9559c" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="-8" cy="-6" rx="4.5" ry="2.4" fill="#fff" opacity=".75" transform="rotate(-35 -8 -6)"/>` },
            { r: 10, svg: () => `<circle r="10" fill="url(#gmBlue)"/><path d="M-8 1 Q-3 -8 4 -5 Q9 -2 5 4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="-4" cy="-6" rx="3" ry="1.8" fill="#fff" opacity=".7"/>` },
            { r: 14, svg: () => `<circle cx="0" cy="2" r="12.5" fill="url(#gmRed)"/><path d="M0 -6 L2.4 -9.6 L4.8 -5.8 L9 -6.2 L5.6 -3 L7 0.6 L0 -2 L-7 0.6 L-5.6 -3 L-9 -6.2 L-4.8 -5.8 L-2.4 -9.6Z" fill="#4fae4a" stroke="#2f7d33" stroke-width=".8"/><ellipse cx="-5" cy="-1.5" rx="3.2" ry="2" fill="#fff" opacity=".6" transform="rotate(-30 -5 -1.5)"/>` },
            { r: 17, svg: () => `<rect x="-14" y="-14" width="28" height="28" rx="3" fill="url(#gmFloppy)" stroke="#5b8fd0" stroke-width="1.2"/><rect x="-8" y="-14" width="16" height="9" fill="#e4e8ee" stroke="#8b97a8" stroke-width="1"/><rect x="2" y="-12.5" width="4" height="6" fill="#8b97a8"/><rect x="-10" y="0" width="20" height="13" rx="1" fill="#fff" opacity=".95"/><path d="M-7 4H6M-7 8H2" stroke="#ff69b4" stroke-width="1.5" stroke-linecap="round"/>` },
            { r: 17, svg: () => `<circle r="17" fill="url(#gmCd)" stroke="#fff" stroke-opacity=".7" stroke-width="1"/><circle r="5.6" fill="#eaf7ff" stroke="#b7d4e6" stroke-width="1"/><circle r="2" fill="#a9c9dd"/><path d="M-12 -8 A14 14 0 0 1 -3 -13.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>` },
            { r: 10, svg: () => `<path d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z" fill="url(#gmStar)" stroke="#f0b728" stroke-width="1" stroke-linejoin="round"/>` }
        ];
        const GM_SCALE = 1.22;
        const GM = { spinK: .02, cx: 130, cy: 110, R: 88, bodies: [], id: 0, raf: 0, last: 0, calm: 0, shakeUntil: 0, kickAt: 0 };
        const gmRand = (a, b) => a + Math.random() * (b - a);
        function gmStep(dt) {
            const B = GM.bodies, n = B.length, e = .5;
            for (const b of B) {
                b.vy += 720 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
                b.vx *= .9985; b.vy *= .9985; b.va *= Math.pow(GM.spinK, dt); b.va = Math.max(-200, Math.min(200, b.va));
            }
            for (let it = 0; it < 3; it++) {
                for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
                    const p = B[i], q = B[j]; let dx = q.x - p.x, dy = q.y - p.y; const min = p.r + q.r, d2 = dx * dx + dy * dy;
                    if (d2 >= min * min) continue;
                    const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, ov = min - d, mi = p.m, mj = q.m, t = mi + mj;
                    p.x -= nx * ov * mj / t; p.y -= ny * ov * mj / t; q.x += nx * ov * mi / t; q.y += ny * ov * mi / t;
                    const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
                    if (rel < 0) { const imp = -(1 + e) * rel / (1 / mi + 1 / mj); p.vx -= imp * nx / mi; p.vy -= imp * ny / mi; q.vx += imp * nx / mj; q.vy += imp * ny / mj; if (GM.spinK >= .1) { const sp = rel * .12; p.va -= sp; q.va += sp; } }
                }
                for (const b of B) {
                    const dx = b.x - GM.cx, dy = b.y - GM.cy, d = Math.hypot(dx, dy) || .01, lim = GM.R - b.r;
                    if (d > lim) {
                        const nx = dx / d, ny = dy / d; b.x = GM.cx + nx * lim; b.y = GM.cy + ny * lim;
                        const vn = b.vx * nx + b.vy * ny;
                        if (vn > 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; const tg = -b.vx * ny + b.vy * nx; if (GM.spinK >= .1) b.va += tg / b.r * 20; b.vx *= .985; b.vy *= .985; }
                    }
                }
            }
        }
        function gmKick(s) {
            GM.bodies.forEach(b => { b.vx += gmRand(-1, 1) * s; b.vy -= gmRand(.25, 1) * s * .9; b.va += gmRand(-1, 1) * s * .6; });
            GM.calm = 0; gmWake();
        }
        function gmDraw() { for (const b of GM.bodies) b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(0)})`); }
        function gmWake() {
            if (GM.raf || !GM.bodies.length) return;
            const id = GM.id; GM.last = performance.now();
            const loop = (t) => {
                if (id !== GM.id || !document.getElementById('gm-items')) { GM.raf = 0; return; }
                const dt = Math.min((t - GM.last) / 1000, 1 / 30); GM.last = t;
                GM.spinK = t < GM.shakeUntil ? .22 : .02;
                if (t < GM.shakeUntil && t > GM.kickAt) { gmKick(150); GM.kickAt = t + 120; }
                gmStep(dt / 2); gmStep(dt / 2); gmDraw();
                let mx = 0; for (const b of GM.bodies) mx = Math.max(mx, Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.va) * .05);
                GM.calm = mx < 14 && t > GM.shakeUntil ? GM.calm + dt : 0;
                if (GM.calm > .6) { GM.raf = 0; GM.bodies.forEach(b => { b.va = 0; }); return; }
                GM.raf = requestAnimationFrame(loop);
            };
            GM.raf = requestAnimationFrame(loop);
        }
        function gmStop() { GM.id++; cancelAnimationFrame(GM.raf); GM.raf = 0; GM.bodies = []; GM.taken = null; GM.pick = null; }
        function gmShake(ms) { GM.shakeUntil = performance.now() + ms; GM.kickAt = 0; gmWake(); }
        function gmBuild() {
            gmStop(); const host = document.getElementById('gm-items'); if (!host) return;
            host.innerHTML = GM_THINGS.map((t, i) => `<g class="gb"><g transform="scale(${GM_SCALE})">${t.svg()}</g></g>`).join('');
            const els = host.querySelectorAll('.gb');
            GM.bodies = GM_THINGS.map((t, i) => ({ el: els[i], t, r: t.r * GM_SCALE, m: t.r * t.r, x: GM.cx + gmRand(-50, 50), y: GM.cy + gmRand(-70, 10), vx: gmRand(-40, 40), vy: 0, a: gmRand(0, 360), va: gmRand(-60, 60) }));
            for (let k = 0; k < 420; k++) gmStep(1 / 90);          // pre-settle into a pile
            GM.bodies.forEach(b => { b.vx = b.vy = b.va = 0; });
            gmDraw(); setTimeout(() => { if (document.getElementById('gm-items')) { GM.bodies.forEach(b => { b.vx += gmRand(-1, 1) * 25; b.vy -= gmRand(.2, 1) * 45; }); gmWake(); } }, 350);
        }
        let gmBase = 0;
        const GM_GLYPHS = ['★', '✦', '✧', '♪', '✿', '+'];
        const GM_COLORS = ['#ff8fc3', '#ffd966', '#6ec1f0', '#8be08f', '#b9a2ff', '#ff9a8f', '#5fe0c0', '#ffb36b'];
        function gmBind() {
            const hit = document.getElementById('gm-dial'), knob = document.getElementById('gm-knob'), globe = document.getElementById('gm-globe'); if (!hit || !knob) return;
            gmBuild();
            // option 1: tap the globe itself
            globe.addEventListener('pointerdown', () => { if (qpBusy) { gmKick(200); SFX.play('rattle'); } else gmTurn(1); });
            // option 2: the dial (tap or twist) — and the PUSH button below
            let cx = 0, cy = 0, lastA = 0, acc = 0, moved = 0, sx = 0, sy = 0, dragging = false;
            const ang = (e) => Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
            const back = () => { knob.style.transition = 'transform .25s ease-out'; knob.style.transform = `rotate(${gmBase}deg)`; };
            hit.addEventListener('pointerdown', (e) => {
                if (qpBusy) return;
                const r = hit.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
                lastA = ang(e); acc = 0; moved = 0; sx = e.clientX; sy = e.clientY; dragging = true;
                try { hit.setPointerCapture(e.pointerId); } catch (_) {}
                knob.style.transition = 'none';
            });
            hit.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                const a = ang(e); let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360;
                lastA = a; acc += d; moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy));
                knob.style.transform = `rotate(${gmBase + acc}deg)`;
                if (Math.abs(acc) >= 110) { dragging = false; gmTurn(acc < 0 ? -1 : 1); }
            });
            hit.addEventListener('pointerup', () => { if (!dragging) return; dragging = false; if (moved < 8) gmTurn(1); else back(); });
            hit.addEventListener('pointercancel', () => { if (!dragging) return; dragging = false; back(); });
            hit.addEventListener('click', (e) => { if (e.detail === 0) gmTurn(1); });   // keyboard
        }
        // the "capsule" that drops out is one of the real things from inside the globe
        function gmReturnTaken() { const b = GM.taken; if (!b) return; GM.taken = null; b.el.style.display = ''; b.x = GM.cx + gmRand(-40, 40); b.y = GM.cy - 55; b.vx = gmRand(-30, 30); b.vy = 0; if (GM.bodies.indexOf(b) < 0) GM.bodies.push(b); gmWake(); }
        function gmPickBall(ball) {
            gmReturnTaken();
            const b = GM.bodies.length ? GM.bodies[Math.random() * GM.bodies.length | 0] : null, t = b ? b.t : GM_THINGS[Math.random() * GM_THINGS.length | 0];
            GM.pick = b;
            ball.innerHTML = `<svg viewBox="-30 -30 60 60" aria-hidden="true"><g transform="scale(${GM_SCALE})">${t.svg()}</g></svg>`;
        }
        function gmTakePick() { const b = GM.pick; GM.pick = null; if (!b) return; const i = GM.bodies.indexOf(b); if (i < 0) return; GM.bodies.splice(i, 1); b.el.style.display = 'none'; GM.taken = b; }
        function gmTurn(dir) {
            if (qpBusy) return; qpBusy = true;
            const tok = qpTok, gm = document.getElementById('gm'), ball = document.getElementById('gm-ball'), hint = document.getElementById('gm-hint'), knob = document.getElementById('gm-knob'), push = document.getElementById('gm-push');
            if (!gm || !ball || !knob) { qpBusy = false; return; }
            ball.className = 'gm-ball'; void ball.offsetWidth;
            qpGM = randomZine(qpSize, qpVibe);
            gmPickBall(ball);
            gmBase += 360 * (dir < 0 ? -1 : 1);
            knob.style.transition = 'transform .85s cubic-bezier(.5,0,.3,1)'; knob.style.transform = `rotate(${gmBase}deg)`;
            gm.classList.add('shake', 'busy'); hint.innerText = 'Rattle rattle…'; if (push) push.disabled = true;
            gmKick(240); gmShake(1250);
            SFX.play('crank'); setTimeout(() => SFX.play('rattle'), 120); setTimeout(() => SFX.play('rattle'), 520);
            setTimeout(() => {
                if (tok !== qpTok) return;
                gm.classList.remove('shake'); SFX.play('gumdrop'); gmTakePick(); ball.classList.add('drop');
                setTimeout(() => {
                    if (tok !== qpTok) return;
                    ball.className = 'gm-ball ready'; hint.innerText = 'Tap the capsule to open it!'; gm.classList.remove('busy'); qpBusy = false; if (push) push.disabled = false;
                }, 980);
            }, 1300);
        }
        function gmOpen(){SFX.play('chime');const b=document.getElementById('gm-ball');b.className='gm-ball pop';setTimeout(()=>window.s9Go(3),450)}
document.head.insertAdjacentHTML('beforeend',`<style>/* --- gumball machine v3 (sky scene, glass globe, real physics inside) --- */
.ic-gum { width: 1.25em; height: 1.25em; vertical-align: -.25em; display: inline-block; flex: none; }
#qd-pre .qd-e { display: flex; } #qd-pre .qd-e .ic-gum { width: 22px; height: 22px; vertical-align: 0; }
.gm-scene { position: relative; overflow: hidden; border: 2px inset #fff; background: linear-gradient(180deg, #a5cde0 0%, #b7d9e8 100%); padding: 6px 8px 12px; margin: 0; }
.gm-cloud { position: absolute; display: block; width: 64px; height: 18px; background: #fff; border-radius: 20px; opacity: .9; filter: blur(.6px); box-shadow: 0 0 14px 6px rgba(255,255,255,.75); animation: gm-cloud 26s linear infinite; pointer-events: none; }
.gm-cloud::before, .gm-cloud::after { content: ''; position: absolute; background: #fff; border-radius: 50%; }
.gm-cloud::before { width: 30px; height: 30px; left: 10px; top: -15px; }
.gm-cloud::after { width: 38px; height: 38px; left: 28px; top: -20px; }
.gm-cloud.c1 { top: 34px; left: -90px; }
.gm-cloud.c2 { top: 150px; left: -90px; animation-duration: 38s; animation-delay: -16s; opacity: .7; transform: scale(1.3); }
.gm-cloud.c3 { top: 250px; left: -90px; animation-duration: 31s; animation-delay: -7s; opacity: .8; }
@keyframes gm-cloud { from { margin-left: 0; } to { margin-left: 520px; } }
.gm { position: relative; width: 232px; margin: 0 auto; --by: 89%; }
.gm svg { width: 100%; height: auto; display: block; overflow: visible; }
.gm.shake .gm-all { animation: gm-wob .14s linear infinite; }
@keyframes gm-wob { 0%,100% { transform: translate(0,0) rotate(0); } 25% { transform: translate(-1.6px,.6px) rotate(-.4deg); } 75% { transform: translate(1.6px,-.6px) rotate(.4deg); } }
.gm-knob { transform-box: fill-box; transform-origin: center; }
.gm-globe-hit { position: absolute; left: 50%; top: 33.3%; width: 70%; aspect-ratio: 1; transform: translate(-50%,-50%); border-radius: 50%; background: transparent; border: none; padding: 0; cursor: pointer; z-index: 3; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.gm-globe-hit:focus-visible { outline: 2px dashed #fff; outline-offset: 3px; }
.gm-dial-hit { position: absolute; left: 50%; top: 72.1%; width: 24%; aspect-ratio: 1; transform: translate(-50%,-50%); border-radius: 50%; background: transparent; border: none; padding: 0; cursor: grab; touch-action: none; z-index: 4; -webkit-tap-highlight-color: transparent; }
.gm-dial-hit:active { cursor: grabbing; }
.gm-dial-hit:focus-visible { outline: 2px dashed #fff; outline-offset: 3px; }
.gm-dial-hit::before { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 3px solid #fff; pointer-events: none; animation: gm-ping 1.8s ease-out infinite; }
.gm.busy .gm-dial-hit::before { animation: none; opacity: 0; }
@keyframes gm-ping { 0% { transform: scale(.9); opacity: .85; } 100% { transform: scale(1.4); opacity: 0; } }
.gm-ball { position: absolute; left: 50%; top: var(--by, 89%); width: 19%; aspect-ratio: 1; margin-left: -9.5%; margin-top: -9.5%; padding: 0; border-radius: 50%; border: none; display: none; align-items: center; justify-content: center; cursor: pointer; z-index: 5; -webkit-tap-highlight-color: transparent;
  background: radial-gradient(circle at 31% 26%, #fff 0 7%, rgba(255,255,255,0) 8%), radial-gradient(circle at 36% 32%, rgba(255,255,255,.55), rgba(255,255,255,0) 52%), var(--c, #ff8fc3);
  box-shadow: inset -5px -7px 10px rgba(0,0,0,.2), 0 5px 9px rgba(30,70,110,.38); }
.gm-g { width: 50%; height: 50%; border-radius: 50%; background: rgba(255,255,255,.92); display: flex; align-items: center; justify-content: center; font-size: 11px; line-height: 1; color: #d6498f; font-weight: bold; pointer-events: none; }
.gm-ball.drop { display: flex; animation: gm-drop .95s cubic-bezier(.3,.2,.3,1) forwards; }
.gm-ball.ready { display: flex; animation: gm-bob 1s ease-in-out infinite; }
.gm-ball.pop { display: flex; animation: gm-open .45s ease-out forwards; }
@keyframes gm-drop { 0% { top: 80%; opacity: 0; transform: scale(.4); } 20% { opacity: 1; transform: scale(.9); } 58% { top: var(--by, 89%); transform: scale(1); } 74% { top: calc(var(--by, 89%) - 5%); } 90%,100% { top: var(--by, 89%); transform: scale(1); } }
@keyframes gm-bob { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-4px) scale(1.08); } }
@keyframes gm-open { 0% { transform: scale(1); opacity: 1; } 55% { transform: scale(1.9); opacity: 1; } 100% { transform: scale(2.6); opacity: 0; } }
.gm-lbl { position: relative; text-align: center; font-size: 10px; font-weight: bold; letter-spacing: .5px; color: #fff; text-shadow: 0 1px 3px rgba(40,90,130,.55); margin: 8px 0 3px; text-transform: uppercase; }
.gm-pill { position: relative; display: flex; justify-content: center; gap: 6px; padding: 6px 8px; border-radius: 99px; background: rgba(255,255,255,.42); box-shadow: inset 0 0 0 1px rgba(255,255,255,.5); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.gm-chip { position: relative; width: 40px; height: 40px; flex: none; border-radius: 50%; border: none; padding: 0; background: #fff; color: #2f7aa6; font: bold 12px Tahoma, Verdana, sans-serif; cursor: pointer; box-shadow: 0 2px 6px rgba(40,90,130,.25); touch-action: manipulation; transition: transform .15s; }
.gm-chip.gm-chip-t { font-size: 9.5px; letter-spacing: -.2px; }
.gm-chip:active { transform: scale(.92); }
.gm-chip.on { box-shadow: 0 0 0 3px #4dabf7, 0 2px 6px rgba(40,90,130,.3); color: #d6498f; }
.gm-chip.on::after { content: '✓'; position: absolute; right: -4px; top: -4px; width: 15px; height: 15px; border-radius: 50%; background: #ff69b4; color: #fff; font-size: 9px; line-height: 15px; text-align: center; }
.gm-note { position: relative; margin: 6px 4px 0; padding: 4px 8px; border-radius: 10px; background: rgba(255,255,255,.55); color: #2f6a8e; font-size: 10px; text-align: center; }
.gm-push { position: relative; display: flex; align-items: center; justify-content: center; gap: 6px; width: 70%; margin: 12px auto 0; padding: 9px 0; border: none; border-radius: 99px; background: linear-gradient(180deg, #ff9ccf, #ff69b4); color: #fff; font: bold 13px Tahoma, Verdana, sans-serif; letter-spacing: .6px; text-shadow: 0 1px 0 rgba(160,30,100,.5); box-shadow: 0 4px 0 #c2457f, 0 7px 12px rgba(40,90,130,.3), inset 0 1px 0 rgba(255,255,255,.55); cursor: pointer; touch-action: manipulation; }
.gm-push:active { transform: translateY(3px); box-shadow: 0 1px 0 #c2457f, 0 3px 6px rgba(40,90,130,.3), inset 0 1px 0 rgba(255,255,255,.55); }
.gm-push:disabled { filter: saturate(.5) brightness(1.05); cursor: default; }
.gm-hint { position: relative; text-align: center; font-size: 11px; font-weight: bold; min-height: 16px; margin-top: 8px; color: #fff; text-shadow: 0 1px 3px rgba(40,90,130,.6); }
@media (prefers-reduced-motion: reduce) { .gm-cloud { animation: none; } }

.gm-ball { width: 23%; margin-left: -11.5%; margin-top: -11.5%; background: none; box-shadow: none; filter: drop-shadow(0 5px 5px rgba(30,70,110,.38)); }
.gm-ball svg { width: 100%; height: 100%; display: block; overflow: visible; pointer-events: none; }
 .gm-hint{margin-top:22px}.gm-push{width:220px}</style>`);
window.gmInit=()=>{qpTok++;qpBusy=false;gmBase=0;const s=document.getElementById('beatGumball');
s.innerHTML=`<svg id="gumballSvg" hidden></svg><i id="dialHint" hidden></i><i id="dialButton" hidden></i><div class="gm" id="gm">${gmSVG()}<button class="gm-globe-hit" id="gm-globe" aria-label="Tap the globe to shake it"></button><button class="gm-dial-hit" id="gm-dial" aria-label="Turn the dial"></button><button class="gm-ball" id="gm-ball" aria-label="Open the capsule"></button></div><div class="gm-hint" id="gm-hint">Tap the globe, twist the dial, or hit Push</div><button class="gm-push" id="gm-push">PUSH</button>`;
s.querySelector('#gm-ball').onclick=gmOpen;s.querySelector('#gm-push').onclick=()=>gmTurn(1);gmBind()};
})();
