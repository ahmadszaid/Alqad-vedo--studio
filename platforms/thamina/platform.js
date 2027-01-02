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

// ---------- نص الثامنة: كلمات بيضاء نظيفة بلا خلفيات، والبارز بلون المنصة وتحته خط رفيع
const mix = (a, b, k) => a + (b - a) * k, io = v => v * v * (3 - 2 * v), WHITE = '#ffffff';
const geo = (f, g) => g.p.lines.map((ln, i) => { const ws = f.spots(ln, g.R, g.p.size), e = ws.at(-1); return { ws, w: g.R - (e.x - e.w), y: g.T + i * g.hh, i }; });
const bar = (c, x, y, w, h, r = 99) => { if (h <= 0 || w <= 0) return; c.beginPath(); c.roundRect(x, y, Math.max(0, w), h, Math.min(r, h / 2, Math.max(0, w) / 2)); c.fill(); };
const shade = (c, on) => { c.shadowColor = on ? 'rgba(0,0,0,.55)' : 'transparent'; c.shadowBlur = on ? 16 : 0; c.shadowOffsetY = on ? 3 : 0; };
// سطر كامل مستقر. u: طول الخط الرفيع تحت الكلمات البارزة
function row(c, f, g, o, u = 1) {
  shade(c, true); o.ws.forEach(w => f.word(w.s, w.x, o.y + g.hh * .74, g.p.size, w.h ? g.s.ink : WHITE)); shade(c, false); under(c, g, o, u);
}
function under(c, g, o, u) {
  if (u <= 0) return; c.fillStyle = g.s.accent;
  for (let n = 0; n < o.ws.length; n++) if (o.ws[n].h && !(n && o.ws[n - 1].h)) { let j = n; while (o.ws[j + 1]?.h) j++; const w = o.ws[n].x - (o.ws[j].x - o.ws[j].w); bar(c, o.ws[n].x - w * u, o.y + g.hh * .985, w * u, 7); }
}
const late = (g, o, d = .55) => out5(cl((g.t - d - o.i * .14) / .5)) * (1 - io(cl((.3 - g.left) / .2)));
const line = (g, o) => [g.R - o.w - 20, o.y - 4, o.w + 40, g.hh + 2];
const MOVES = [
  // ١ أعمدة: النص مقسوم إلى شرائح تطلع وتنزل بالتبادل حتى تلتقي
  (c, f, g) => geo(f, g).forEach(o => {
    const n = 7, [x, y, w, h] = line(g, o), b = w / n; for (let k = 0; k < n; k++) { const a = out5(cl((g.t - o.i * .14 - k * .055) / .6)) * io(cl((g.left - (n - k) * .02) / .28)); if (a <= .003) continue;
      c.save(); c.beginPath(); c.rect(x + w - b * (k + 1) - .3, y, b + .6, h); c.clip(); c.translate(0, ((k + o.i) % 2 ? 1 : -1) * h * (1 - a)); row(c, f, g, o, 0); c.restore(); } under(c, g, o, late(g, o, .7));
  }),
  // ٢ نقاط: تنزل نقطة مكان كل كلمة ثم تتسع وتكشفها
  (c, f, g) => geo(f, g).forEach(o => {
    const z = io(cl((.34 - g.left) / .3)); o.ws.forEach((w, n) => {
      const q = g.t - o.i * .16 - n * .1, d = cl(q / .36), e = io(cl((q - .3) / .45)) * (1 - z), cx = w.x - w.w / 2, cy = o.y + g.hh * .52, r = e * (w.w / 2 + g.hh * .6);
      if (r > 1) { c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip(); shade(c, true); f.word(w.s, w.x, o.y + g.hh * .74, g.p.size, w.h ? g.s.ink : WHITE); c.restore(); shade(c, false); }
      const v = 1 - cl((q - .3) / .3); if (q > 0 && v > 0 && !z) { c.globalAlpha = v * cl(d * 4); c.fillStyle = g.s.accent; c.beginPath(); c.arc(cx, mix(cy - 130, cy, d * d), 12, 0, 7); c.fill(); c.globalAlpha = 1; }
    }); under(c, g, o, late(g, o, .7));
  }),
  // ٣ طلوع ونزول: كلمة تطلع من تحت وكلمة تنزل من فوق
  (c, f, g) => geo(f, g).forEach(o => {
    const z = io(cl((.34 - g.left) / .3)), [x, y, w, h] = line(g, o); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); shade(c, true);
    o.ws.forEach((u, n) => { const k = out5(cl((g.t - o.i * .13 - n * .09) / .6)), d = n % 2 ? -1 : 1; if (k > 0) f.word(u.s, u.x, o.y + g.hh * .74 + d * h * (1 - k) - d * h * z, g.p.size, u.h ? g.s.ink : WHITE); }); c.restore(); shade(c, false); under(c, g, o, late(g, o));
  }),
  // ٤ حبيبات: يتكوّن النص من دوائر صغيرة تكبر حتى تلتحم
  (c, f, g) => geo(f, g).forEach(o => {
    const s = g.hh / 4, [x, y, w, h] = line(g, o), z = io(cl((.4 - g.left) / .36)), q = g.t - o.i * .14; if (q <= 0) return;
    if (q < 1.3 || z > 0) { c.save(); c.beginPath(); for (let a = 0; a * s < w + s; a++) for (let b = 0; b * s < h + s; b++) { const u = a * s / w * .7 + ((a * 7 + b * 5) % 9) / 9 * .12, r = s * .78 * io(cl((q - u) / .32)) * (1 - z); if (r > .4) { const X = x + w - a * s, Y = y + b * s; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7); } } c.clip(); row(c, f, g, o, 0); c.restore(); } else row(c, f, g, o, 0);
    under(c, g, o, late(g, o, .9));
  }),
  // ٥ مسح: خط رفيع يعبر السطر ويكشف النص خلفه
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - o.i * .16, a = io(cl(q / .7)), z = io(cl((.5 - g.left) / .46)), [x, y, w, h] = line(g, o); if (q <= 0) return; const L = x + w - w * a, E = x + w - w * z;
    c.save(); c.beginPath(); c.rect(L, y, Math.max(0, E - L), h); c.clip(); row(c, f, g, o, 0); c.restore(); const v = z ? 1 - cl((z - .85) / .15) : 1 - cl((a - .85) / .15); if (v > 0) { c.globalAlpha = v; c.fillStyle = g.s.accent; bar(c, (z ? E : L) - 3, y + h * .1, 6, h * .84); c.globalAlpha = 1; } under(c, g, o, late(g, o, .75));
  }),
  // ٦ هادئ: يظهر ببطء وينساب قليلًا
  (c, f, g) => geo(f, g).forEach(o => {
    const a = io(cl((g.t - .1 - o.i * .35) / 1.3)), z = io(cl((.7 - g.left) / .65)); if (a <= 0) return; c.save(); c.globalAlpha = a * (1 - z); c.translate(44 * (1 - a) - 16 * z + Math.sin(g.t * .6 + o.i) * 4, 0); row(c, f, g, o, io(cl((g.t - .9 - o.i * .3) / 1))); c.restore();
  }),
  // ٧ درامي: يعتم المشهد، ويقترب كل سطر من بعيد ويستقر مع ومضة خط
  (c, f, g) => {
    const z = io(cl((.34 - g.left) / .32)); c.fillStyle = `rgba(8,6,4,${.5 * cl(g.t / .3) * (1 - z)})`; c.fillRect(0, 0, 1080, g.H);
    geo(f, g).forEach(o => {
      const q = g.t - .2 - o.i * .38, a = cl(q / .34), h = q - .34; if (q <= 0) return; const sc = mix(2.3, 1, out5(a)) + .12 * z, cx = g.R - o.w / 2, cy = o.y + g.hh * .5, sh = h > 0 ? 9 * Math.exp(-h * 9) : 0;
      if (h > -.1 && h < .5) { const u = out5(cl((h + .1) / .6)); c.globalAlpha = 1 - u; c.fillStyle = g.s.accent; bar(c, cx - 620 * u, cy - 2, 1240 * u, 4); c.globalAlpha = 1; }
      c.save(); c.globalAlpha = cl(a * 1.5) * (1 - z); c.translate(cx + sh * Math.sin(h * 70), cy + sh * Math.cos(h * 57)); c.scale(sc, sc); c.translate(-cx, -cy); row(c, f, g, o, out5(cl((h - .1) / .5))); c.restore();
    });
  },
  // ٨ خاطف: تندفع الأسطر بسرعة ومعها أثر خفيف
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - .05 - o.i * .09, d = o.i % 2 ? -1 : 1, a = cl(q / .24), z = cl((.24 - o.i * .03 - g.left) / .2); if (q <= 0) return; const over = q > .24 ? -22 * Math.exp(-(q - .24) * 11) * Math.cos((q - .24) * 22) : 0, x = d * (1200 * (1 - a) ** 2 + over) - d * 1200 * z * z, sp = Math.max(1 - a, z);
    for (let n = 3; n >= 0; n--) { if (n && sp < .03) continue; c.save(); c.globalAlpha = n ? .2 / n : 1; c.translate(x + d * n * 90 * sp, 0); row(c, f, g, o, n ? 0 : late(g, o, .35)); c.restore(); }
  }),
  // ٩ انفتاح: يتمدد كل سطر من خط رفيع في وسطه
  (c, f, g) => geo(f, g).forEach(o => {
    const q = g.t - .05 - o.i * .18, z = io(cl((.42 - g.left) / .38)), a = out5(cl(q / .4)), k = io(cl((q - .25) / .5)) * (1 - z), cy = o.y + g.hh * .52; if (q <= 0) return;
    if (k > .01) { c.save(); c.globalAlpha = cl(k * 1.6); c.translate(0, cy); c.scale(1, k); c.translate(0, -cy); row(c, f, g, o, 0); c.restore(); } const e = (1 - cl(k * 2.2)) * (z ? 1 - cl((z - .8) / .2) : 1); if (e > 0) { c.globalAlpha = e; c.fillStyle = g.s.accent; bar(c, g.R - o.w * a, cy - 3, o.w * a, 6); c.globalAlpha = 1; } under(c, g, o, late(g, o, .8));
  }),
  // ١٠ كتابة: يُكتب النص شوي شوي مع مؤشر رفيع
  (c, f, g) => {
    const ls = geo(f, g), W = ls.reduce((n, o) => n + o.w, 0), D = Math.max(.5, Math.min(g.dur * .62, W / 480)), z = io(cl((.36 - g.left) / .32)); let run = W * cl((g.t - .1) / D), pen = [g.R, ls[0].y];
    for (const o of ls) { const v = Math.min(o.w, run); run -= o.w; if (v <= 0) break; const [, y, , h] = line(g, o), k = v >= o.w ? v + 20 : v; c.save(); c.globalAlpha = 1 - z; c.beginPath(); c.rect(g.R - k, y, k + 20, h); c.clip(); row(c, f, g, o, 0); c.restore(); pen = [g.R - v, o.y]; if (run < 0) break; }
    const on = g.t > 90 ? 0 : g.t < D + .1 ? 1 : (g.t * 1.8) % 1 < .5 ? 1 : 0; if (on && !z) { c.fillStyle = g.s.accent; bar(c, pen[0] - 16, pen[1] + g.hh * .18, 6, g.hh * .68); } ls.forEach(o => under(c, g, o, g.t > D ? late(g, o, D + .1) : 0));
  },
  // ثابت
  (c, f, g) => geo(f, g).forEach(o => row(c, f, g, o)),
];
const LIST = [['bars', 'أعمدة', 'واثق'], ['dots', 'نقاط', 'لطيف'], ['updown', 'طلوع ونزول', 'حيوي'], ['tiles', 'حبيبات', 'عصري'], ['sweep', 'مسح', 'أنيق'], ['calm', 'هادئ', 'بطيء وناعم'], ['drama', 'درامي', 'قوي ومؤثر'], ['whip', 'خاطف', 'سريع جدًا'], ['fold', 'انفتاح', 'سينمائي'], ['type', 'كتابة', 'شوي شوي'], ['still', 'ثابت', 'بلا حركة']];

Studio.add({
  id: 'thamina', name: 'الثامنة', dir: 'platforms/thamina/', textW: 880, size: 84, moves: LIST.map(([id, name, mood]) => ({ id, name, mood })),
  styles: [
    { id: 'khabar', name: 'خبر', accent: '#fe8007', ink: '#ff9a33', onAccent: '#1a1000', music: 'news-2' },
    { id: 'ajel', name: 'عاجل', accent: '#f0100f', ink: '#ff5347', onAccent: '#ffffff', music: 'news-1' },
  ],
  images: ['khabar-logo.png', 'ajel-logo.png'],

  draw(c, f) {
    const { H, t, style: s, opt, card } = f, tall = H > 1500, top = tall ? 120 : 0, B = H - (tall ? 340 : 128), lead = opt.intro ? .75 : 0, t1 = t - lead, bye = cl(f.left / .35), R = 1000;
    let g = c.createLinearGradient(0, H * .4, 0, H); g.addColorStop(0, 'rgba(12,10,8,0)'); g.addColorStop(.12, 'rgba(12,10,8,.06)'); g.addColorStop(.28, 'rgba(12,10,8,.28)'); g.addColorStop(.48, 'rgba(12,10,8,.58)'); g.addColorStop(.7, 'rgba(12,10,8,.78)'); g.addColorStop(1, 'rgba(12,10,8,.9)'); c.globalAlpha = bye; c.fillStyle = g; c.fillRect(0, 0, 1080, H); c.globalAlpha = 1;
    g = c.createRadialGradient(150, 90 + top, 20, 150, 90 + top, 400); g.addColorStop(0, 'rgba(12,11,10,.5)'); g.addColorStop(.5, 'rgba(12,11,10,.2)'); g.addColorStop(1, 'rgba(12,11,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 600, 520 + top);

    if (card) {
      const p = card.page, hh = p.size * 1.42, tot = q => q.lines.length * q.size * 1.42, T = B - tot(p), auto = [0, 1, 2, 4, 3, 8, 7, 9, 5, 6], at = LIST.findIndex(x => x[0] === p.move), v = opt.speed || 1, still = card.t === 9 && card.left === 9, left = card.last ? f.left : card.left;
      const now = mix(card.prev ? tot(card.prev) : 0, tot(p), out5(cl(card.t / .5))), x = out5(cl(left / .3));
      if (card.t > 0) MOVES[at < 0 ? auto[card.i % 10] : at](c, f, { p, t: still ? 99 : card.t * v, left: still ? 99 : left * v, dur: card.d * v, T, hh, R, s, H });
      if (card.t > 0 || card.prev) { c.fillStyle = s.accent; const h = now * (card.last ? x : 1); bar(c, 1024, B - h + 8, 7, h - 8); }   // العمود يطلع وينزل مع طول النص
      logo(c, f, 44, 44 + top, 236, t1 + .15);

      let bx = 1031; const by = B - Math.max(now, 1) - 66;
      const e = d => out5(cl((t1 - .15 - d) / .5)) * bye; c.font = f.font(32);
      if (opt.badge) { const k = e(0), w = c.measureText(s.name).width + 40; if (k > 0) { c.save(); c.globalAlpha = k * (s.id === 'ajel' ? .86 + .14 * Math.cos(t * 5) : 1); c.translate(0, 16 * (1 - k)); c.fillStyle = s.accent; bar(c, bx - w, by, w, 50, 14); f.word(s.name, bx - 20, by + 36, 32, s.onAccent); c.restore(); } bx -= w + 18; }
      if (opt.city) { const k = e(.1); if (k > 0) { c.save(); c.globalAlpha = k; c.translate(0, 16 * (1 - k)); shade(c, true); f.word(opt.city, bx, by + 37, 34, WHITE); c.restore(); shade(c, false); } }

      for (let i = 0; i < 6; i++) { // دوائر الشعار الست تعدّ وقت الجملة
        const a = back(cl((t1 - .3 - i * .05) / .4)) * bye; if (a <= 0) continue; const on = cl(card.part * 6 - i), cx = 1024 - i * 26, cy = B + 50;
        c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(cx, cy, Math.max(0, 6 * a), 0, 7); c.fill(); if (on) { c.fillStyle = s.accent; c.beginPath(); c.arc(cx, cy, 7.5 * out5(on), 0, 7); c.fill(); }
      }
    }

    if (!card) logo(c, f, 44, 44 + top, 236, t1 + .15);

    // الافتتاحية: خمسة أعمدة تطلع وتنزل بالتبادل ثم تكشف الفيديو
    if (opt.intro && t < 1.25) for (let i = 0; i < 5; i++) {
      const a = out5(cl((t + .22 - i * .035) / .4)), z = out5(cl((t - .5 - i * .06) / .5)), hh = H * a * (1 - z), even = i % 2;
      c.fillStyle = i === 2 ? '#17130f' : i % 2 ? '#211b15' : s.accent; c.fillRect(864 - i * 216 - 1, (z ? !even : even) ? 0 : H - hh, 218, hh);
    }
    if (opt.intro && t < .8) {
      const a = out5(cl((t - .02) / .3)), z = out5(cl((t - .5) / .25)), y = H / 2; c.save(); c.beginPath(); c.rect(0, y - 170, 1080, 340); c.clip();
      c.font = f.font(230); const w = c.measureText(s.name).width; 
      f.line([[s.name, 0]], 540, y + 58 + 340 * (1 - a) - 340 * z, 230, '#ffffff', '#ffffff', 'center'); c.restore();
    }
  },

  outro(c, f) {
    const { H, t, style: s } = f;
    for (let i = 0; i < 5; i++) { const a = out5(cl((t - i * .05) / .5)); c.fillStyle = '#17130f'; c.fillRect(864 - i * 216 - 1, i % 2 ? 0 : H - H * a, 218, H * a); }
    logo(c, f, 180, H / 2 - 190, 720, t - .35);
    const b = out5(cl((t - .8) / .6)); c.fillStyle = s.accent; bar(c, 540 - 130 * b, H / 2 + 112, 260 * b, 8);
    c.save(); c.beginPath(); c.rect(180, H / 2 + 118, 720, 92); c.clip();
    c.font = f.font(44); const z = Math.min(44, 44 * 660 / c.measureText(f.opt.outroText || ' ').width);
    f.line([[f.opt.outroText, 0]], 540, H / 2 + 186 + 92 * (1 - out5(cl((t - 1) / .5))), z, WHITE, WHITE, 'center'); c.restore();
  },
});
}
