// الغد LY: موشن جرافيك مبني على الشعار وحده. الدائرة الحمراء المقطّعة تتدحرج وتُخرج النص، وكل نص بحركة مختلفة
{
const NAVY = '#04164d', RED = '#f2051f', WHITE = '#ffffff';
const out5 = v => 1 - (1 - v) ** 5, cl = v => Math.min(1, Math.max(0, v)), io = v => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
const back = v => 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2;
const bounce = v => { const n = 7.5625, d = 2.75; return v < 1 / d ? n * v * v : v < 2 / d ? n * (v -= 1.5 / d) * v + .75 : v < 2.5 / d ? n * (v -= 2.25 / d) * v + .9375 : n * (v -= 2.625 / d) * v + .984375; };
const oval = (c, x, y, w, h) => { const r = Math.max(0, Math.min(h, w) / 2); c.beginPath(); c.roundRect(x, y, Math.max(0, w), h, r); };
const caps = (c, x, y, w, h) => { const r = Math.min(h / 2, w); c.beginPath(); c.roundRect(x, y, w, h, [0, r, r, 0]); };
const arrow = (c, x, y, h, col, th) => { c.strokeStyle = col; c.lineWidth = th; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + h * .46, y - h / 2); c.lineTo(x, y); c.lineTo(x + h * .46, y + h / 2); c.stroke(); };
const wave = (c, H, lead, tail, col) => { const d = H * .3; c.fillStyle = col; c.beginPath(); c.moveTo(lead + d, 0); c.lineTo(lead, H / 2); c.lineTo(lead + d, H); c.lineTo(tail + d, H); c.lineTo(tail, H / 2); c.lineTo(tail + d, 0); c.fill(); };
// دائرة الشعار الحمراء المقطّعة، مأخوذة من الشعار نفسه
function ball(c, f, x, y, r, rot = 0, sx = 1, sy = 1) {
  const im = f.img('logo.png'); if (r <= 0 || im.width < 9) return;
  c.save(); c.translate(x, y); c.scale(sx, sy); c.rotate(rot); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = RED; c.fill(); c.clip(); c.drawImage(im, 600, 0, 400, 400, -r, -r, r * 2, r * 2); c.restore();
}
// الشعار: ينغلق على دائرته كل بضع ثوانٍ، تدور الدائرة، ثم ينفتح من جديد
function logo(c, f, x, y, w, t, loop = true) {
  if (t <= 0) return; const h = w * .4, r = h / 2;
  let open = out5(cl((t - .3) / .7)), rot = -6.283 * (1 - out5(cl(t / .9))), pop = back(cl(t / .35));
  if (loop && t > 3) { const u = (t - 3) % 5.5; if (u < 1.9) { open = 1 - io(cl(u / .4)) + out5(cl((u - 1.15) / .7)); rot = -6.283 * io(cl((u - .25) / 1.05)); } }
  const v = h + (w - h) * open, bx = x + w - r, by = y + r;
  c.save(); c.translate(bx, by); c.scale(pop, pop); c.translate(-bx, -by);
  if (open > .01) { c.save(); caps(c, x + w - v, y, v, h); c.clip(); c.drawImage(f.img('logo.png'), x, y, w, h); c.restore(); }
  ball(c, f, bx, by, r, rot); c.restore();
}

// ---------- حركات النص. g: القياسات، e: الدخول والخروج
const MOVES = [
  // ١ بيضاوي: تسقط الدائرة وترتد، ثم يتمدد منها شكل بيضاوي فيه النص، ويعود إليها عند الخروج
  (c, f, g) => {
    const { p, t, left, T, hh, gap, R, s } = g, z = io(cl((.42 - left) / .36)), y0 = T + hh / 2, r = hh / 2;
    const fall = bounce(cl(t / .6)), by = mix(-r * 2, y0, fall), sq = t > .2 && t < .6 ? 1 + .12 * Math.sin((t - .2) * 20) : 1, gone = io(cl((.14 - left) / .14));
    p.lines.forEach((ln, i) => {
      const ws = f.spots(ln, R - (i ? r * .8 : hh + 20), p.size), w = R - (ws.at(-1).x - ws.at(-1).w) + r * .75, y = T + i * (hh + gap), k = out5(cl((t - .5 - i * .16) / .6)) * (1 - z); if (k <= 0.002) return;
      const ww = mix(i ? 0 : hh, w, k), yy = i ? mix(y - hh, y, out5(cl((t - .66) / .45))) : y;
      c.save(); oval(c, R - ww, yy, ww, hh); c.fillStyle = s.bars[i % 2]; c.fill(); c.clip(); put(c, f, g, ws, i, yy, t - .68 - i * .14, 1); c.restore();
    });
    ball(c, f, R - r, by, r * (1 - gone), -6.283 * (1 - out5(cl((t - .1) / 1))) + 6.283 * z, 2 - sq, sq);
  },
  // ٢ تدحرج: تتدحرج الدائرة من اليمين إلى اليسار وتكشف النص خلفها، ثم تكمل وتمسحه
  (c, f, g) => {
    const { p, t, left, T, hh, gap, R, s } = g, r = hh / 2;
    p.lines.forEach((ln, i) => {
      const ws = f.spots(ln, R - r * .8, p.size), w = R - (ws.at(-1).x - ws.at(-1).w) + r * .75, y = T + i * (hh + gap), a = io(cl((t - i * .22) / .75)), z = io(cl((.5 - i * .06 - left) / .42));
      const end = i === p.lines.length - 1 ? R - w - r - 14 : -r * 2, bx = mix(1080 + r, end, a); if (t - i * .22 <= 0) return;
      const e = z ? mix(-r * 2, 1080 + r * 2, z) : 0;
      c.save(); if (z) { c.beginPath(); c.rect(e, y - 9, 1400, hh + 18); c.clip(); }
      c.save(); c.beginPath(); c.rect(bx, y, 1400, hh); c.clip(); oval(c, R - w, y, w, hh); c.fillStyle = s.bars[(i + 1) % 2]; c.fill(); c.clip(); put(c, f, g, ws, i + 1, y, t - .3 - i * .22, -1); c.restore();
      if (!z) ball(c, f, bx, y + r, r, (bx - end) / r); c.restore();
      if (z && z < 1) ball(c, f, e, y + r, r, e / r);
    });
  },
  // ٣ سهم: ينفتح النص بحافة سهم الشعار، وتنقسم الأسطر صعودًا ونزولًا
  (c, f, g) => {
    const { p, t, left, T, hh, gap, R, s } = g;
    p.lines.forEach((ln, i) => {
      const ws = f.spots(ln, R - hh * .42, p.size), w = R - (ws.at(-1).x - ws.at(-1).w) + 34, y = T + i * (hh + gap), d = hh * .34, tt = t - i * .13; if (tt <= 0) return;
      const a = out5(cl(tt / .6)), z = io(cl((.4 + i * .05 - left) / .34)), L = R - (w + d) * a, E = R - (w + d * 2) * z, dy = (i % 2 ? 1 : -1) * hh * 1.3 * (1 - out5(cl(tt / .5)));
      [[-46, RED], [-92, WHITE]].forEach(([o, col]) => { const q = a < 1 ? cl((1 - a) * 6) : 0; if (q) { c.globalAlpha = q; arrow(c, L + o, y + dy + hh / 2, hh * .8, col, 16); c.globalAlpha = 1; } });
      c.save(); c.translate(0, dy); c.beginPath(); c.moveTo(L + d, y); c.lineTo(L, y + hh / 2); c.lineTo(L + d, y + hh); c.lineTo(E + (z ? d : 4), y + hh); c.lineTo(E + 4, y + hh / 2); c.lineTo(E + (z ? d : 4), y); c.clip();
      caps(c, R - w, y, w, hh); c.fillStyle = s.bars[i % 2]; c.fill(); c.clip(); put(c, f, g, ws, i, y, tt - .2, i % 2 ? -1 : 1); c.restore();
    });
  },
  // ٤ كلمات تقفز: تقفز الدائرة فوق السطر، وكل كلمة تخرج منها في شكل بيضاوي مستقل
  (c, f, g) => {
    const { p, t, left, T, hh, gap, R, s } = g; let n = 0, last = null; const r = hh * .36, all = p.lines.flat().length, stops = [];
    p.lines.forEach((ln, i) => {
      const y = T + i * (hh + gap), pad = 30, ws = f.spots(ln, 0, p.size); let x = R;
      ws.forEach(o => {
        const w = o.w + pad * 2, tt = t - .25 - n * .16, a = back(cl(tt / .42)), z = io(cl((.45 - (all - n) * .025 - left) / .25)), k = a * (1 - z), cx = x - w / 2, cy = y + hh / 2; stops.push([cx, y]);
        if (tt > 0 && k > .01) { c.save(); c.translate(cx, cy + (n % 2 ? 1 : -1) * hh * .9 * (1 - out5(cl(tt / .5))) + 3 * Math.sin(t * 2 + n)); c.scale(k, k); c.fillStyle = o.h ? s.mark[0] : n % 2 ? WHITE : s.bars[0]; oval(c, -w / 2, -hh / 2, w, hh); c.fill(); f.word(o.s, o.w / 2, hh * .2, p.size, !o.h && n % 2 ? NAVY : WHITE); c.restore(); }
        x -= w + 10; n++;
      });
    });
    const u = (t - .1) / .16, i = Math.floor(u); if (u >= 0 && u < all + 1.5) { const A = stops[Math.min(i, all - 1)], B = stops[Math.min(i + 1, all - 1)] || A, k = cl(u - i), off = cl(u - all); ball(c, f, mix(A[0], B[0], k) - off * 500, mix(A[1], B[1], k) - r - 120 * Math.sin(Math.PI * k) + off * 200, r * (1 - off), -t * 9); }
  },
  // ٥ كتابة: يُكتب النص شوي شوي، والدائرة هي القلم
  (c, f, g) => {
    const { t, left, hh, s, R, dur } = g, ls = geo(f, g), W = ls.reduce((n, o) => n + o.w, 0), D = Math.max(.5, Math.min(dur * .62, W / 520)), z = io(cl((.4 - left) / .36)); let run = W * cl((t - .15) / D), pen = null;
    for (const o of ls) { const v = Math.min(o.w, run); run -= v; if (v <= 1) { pen ||= [R, o.y]; break; }
      const k = v * (1 - z); c.save(); oval(c, R - k, o.y, k, hh); c.fillStyle = s.bars[o.i % 2]; c.fill(); c.clip(); put(c, f, g, o.ws, o.i, o.y, 9, 1); c.restore(); pen = [R - k, o.y]; if (v < o.w) break; }
    const on = cl(t / .2) * (1 - cl((t - .15 - D) / .35)); if (pen && on > 0) ball(c, f, pen[0], pen[1] + hh / 2, hh * .42 * on, -pen[0] / (hh * .42));
  },
  // ٦ هادئ: يظهر ببطء ويرتفع قليلًا، ويبقى يتحرك بنعومة
  (c, f, g) => geo(f, g).forEach(o => {
    const { t, left, hh, s, R } = g, a = io(cl((t - .1 - o.i * .45) / 1.3)), z = io(cl((.7 - left) / .65)); if (a <= 0) return;
    c.save(); c.globalAlpha = a * (1 - z); c.translate(Math.sin(t * .7 + o.i) * 5, 46 * (1 - a) - 26 * z); oval(c, R - o.w, o.y, o.w, hh); c.fillStyle = s.bars[o.i % 2]; c.fill(); c.clip(); put(c, f, g, o.ws, o.i, o.y, 9, 1); c.restore();
  }),
  // ٧ درامي: يعتم المشهد، ثم يضرب كل سطر بقوة وتهتز الشاشة
  (c, f, g) => {
    const { t, left, hh, s, R, H } = g, z = io(cl((.3 - left) / .28)); c.fillStyle = `rgba(2,4,18,${.5 * cl(t / .25) * (1 - z)})`; c.fillRect(0, 0, 1080, H);
    geo(f, g).forEach(o => {
      const q = t - .25 - o.i * .42, a = cl(q / .24), hit = q - .24; if (q <= 0) return; const sc = mix(3.2, 1, a * a * a) + .3 * z, cx = R - o.w / 2, cy = o.y + hh / 2, sh = hit > 0 ? 26 * Math.exp(-hit * 9) : 0;
      if (hit > 0 && hit < .5) { const u = out5(hit / .5); c.strokeStyle = RED; c.globalAlpha = 1 - u; c.lineWidth = 22 * (1 - u) + 1; oval(c, cx - o.w / 2 - 130 * u, o.y - 130 * u, o.w + 260 * u, hh + 260 * u); c.stroke(); c.globalAlpha = 1; }
      if (hit > 0 && hit < .16) { c.fillStyle = `rgba(255,255,255,${.5 * (1 - hit / .16)})`; c.fillRect(0, 0, 1080, H); }
      c.save(); c.globalAlpha = cl(a * 1.6) * (1 - z); c.translate(cx + sh * Math.sin(hit * 75), cy + sh * Math.cos(hit * 61)); c.scale(sc, sc); c.translate(-cx, -cy); oval(c, R - o.w, o.y, o.w, hh); c.fillStyle = o.i % 2 ? WHITE : RED; c.fill(); c.clip(); put(c, f, { ...g, s: { ...s, ink: [WHITE, NAVY], mark: [NAVY, RED] } }, o.ws, o.i, o.y, 9, 1); c.restore();
    });
  },
  // ٨ خاطف: تندفع الأسطر من الجهتين بسرعة وخلفها أثر
  (c, f, g) => geo(f, g).forEach(o => {
    const { t, left, hh, s, R } = g, q = t - .05 - o.i * .1, d = o.i % 2 ? -1 : 1, a = cl(q / .22), z = cl((.24 - o.i * .03 - left) / .2); if (q <= 0) return;
    const over = q > .22 ? -34 * Math.exp(-(q - .22) * 11) * Math.cos((q - .22) * 22) : 0, x = d * (1300 * (1 - a) ** 2 + over) - d * 1300 * z * z, sp = Math.max(1 - a, z);
    for (let n = 3; n >= 0; n--) { const tx = x + (z ? 1 : 1) * d * n * 120 * sp; if (n && sp < .03) continue; c.save(); c.globalAlpha = n ? .22 / n : 1; c.translate(tx, 0); c.transform(1, 0, -d * .3 * sp, 1, d * .3 * sp * (o.y + hh), 0); oval(c, R - o.w, o.y, o.w, hh); c.fillStyle = n === 1 ? RED : s.bars[o.i % 2]; c.fill(); if (!n) { c.clip(); put(c, f, g, o.ws, o.i, o.y, 9, 1); } c.restore(); }
  }),
  // ٩ ستارة: خط أحمر يمتد من الوسط، ثم ينفتح لأعلى وأسفل ويكشف النص
  (c, f, g) => geo(f, g).forEach(o => {
    const { t, left, hh, s, R } = g, q = t - .05 - o.i * .22, z = cl((.6 - left) / .56), a = out5(cl(q / .45)) * (1 - io(cl((z - .5) * 2))), b = io(cl((q - .38) / .55)) * (1 - io(cl(z * 2))), cx = R - o.w / 2, cy = o.y + hh / 2, h = hh * b; if (q <= 0 || a <= 0) return;
    if (h > 1) { c.save(); c.beginPath(); c.rect(R - o.w - 4, cy - h / 2, o.w + 8, h); c.clip(); oval(c, R - o.w, o.y, o.w, hh); c.fillStyle = s.bars[o.i % 2]; c.fill(); c.clip(); put(c, f, g, o.ws, o.i, o.y, 9, 1); c.restore(); }
    const e = 1 - cl((b - .8) / .2); if (e > 0) { c.globalAlpha = e; c.fillStyle = RED; for (const v of b ? [-1, 1] : [1]) c.fillRect(cx - o.w / 2 * a, cy + v * h / 2 - 4, o.w * a, 8); c.globalAlpha = 1; }
  }),
  // ١٠ قلب: ينقلب كل سطر مثل لوحة المطار، وجه بأسهم الشعار ووجه بالنص
  (c, f, g) => geo(f, g).forEach(o => {
    const { t, left, hh, s, R } = g, q = t - .05 - o.i * .2, z = io(cl((.4 - left) / .36)); if (q <= 0) return; const an = Math.PI * 3 * (1 - (1 - cl(q / 1.15)) ** 3) + Math.PI / 2 * z + Math.PI, face = Math.cos(an) > 0, k = Math.abs(Math.cos(an)), cy = o.y + hh / 2; if (k < .01) return;
    c.save(); c.globalAlpha = cl(q / .1); c.translate(0, cy); c.transform(1, 0, .12 * Math.sin(an), k, -.12 * Math.sin(an) * 0, 0); c.translate(0, -cy); oval(c, R - o.w, o.y, o.w, hh); c.fillStyle = face ? s.bars[o.i % 2] : o.i % 2 ? NAVY : RED; c.fill(); c.clip();
    if (face) put(c, f, g, o.ws, o.i, o.y, 9, 1); else for (let x = R - 60; x > R - o.w - 60; x -= 74) arrow(c, x, cy, hh * .6, 'rgba(255,255,255,.85)', 13);
    if (k < .98) { c.fillStyle = `rgba(0,0,0,${.35 * (1 - k)})`; c.fillRect(R - o.w, o.y, o.w, hh); } c.restore();
  }),
  // ١١ ثابت
  (c, f, g) => geo(f, g).forEach(o => { c.save(); oval(c, g.R - o.w, o.y, o.w, g.hh); c.fillStyle = g.s.bars[o.i % 2]; c.fill(); c.clip(); put(c, f, g, o.ws, o.i, o.y, 9, 1); c.restore(); }),
];
// قياس أسطر الجملة: موضع كل سطر وعرضه
function geo(f, g) { return g.p.lines.map((ln, i) => { const ws = f.spots(ln, g.R - g.hh * .42, g.p.size), e = ws.at(-1); return { ws, w: g.R - (e.x - e.w) + g.hh * .4, y: g.T + i * (g.hh + g.gap), i }; }); }
const LIST = [['oval', 'بيضاوي', 'لطيف'], ['roll', 'تدحرج', 'مرح'], ['arrow', 'سهم', 'واثق'], ['hop', 'كلمات تقفز', 'حيوي'], ['type', 'كتابة', 'شوي شوي'], ['calm', 'هادئ', 'بطيء وناعم'], ['drama', 'درامي', 'ضربة قوية'], ['whip', 'خاطف', 'سريع جدًا'], ['curtain', 'ستارة', 'سينمائي'], ['flip', 'قلب', 'لوحة إخبارية'], ['still', 'ثابت', 'بلا حركة']];
// كلمات السطر: تطلع أو تنزل واحدة واحدة، والبارز فوق شكل بيضاوي أحمر
function put(c, f, g, ws, k, y, t, up) {
  const { p, hh, s } = g; k %= 2;
  for (let n = 0; n < ws.length; n++) if (ws[n].h && !(n && ws[n - 1].h)) {
    let j = n; while (ws[j + 1]?.h) j++; const x1 = ws[n].x + (n ? 11 : 20), w = x1 - (ws[j].x - ws[j].w) + 20, q = out5(cl((t - .25) / .5));
    if (q > 0) { oval(c, x1 - w * q, y + hh * .09, w * q, hh * .82); c.fillStyle = s.mark[k]; c.fill(); }
  }
  ws.forEach((o, n) => { const q = out5(cl((t - n * .08) / .5)); if (q > 0) f.word(o.s, o.x, y + hh * .7 + up * hh * (1 - q), p.size, o.h ? WHITE : s.ink[k]); });
}

Studio.add({
  id: 'alghad-ly', name: 'الغد LY', dir: 'platforms/alghad-ly/', textW: 760, moves: LIST.map(([id, name, mood]) => ({ id, name, mood })),
  styles: [
    { id: 'khabar', name: 'خبر', accent: RED, onAccent: WHITE, bars: [NAVY, WHITE], ink: [WHITE, NAVY], mark: [RED, RED], music: 'news-2' },
    { id: 'ajel', name: 'عاجل', accent: RED, onAccent: WHITE, bars: [RED, WHITE], ink: [WHITE, NAVY], mark: [NAVY, RED], music: 'news-1' },
  ],
  images: ['logo.png'],

  draw(c, f) {
    const { H, t, style: s, opt, card } = f, tall = H > 1500, top = tall ? 120 : 0, B = H - (tall ? 340 : 120), lead = opt.intro ? .7 : 0, t1 = t - lead, bye = cl(f.left / .35), R = 1036;
    const gr = c.createLinearGradient(0, H * .5, 0, H); gr.addColorStop(0, 'rgba(2,8,34,0)'); gr.addColorStop(1, 'rgba(2,8,34,.75)'); c.globalAlpha = bye; c.fillStyle = gr; c.fillRect(0, 0, 1080, H); c.globalAlpha = 1;

    if (card) {
      const gap = 14, tot = q => q.lines.length * (q.size * 1.5 + gap) - gap, p = card.page, hh = p.size * 1.5, T = B - tot(p);
      const auto = [0, 1, 2, 3, 8, 9, 7, 4, 5, 6], at = LIST.findIndex(x => x[0] === p.move), v = f.opt.speed || 1, still = card.t === 9 && card.left === 9;   // v: سرعة الدخول والخروج
      const q = still ? 99 : card.t * v; MOVES[at < 0 ? auto[card.i % 10] : at](c, f, { p, t: q, left: still ? 99 : (card.last ? f.left : card.left) * v, dur: card.d * v, T, hh, gap, R, s, H });
      logo(c, f, 44, 44 + top, 270, t1 + .1);

      const ph = card.prev ? tot(card.prev) : tot(p), h = 64, ty = B - mix(ph, tot(p), out5(cl(card.t / .5))) - h - 20 - (card.i % 4 === 3 && card.t < 3 ? 0 : 0); let x = R;
      const tag = (txt, bg, fg, d) => {
        c.font = f.font(38); const w = c.measureText(txt).width + 60, k = out5(cl((t1 - .2 - d) / .55)) * bye;
        if (k > 0) { const v = Math.max(h * k, w * k); c.save(); c.globalAlpha = cl(k * 1.6); oval(c, x - v, ty, v, h); c.fillStyle = bg; c.fill(); c.clip(); f.word(txt, x - 30, ty + 46 + h * (1 - k), 38, fg); c.restore();
          if (s.id === 'ajel' && !d && opt.badge) { const u = (t % 1.1) / 1.1; c.strokeStyle = `rgba(255,255,255,${.75 * (1 - u) * k})`; c.lineWidth = 4; oval(c, x - v - 14 * u, ty - 14 * u, v + 28 * u, h + 28 * u); c.stroke(); } }
        x -= w + 12;
      };
      if (opt.badge) tag(s.name, RED, WHITE, 0);
      if (opt.city) tag(opt.city, WHITE, NAVY, .12);
      for (let i = 0; i < 6; i++) { const a = cl((t1 - .3 - i * .05) / .3) * bye; if (a <= 0) continue; const on = cl(card.part * 6 - i); c.globalAlpha = a; arrow(c, R - 30 - i * 30, B + 40, 26, 'rgba(255,255,255,.35)', 6); if (on) { c.globalAlpha = a * on; arrow(c, R - 30 - i * 30, B + 40, 26, RED, 7); } c.globalAlpha = 1; }
    }

    if (!card) logo(c, f, 44, 44 + top, 270, t1 + .1);
    if (opt.intro && t < 1.35) { // الافتتاحية: موجات أسهم بألوان الشعار، والشعار ينفتح من دائرته
      const X = a => 1080 - (1080 + H * .32) * a, at = d => X(io(cl((t + .3 - d) / .55)));
      wave(c, H, at(0), at(.62), RED); wave(c, H, at(.07), at(.55), WHITE); wave(c, H, at(.12), at(.5), NAVY);
      if (t < .75) { c.save(); c.globalAlpha = cl(t / .08) * cl((.66 - t) / .12); logo(c, f, 170, H / 2 - 148, 740, .2 + t * 1.8, false); c.restore(); }
    }
  },

  outro(c, f) {
    const { H, t } = f, X = a => 1080 - (1080 + H * .32) * a, at = d => X(io(cl((t - d) / .4)));
    wave(c, H, at(0), 1080 + H, RED); wave(c, H, at(.05), 1080 + H, WHITE); wave(c, H, at(.1), 1080 + H, NAVY);
    c.save(); c.globalAlpha = .1 * cl((t - .6) / .4); for (let i = 0; i < 4; i++) arrow(c, 1000 - i * 330 - t * 40, H / 2, H * .9, WHITE, 60); c.restore();
    logo(c, f, 130, H / 2 - 250, 820, t - .45, false);
    c.save(); c.beginPath(); c.rect(0, H / 2 + 140, 1080, 100); c.clip(); f.line([[f.opt.outroText, 0]], 540, H / 2 + 205 + 100 * (1 - out5(cl((t - 1) / .5))), 50, WHITE, WHITE, 'center'); c.restore();
  },
});
}
