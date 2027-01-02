// الثامنة: موشن جرافيك مبني على الشعار وحده. أعمدته تطلع وتنزل، ودوائره الست تتساقط وتعدّ الوقت
{
const DOTS = [[841, 36.5], [842.5, 97.5], [897, 67.5], [958.5, 92], [901, 128], [847, 161.5]];
const out5 = v => 1 - (1 - v) ** 5, cl = v => Math.min(1, Math.max(0, v));
const back = v => 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;
function logo(c, f, x, y, w, t) {                 // t: الزمن منذ ظهور الشعار
  if (t <= 0) return; const k = w / 1000, e = out5(cl(t / .6)), s = f.style;
  c.save(); c.beginPath(); c.rect(x - 4, y - 4, w + 8, w * .361 + 8); c.clip();
  c.drawImage(f.img(s.id + '-logo.png'), x, y + (1 - e) * w * .38, w, w * .361); c.restore();
  DOTS.forEach(([dx, dy], i) => {
    const a = cl((t - .35 - i * .07) / .45); if (!a) return;
    const hop = Math.max(0, Math.sin(((t + 100) % 5 - i * .1) * 9)) * ((t % 5) > i * .1 && (t % 5) < i * .1 + .35 && t > 2 ? 1 : 0);
    c.globalAlpha = cl(a * 3); c.fillStyle = s.accent; c.beginPath();
    c.arc(x + dx * k, y + dy * k - (1 - back(a)) * w * .5 - hop * 14 * k * 5, 31 * k, 0, 7); c.fill();
  });
  c.globalAlpha = 1;
}

// ---------- أشكال الثامنة: كتل مربعة بزاوية مشطوفة، وأعمدة، ونقاط
const mix = (a, b, k) => a + (b - a) * k, io = v => v * v * (3 - 2 * v), DARK = '#17130f', WHITE = '#ffffff';
const block = (c, x, y, w, h) => { const q = Math.min(30, w * .5, h * .5); c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.lineTo(x, y + q); c.closePath(); };
const geo = (f, g) => g.p.lines.map((ln, i) => { const ws = f.spots(ln, g.R - 30, g.p.size), e = ws.at(-1); return { ws, w: g.R - (e.x - e.w) + 34, y: g.T + i * (g.hh + g.gap), i }; });
const fillOf = (g, i) => i % 2 ? WHITE : DARK;
// سطر كامل مستقر: كتلة وكلمات، والبارز فوق كتلة بلون المنصة
function row(c, f, g, o, face) {
  block(c, g.R - o.w, o.y, o.w, g.hh); c.fillStyle = face || fillOf(g, o.i); c.fill(); c.save(); c.clip();
  for (let n = 0; n < o.ws.length; n++) if (o.ws[n].h && !(n && o.ws[n - 1].h)) { let j = n; while (o.ws[j + 1]?.h) j++; const x = o.ws[n].x + (n ? 12 : 31), w = x - (o.ws[j].x - o.ws[j].w) + (j === o.ws.length - 1 ? 40 : 14); c.fillStyle = face === g.s.accent ? DARK : g.s.accent; c.fillRect(x - w, o.y, w, g.hh); }
  o.ws.forEach(w => f.word(w.s, w.x, o.y + g.hh * .7, g.p.size, face === g.s.accent ? (w.h ? WHITE : g.s.onAccent) : w.h ? g.s.onAccent : o.i % 2 ? DARK : WHITE)); c.restore();
}
const MOVES = [
  // ١ أعمدة: خمسة أعمدة تطلع وتنزل بالتبادل وتكشف السطر
  (c, f, g) => geo(f, g).forEach(o => {
    const n = 5, bw = o.w / n; for (let k = 0; k < n; k++) { const q = cl((g.t - o.i * .16 - k * .07) / .5), z = cl((g.left - .02 - (n - k) * .03) / .28), a = out5(q) * io(z), dir = (k + o.i) % 2 ? 1 : -1; if (a <= .003) continue;
      c.save(); c.beginPath(); c.rect(g.R - bw * (k + 1) - .5, o.y, bw + 1, g.hh); c.clip(); c.translate(0, dir * g.hh * (1 - a)); row(c, f, g, o); c.restore();
      const e = 1 - cl((q - .55) / .45); if (q > 0 && e > 0 && z >= 1) { c.fillStyle = g.s.accent; c.fillRect(g.R - bw * (k + 1), dir > 0 ? o.y + g.hh * (1 - e) : o.y, bw + 1, g.hh * e); } }
  }),
  // ٢ نقاط: تتساقط نقاط الشعار الست ثم تكبر وتصير كتلة النص
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - o.i * .22, z = io(cl((.36 - g.left) / .32)), cy = o.y + g.hh / 2, L = g.R - o.w;
    c.save(); block(c, L, o.y, o.w, g.hh); c.clip(); c.beginPath(); let any = false;
    for (let k = 0; k < 6; k++) { const d = cl((q - .28 - k * .05) / .5), r = mix(0, o.w / 6 * 1.05 + g.hh * .35, io(d)) * (1 - z), x = g.R - o.w / 6 * (k + .5); if (r > .5) { c.moveTo(x + r, cy); c.arc(x, cy, r, 0, 7); any = true; } }
    if (any) { c.clip(); row(c, f, g, o); } c.restore();
    for (let k = 0; k < 6; k++) { const d = cl((q - k * .05) / .3), e = 1 - cl((q - .28 - k * .05) / .28), x = g.R - o.w / 6 * (k + .5); if (d > 0 && e > 0 && !z) { c.globalAlpha = e; c.fillStyle = g.s.accent; c.beginPath(); c.arc(x, mix(cy - 260, cy, d * d) , 17 + 16 * (1 - e), 0, 7); c.fill(); c.globalAlpha = 1; } }
  }),
  // ٣ طلوع ونزول: الكتلة تُفتح وكل كلمة تطلع من تحت أو تنزل من فوق
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - o.i * .14, a = out5(cl(q / .5)), z = io(cl((.34 - g.left) / .3)), w = o.w * a; if (q <= 0) return;
    c.save(); c.beginPath(); c.rect(g.R - w, o.y, w, g.hh * (1 - z)); c.clip(); block(c, g.R - o.w, o.y, o.w, g.hh); c.fillStyle = fillOf(g, o.i); c.fill(); c.clip();
    o.ws.forEach((u, n) => { const k = out5(cl((q - .2 - n * .09) / .5)), y = o.y + (n % 2 ? -1 : 1) * g.hh * (1 - k); if (u.h) { c.fillStyle = g.s.accent; c.fillRect(u.x - u.w - 13, y, u.w + (n ? 26 : 44), g.hh); } f.word(u.s, u.x, y + g.hh * .7, g.p.size, u.h ? g.s.onAccent : o.i % 2 ? DARK : WHITE); }); c.restore();
  }),
  // ٤ فسيفساء: مربعات صغيرة تتجمع عشوائيًا وتصنع السطر
  (c, f, g) => geo(f, g).forEach(o => {
    const s = g.hh / 2, n = Math.ceil(o.w / s), z = cl((.42 - g.left) / .38), q = g.t - o.i * .15; if (q <= 0) return; c.save(); c.beginPath(); const hot = [];
    for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) { const u = ((k * 37 + r * 17 + o.i * 29) % 23) / 23, a = cl((q - u * .5 - k * .012) / .22), e = 1 - cl((z - u * .6) / .4), v = s * a * e, x = g.R - s * (k + .5), y = o.y + s * (r + .5); if (v > .5) c.rect(x - v / 2 - .4, y - v / 2 - .4, v + .8, v + .8); if (a > 0 && a < 1) hot.push([x, y, v]); }
    c.clip(); row(c, f, g, o); c.restore(); c.fillStyle = g.s.accent; hot.forEach(([x, y, v]) => c.fillRect(x - v / 2, y - v / 2, v, v));
  }),
  // ٥ مسح: كتلة بلون المنصة تعبر وتترك النص خلفها
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - o.i * .18, a = io(cl(q / .42)), b = io(cl((q - .32) / .45)), z = io(cl((.5 - g.left) / .26)), y2 = io(cl((.26 - g.left) / .24)); if (q <= 0) return;
    if (b > 0 && z < 1) { c.save(); c.beginPath(); c.rect(g.R - o.w * b, o.y, o.w * b - o.w * z, g.hh); c.clip(); row(c, f, g, o); c.restore(); }
    c.save(); block(c, g.R - o.w, o.y, o.w, g.hh); c.clip(); c.fillStyle = g.s.accent; if (b < 1) c.fillRect(g.R - o.w * a, o.y, o.w * (a - b), g.hh); if (z > 0) c.fillRect(g.R - o.w * z, o.y, o.w * (z - y2), g.hh); c.restore();
  }),
  // ٦ هادئ: يظهر ببطء مع خط رفيع يمتد تحته
  (c, f, g) => geo(f, g).forEach(o => {
    const a = io(cl((g.t - .1 - o.i * .4) / 1.25)), z = io(cl((.7 - g.left) / .65)); if (a <= 0) return;
    c.save(); c.globalAlpha = a * (1 - z); c.translate(60 * (1 - a) - 20 * z + Math.sin(g.t * .6 + o.i) * 4, 0); row(c, f, g, o); c.fillStyle = g.s.accent; c.fillRect(g.R - o.w * a, o.y + g.hh - 6, o.w * a, 6); c.restore();
  }),
  // ٧ درامي: كتلة ضخمة تسقط من فوق وترتطم، والنقاط تتطاير
  (c, f, g) => {
    const z = io(cl((.3 - g.left) / .28)); c.fillStyle = `rgba(8,6,4,${.55 * cl(g.t / .25) * (1 - z)})`; c.fillRect(0, 0, 1080, g.H);
    geo(f, g).slice().reverse().forEach((o, j) => {
      const q = g.t - .2 - j * .4, a = cl(q / .26), h = q - .26; if (q <= 0) return; const sh = h > 0 ? 22 * Math.exp(-h * 9) : 0, sq = h > 0 ? 1 - .22 * Math.exp(-h * 12) * Math.cos(h * 30) : 1, y = -(1 - a * a) * (o.y + 200) + g.H * .5 * z * z;
      if (h > 0 && h < .14) { c.fillStyle = `rgba(255,255,255,${.45 * (1 - h / .14)})`; c.fillRect(0, 0, 1080, g.H); }
      c.save(); c.translate(sh * Math.sin(h * 70), y + sh * Math.cos(h * 57)); c.translate(0, o.y + g.hh); c.scale(1, sq); c.translate(0, -o.y - g.hh); row(c, f, g, o, o.i % 2 ? null : g.s.accent); c.restore();
      if (h > 0 && h < .7) for (let k = 0; k < 10; k++) { const d = k % 2 ? 1 : -1, v = 180 + (k * 53) % 260, x = (d > 0 ? g.R : g.R - o.w) + d * v * h, yy = o.y + g.hh - (420 + (k * 71) % 300) * h + 1100 * h * h; c.globalAlpha = 1 - h / .7; c.fillStyle = k % 3 ? g.s.accent : WHITE; c.beginPath(); c.arc(x, yy, 7 + k % 4 * 3, 0, 7); c.fill(); c.globalAlpha = 1; }
    });
  },
  // ٨ خاطف: كتل تنطلق عموديًا بسرعة وخلفها أثر
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - .05 - o.i * .1, d = o.i % 2 ? -1 : 1, a = cl(q / .2), z = cl((.24 - o.i * .03 - g.left) / .2); if (q <= 0) return; const over = q > .2 ? -40 * Math.exp(-(q - .2) * 11) * Math.cos((q - .2) * 24) : 0, y = d * (1100 * (1 - a) ** 2 + over) - d * 1100 * z * z, sp = Math.max(1 - a, z);
    for (let n = 3; n >= 0; n--) { if (n && sp < .03) continue; c.save(); c.globalAlpha = n ? .25 / n : 1; c.translate(0, y + (z ? 1 : 1) * d * n * 100 * sp); if (n) { block(c, g.R - o.w, o.y, o.w, g.hh); c.fillStyle = g.s.accent; c.fill(); } else row(c, f, g, o); c.restore(); }
  }),
  // ٩ طيّ: تنفرد الأسطر من بعضها مثل ورقة مطوية
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - .05 - o.i * .3, a = cl(q / .55), b = a >= 1 ? 1 - .12 * Math.exp(-(q - .55) * 8) * Math.sin((q - .55) * 20) : Math.sin(a * Math.PI / 2), z = io(cl((.45 - g.left - o.i * .0) / .4)), k = b * (1 - z); if (q <= 0 || k <= .01) return;
    c.save(); c.translate(0, o.y); c.transform(1, 0, .22 * (1 - k) * (o.i % 2 ? -1 : 1), k, 0, 0); c.translate(0, -o.y); row(c, f, g, o); block(c, g.R - o.w, o.y, o.w, g.hh); c.fillStyle = `rgba(0,0,0,${.6 * (1 - Math.min(1, k))})`; c.fill(); c.fillStyle = g.s.accent; c.fillRect(g.R - o.w, o.y + g.hh - 7, o.w, 7 * (1 - Math.min(1, k)) + .01); c.restore();
  }),
  // ١٠ كتابة: النص يُكتب ومعه مؤشر مربع يومض
  (c, f, g) => {
    const ls = geo(f, g), W = ls.reduce((n, o) => n + o.w, 0), D = Math.max(.5, Math.min(g.dur * .62, W / 520)), z = io(cl((.36 - g.left) / .32)); let run = W * cl((g.t - .1) / D), pen = [g.R, ls[0].y];
    for (const o of ls) { const step = 26, v = Math.min(o.w, Math.ceil(run / step) * step); run -= o.w; if (v <= 0) break; c.save(); c.beginPath(); c.rect(g.R - v * (1 - z), o.y, v, g.hh); c.clip(); row(c, f, g, o); c.restore(); pen = [g.R - v * (1 - z), o.y]; if (run < 0) break; }
    const typing = g.t < D + .1, on = g.t > 90 ? 0 : typing ? 1 : (g.t * 2.2) % 1 < .5 ? 1 : 0; if (on && !z) { c.fillStyle = g.s.accent; c.fillRect(pen[0] - 30, pen[1], 24, g.hh); }
  },
  // ثابت
  (c, f, g) => geo(f, g).forEach(o => row(c, f, g, o)),
];
const LIST = [['bars', 'أعمدة', 'قوي'], ['dots', 'نقاط', 'لطيف'], ['updown', 'طلوع ونزول', 'حيوي'], ['tiles', 'فسيفساء', 'عصري'], ['sweep', 'مسح', 'أنيق'], ['calm', 'هادئ', 'بطيء وناعم'], ['drama', 'درامي', 'ارتطام قوي'], ['whip', 'خاطف', 'سريع جدًا'], ['fold', 'طيّ', 'سينمائي'], ['type', 'كتابة', 'شوي شوي'], ['still', 'ثابت', 'بلا حركة']];

Studio.add({
  id: 'thamina', name: 'الثامنة', dir: 'platforms/thamina/', textW: 850, moves: LIST.map(([id, name, mood]) => ({ id, name, mood })),
  styles: [
    { id: 'khabar', name: 'خبر', accent: '#fe8007', onAccent: '#1a1000', music: 'news-2' },
    { id: 'ajel', name: 'عاجل', accent: '#f0100f', onAccent: '#ffffff', music: 'news-1' },
  ],
  images: ['khabar-logo.png', 'ajel-logo.png'],

  draw(c, f) {
    const { H, t, style: s, opt, card } = f, tall = H > 1500, top = tall ? 120 : 0, B = H - (tall ? 340 : 128), lead = opt.intro ? .75 : 0, t1 = t - lead, bye = cl(f.left / .35), R = 1006;
    let g = c.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, 'rgba(12,10,8,0)'); g.addColorStop(1, 'rgba(12,10,8,.82)'); c.globalAlpha = bye; c.fillStyle = g; c.fillRect(0, 0, 1080, H); c.globalAlpha = 1;
    g = c.createRadialGradient(150, 90 + top, 20, 150, 90 + top, 400); g.addColorStop(0, 'rgba(12,11,10,.5)'); g.addColorStop(.5, 'rgba(12,11,10,.2)'); g.addColorStop(1, 'rgba(12,11,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 560, 460 + top);

    if (card) {
      const gap = 10, p = card.page, hh = p.size * 1.46, tot = q => q.lines.length * (q.size * 1.46 + gap) - gap, T = B - tot(p), auto = [0, 1, 2, 4, 3, 8, 7, 9, 5, 6], at = LIST.findIndex(x => x[0] === p.move), v = opt.speed || 1, still = card.t === 9 && card.left === 9, left = card.last ? f.left : card.left;
      const now = mix(card.prev ? tot(card.prev) : 0, tot(p), out5(cl(card.t / .5))), x = out5(cl(left / .3));
      if (card.t > 0) MOVES[at < 0 ? auto[card.i % 10] : at](c, f, { p, t: still ? 99 : card.t * v, left: still ? 99 : left * v, dur: card.d * v, T, hh, gap, R, s, H });
      if (card.t > 0 || card.prev) { c.fillStyle = s.accent; const h = now * (card.last ? x : 1); c.fillRect(1018, B - h, 16, h); }   // العمود يطلع وينزل مع طول النص
      logo(c, f, 44, 44 + top, 236, t1 + .15);

      let bx = 1034; const by = B - Math.max(now, 1) - 78;
      const chip = (txt, bg, fg, live, d) => {
        const k = out5(cl((t1 - .15 - d) / .5)) * bye; c.font = f.font(38); const w = c.measureText(txt).width + (live ? 92 : 48);
        if (k > 0) { c.save(); c.beginPath(); c.rect(bx - w, by, w, 62); c.clip(); c.translate(0, 62 * (1 - k)); c.fillStyle = bg; c.fillRect(bx - w, by, w, 62);
          if (live) { c.fillStyle = fg; c.globalAlpha = s.id === 'ajel' ? .55 + .45 * Math.cos(t * 6) : 1; c.fillRect(bx - 46, by + 22, 20, 20); c.globalAlpha = 1; }
          f.word(txt, bx - (live ? 66 : 24), by + 45, 38, fg); c.restore(); } bx -= w + 10;
      };
      if (opt.badge) chip(s.name, s.accent, s.onAccent, true, 0);
      if (opt.city) chip(opt.city, WHITE, DARK, false, .12);

      for (let i = 0; i < 6; i++) { // دوائر الشعار الست تعدّ وقت الجملة
        const a = back(cl((t1 - .3 - i * .05) / .4)) * bye; if (a <= 0) continue; const on = cl(card.part * 6 - i), cx = 1022 - i * 34, cy = B + 44;
        c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(cx, cy, Math.max(0, 9 * a), 0, 7); c.fill(); if (on) { c.fillStyle = s.accent; c.beginPath(); c.arc(cx, cy, 11 * out5(on), 0, 7); c.fill(); }
      }
    }

    if (!card) logo(c, f, 44, 44 + top, 236, t1 + .15);

    // الافتتاحية: خمسة أعمدة تطلع وتنزل بالتبادل ثم تكشف الفيديو
    if (opt.intro && t < 1.25) for (let i = 0; i < 5; i++) {
      const a = out5(cl((t + .22 - i * .035) / .4)), z = out5(cl((t - .5 - i * .06) / .5)), hh = H * a * (1 - z), even = i % 2;
      c.fillStyle = i === 2 ? '#ffffff' : i % 2 ? '#17130f' : s.accent; c.fillRect(864 - i * 216 - 1, (z ? !even : even) ? 0 : H - hh, 218, hh);
    }
    if (opt.intro && t < .8) {
      const a = out5(cl((t - .02) / .3)), z = out5(cl((t - .5) / .25)), y = H / 2; c.save(); c.beginPath(); c.rect(0, y - 170, 1080, 340); c.clip();
      c.font = f.font(230); const w = c.measureText(s.name).width; c.fillStyle = '#17130f'; c.fillRect(540 - w / 2 - 50, y - 170 + 340 * (1 - a) - 340 * z, w + 100, 340);
      f.line([[s.name, 0]], 540, y + 58 + 340 * (1 - a) - 340 * z, 230, '#ffffff', '#ffffff', 'center'); c.restore();
    }
  },

  outro(c, f) {
    const { H, t, style: s } = f;
    for (let i = 0; i < 5; i++) { const a = out5(cl((t - i * .05) / .5)); c.fillStyle = '#17130f'; c.fillRect(864 - i * 216 - 1, i % 2 ? 0 : H - H * a, 218, H * a); }
    logo(c, f, 180, H / 2 - 190, 720, t - .35);
    const b = out5(cl((t - .8) / .6)); c.fillStyle = s.accent; c.fillRect(900 - 720 * b, H / 2 + 118, 720 * b, 92);
    c.save(); c.beginPath(); c.rect(180, H / 2 + 118, 720, 92); c.clip();
    c.font = f.font(44); const z = Math.min(44, 44 * 660 / c.measureText(f.opt.outroText || ' ').width);
    f.line([[f.opt.outroText, 0]], 540, H / 2 + 180 + 92 * (1 - out5(cl((t - 1) / .5))), z, s.onAccent, s.onAccent, 'center'); c.restore();
  },
});
}
