// محرك الاستوديو: المقاطع والصوت والتصدير. شكل كل منصة في مجلدها داخل platforms
const VER = 11;
const Studio = (() => {
  const $ = id => document.getElementById(id);
  const cv = $('cv'), c = cv.getContext('2d', { alpha: false });
  const list = [], pics = {}, clips = [];
  const TRACKS = [{ id: 'news-2', name: 'موسيقى أخبار' }, { id: 'news-1', name: 'موسيقى عاجل' }];
  const OUTRO = 2.2, OVER = .5, KEY = 'alghad-studio-1';
  const S = { platform: '', style: '', texts: [{ s: 'اكتب النص الأول *هنا*' }, { s: 'ثم يظهر *النص الثاني* بحركة مختلفة' }, { s: 'أضف *نصوصًا* بقدر ما تريد' }], city: '', dur: '0', vol: 100, mvol: 25, music: 'auto', duck: true,
    H: 1350, fit: 'fill', motion: 'pages', move: 'auto', speed: 1, badge: true, intro: true, outro: true, outroText: 'تابعونا للمزيد من الأخبار' };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
  if (S.music === 'mine') S.music = 'auto';
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  let P, ST, T = 0, playing = false, exporting = false, cur = null, t0 = 0, token = 0, mine = null, demoEnd = 0, rec = null, result = null;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const say = m => { $('msg').hidden = !m; $('msg').textContent = m || ''; };
  const ease = (t, a, d) => { const v = Math.min(1, Math.max(0, (t - a) / d)); return v >= 1 ? 1 : v <= 0 ? 0 : 1 - 2 ** (-10 * v); };
  const font = z => `700 ${z}px Cairo`;

  // ---------- النص
  const parse = s => { // يقسم النص إلى كلمات مع علامة التلوين
    let on = 0; const out = [];
    s.split('\n').forEach((ln, i) => { if (i) out.push(null); ln.split(/(\*)/).forEach(p => { if (p === '*') on ^= 1; else p.split(/\s+/).filter(Boolean).forEach(w => out.push([w, on])); }); });
    return out.reduce((a, w) => { const l = a.at(-1), en = x => x && /^[\x21-\x7e]+$/.test(x[0]) && /[a-z]/i.test(x[0]); en(w) && l && l[1] === w[1] && /^[\x20-\x7e]+$/.test(l[0]) && /[a-z]/i.test(l[0]) ? a[a.length - 1] = [l[0] + ' ' + w[0], w[1]] : a.push(w); return a; }, []);
  };
  const width = words => c.measureText(words.map(w => w[0]).join(' ')).width;
  const cache = new Map();
  // يقسم النص إلى جمل قصيرة (سطران لكل جملة) تدخل وتخرج بالتتابع، وتتكرر إذا طال الفيديو
  function pages(full) {
    const W = P.textW || 900, key = 'p' + full + W + P.id + S.move + JSON.stringify(S.texts); if (cache.has(key)) return cache.get(key);
    const out = [];   // كل نص: قائمة جمله
    for (const x of S.texts) {
      const b = x.s.trim(); if (!b.replace(/[\s*]/g, '')) continue; const mine = [];
      const move = x.move || S.move; if (full) mine.push({ ...layout(b, W, 560, 96, 40), move });
      else {
        const M = P.size || 100, L = layout(b, W, 1e5, M * .94, M * .94, true).lines, g = [];
        for (let i = 0; i < L.length; i += 2) g.push(L.slice(i, i + 2));
        if (g.length > 1 && g.at(-1).flat().length < 2) g.at(-2).push(...g.pop());
        g.forEach(y => mine.push({ ...layout(y, W, 1e5, M, M * .74), move }));
      }
      mine.at = x.at === '' || x.at == null || isNaN(x.at) ? null : +x.at; out.push(mine);
    }
    cache.set(key, out); return out;
  }
  // متى تبدأ كل جملة ومتى تنتهي
  const need = p => 1.3 + p.lines.flat().length * .38;
  function plan(win, lead) {
    const ts = pages(S.motion === 'full'), out = [], sum = a => a.reduce((n, p) => n + need(p), 0); if (!ts.length) return out;
    const fill = (ps, a, b) => { const k = (b - a) / sum(ps); for (const p of ps) { out.push({ page: p, a, d: need(p) * k }); a += need(p) * k; } };
    if (ts.every(t => t.at === null)) {
      const all = ts.flat(), span = Math.max(1, win - lead), turns = S.motion === 'full' ? 1 : Math.max(1, Math.round(span / sum(all)));
      fill(Array(turns).fill(all).flat(), lead, lead + span); return out;
    }
    const st = ts.map(t => t.at === null ? null : Math.min(t.at, win - .3)); st[0] ??= lead;
    for (let i = 1; i < st.length; i++) if (st[i] === null) { let j = i; while (j < st.length && st[j] === null) j++; const z = j < st.length ? st[j] : win; st[i] = st[i - 1] + Math.max(.3, (z - st[i - 1]) / (j - i + 1)); }
    const o = ts.map((t, i) => [t, st[i]]).sort((x, y) => x[1] - y[1]);
    o.forEach(([t, a], i) => { const b = i + 1 < o.length ? o[i + 1][1] : win; if (b - a > .2 && a < win) fill(t, a, b); });
    return out;
  }
  function layout(text, maxW, maxH, max, min, raw) {
    const k = [JSON.stringify(text), maxW, maxH, max, min].join('|'); if (cache.has(k)) return cache.get(k);
    const words = Array.isArray(text) ? text.flatMap((l, i) => i ? [null, ...l] : l) : parse(text); let want = Array.isArray(text) ? Math.min(2, text.length) : 0; let r, first;
    for (let z = max; ; z -= 2) {
      c.font = font(z); const lines = [[]];
      for (const [wi, w] of words.entries()) {
        if (!w) { if (lines.at(-1).length) lines.push([]); continue; }
        let run = [w]; if (w[1] && !words[wi - 1]?.[1]) { for (let j = wi + 1; words[j]?.[1]; j++) run.push(words[j]); if (width(run) > maxW) run = [w]; }   // لا نفصل العبارة البارزة على سطرين
        if (lines.at(-1).length && width([...lines.at(-1), ...run]) > maxW) lines.push([]);
        lines.at(-1).push(w);
      }
      const L = lines.filter(l => l.length), step = z * 1.52; r = { lines: L, size: z, step, h: L.length * step };
      if (raw) break;
      const ok = r.h <= maxH && (want ? L.length <= want : L.length <= Math.max(3, 9 - z / 14)) && L.every(l => width(l) <= maxW);
      if (ok && (L.length < 2 || L.at(-1).length > 1)) break;       // لا نترك كلمة وحيدة في السطر الأخير
      if (ok) first ||= r;
      if (first && z < first.size * .8) { r = first; break; }
      if (z <= min) { if (!first && want && want < 4) { want++; z = max + 2; continue; } r = first || r; break; }
    }
    if (cache.size > 200) cache.clear(); cache.set(k, r); return r;
  }
  // يعطي موضع كل كلمة في السطر من اليمين، لتحريكها وحدها
  function spots(words, x, z, align = 'right') {
    c.font = font(z); const sp = c.measureText(' ').width, ws = words.map(w => c.measureText(w[0]).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
    if (align === 'center') x += tot / 2;
    return words.map(([s, h], i) => { const o = { s, h, x, w: ws[i], sp }; x -= ws[i] + sp; return o; });
  }
  function word(s, x, y, z, col) { c.font = font(z); c.direction = 'rtl'; c.textAlign = 'right'; c.fillStyle = col; c.fillText(s, x, y); }
  function line(words, x, y, z, col, hi, align = 'right') {
    c.font = font(z); c.direction = 'rtl'; c.textAlign = align;
    const runs = []; for (const [w, h] of words) runs.length && runs.at(-1)[1] === h ? runs.at(-1)[0] += ' ' + w : runs.push([w, h]);
    const sp = c.measureText(' ').width;
    if (align === 'center') { x += c.measureText(runs.map(r => r[0]).join(' ')).width / 2; c.textAlign = 'right'; }
    for (const [s, h] of runs) { c.fillStyle = h ? hi : col; c.fillText(s, x, y); x -= c.measureText(s).width + sp; }
  }

  // ---------- الخط الزمني
  const len = k => k.out - k.in;
  const ready = () => clips.filter(k => k.ok);
  const segs = () => { let a = 0; const r = ready().map(k => { const s = { k, a, d: len(k) }; a += s.d; return s; }); if (!r.length) { r.push({ k: null, a: 0, d: 8 }); a = 8; } if (S.outro) { r.push({ outro: true, a, d: OUTRO }); a += OUTRO; } r.total = a; r.body = S.outro ? a - OUTRO : a; return r; };
  const at = (q, t) => q.find(s => t < s.a + s.d) || q.at(-1);

  // ---------- الرسم
  const tiny = document.createElement('canvas'); tiny.width = 36; tiny.height = 45;
  const snap = document.createElement('canvas'), hold = document.createElement('canvas'); hold.width = 0; snap.width = 0;
  function media(k, H) {
    const el = k.shot || k.el, w = el.displayWidth || el.videoWidth || el.naturalWidth || el.width, h = el.displayHeight || el.videoHeight || el.naturalHeight || el.height;
    if (!w || (k.video && !k.shot && el.readyState < 2)) { if (hold.width) c.drawImage(hold, 0, 0, 1080, H); else { c.fillStyle = '#000'; c.fillRect(0, 0, 1080, H); } return; }
    const put = (x, z, W, HH, fx) => { const s = z(W / w, HH / h); x.drawImage(el, (W - w * s) * fx, (HH - h * s) / 2, w * s, h * s); };
    const fx = k.fx / 100;
    if (S.fit === 'fill') return put(c, Math.max, 1080, H, fx);
    c.fillStyle = '#000'; c.fillRect(0, 0, 1080, H);
    if (S.fit === 'blur') { const x = tiny.getContext('2d'); put(x, Math.max, 36, 45, .5); c.globalAlpha = .6; c.drawImage(tiny, -30, -30, 1140, H + 60); c.globalAlpha = 1; }
    put(c, Math.min, 1080, H, .5);
  }
  function draw(still) {
    if (!playing && !exporting && T === 0) still = true;   // المعاينة الساكنة تعرض التصميم مكتملًا
    const H = S.H, q = segs(), s = at(q, T);
    const Z = exporting || still === 'cover' ? 1 : COARSE ? .5 : .7, w0 = Math.round(1080 * Z), h0 = Math.round(H * Z); if (cv.height !== h0 || cv.width !== w0) { cv.width = w0; cv.height = h0; } c.setTransform(Z, 0, 0, Z, 0, 0);   // المعاينة أخف من التصدير
    c.globalAlpha = 1; c.imageSmoothingQuality = 'high';
    const f = { H, style: ST, img: n => pics[P.id + '/' + n] || Studio.blank, ease, font, line, spots, word, opt: { ...S, city: S.city.trim() } };
    if (s.outro) { if (snap.width) c.drawImage(snap, 0, 0, 1080, H); else { c.fillStyle = '#111'; c.fillRect(0, 0, 1080, H); } P.outro(c, { ...f, t: still ? 9 : T - s.a + OVER }); return; }
    if (s.k) { media(s.k, H); if (s.k.shot || (s.k.el.readyState !== 1 && s.k.el.readyState !== 0)) { if (hold.width !== 540 || hold.height !== H / 2) { hold.width = 540; hold.height = H / 2; } hold.getContext('2d').drawImage(cv, 0, 0, 540, H / 2); } }   // آخر لقطة سليمة، تظهر أثناء الانتقال بين المقاطع
    else { const g = c.createLinearGradient(0, 0, 1080, H); g.addColorStop(0, '#8d877f'); g.addColorStop(1, '#4d4944'); c.fillStyle = g; c.fillRect(0, 0, 1080, H); c.globalAlpha = .75; line([['أضف مقطعًا ليظهر هنا', 0]], 540, H * .36, 54, '#fff', '#fff', 'center'); c.globalAlpha = 1; }
    if (s.k && s === q.filter(x => !x.outro).at(-1) && s.a + s.d - T < .5) { snap.width = 540; snap.height = H / 2; snap.getContext('2d').drawImage(cv, 0, 0, 540, H / 2); }
    const win = Math.min(+S.dur || q.body, q.body), lead = S.intro ? .75 : 0, pl = plan(win, lead);
    let i = pl.findIndex(p => T < p.a + p.d); if (still) i = Math.max(0, i);
    if (i >= 0 && (T < win || still)) {
      const p = pl[i], ct = T - p.a, near = i && pl[i - 1].a + pl[i - 1].d > p.a - .01, next = pl[i + 1];
      if (ct >= 0 || still || i === 0) f.card = { page: still === 'cover' ? pages(true)[0][0] : p.page, prev: near ? pl[i - 1].page : null, i: still === 'cover' ? 0 : i, t: still ? 9 : ct, left: still ? 9 : p.d - ct, d: p.d, part: still ? 1 : Math.max(0, ct / p.d), last: !next };
    }
    P.draw(c, { ...f, t: still ? 9 : T, left: still ? 9 : win - T });
    if (S.outro && !still && T > q.body - OVER) { c.globalAlpha = 1; P.outro(c, { ...f, t: T - q.body + OVER }); }   // الخاتمة تبدأ والفيديو ما زال يتحرك
  }
  const refresh = () => { const q = segs(); $('scrub').max = q.total; $('scrub').value = T; $('time').textContent = `${fmt(T)} / ${fmt(q.total)}`; if (!playing) draw(); };

  // ---------- الصوت
  let ac, master, speakers, sink, mg, mEl, an, duckG = 1; const buf = new Uint8Array(256);
  function audio() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); speakers = ac.createGain(); sink = ac.createMediaStreamDestination(); an = ac.createAnalyser(); an.fftSize = 256;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 12; lim.attack.value = .003;
    master.connect(lim); lim.connect(speakers); lim.connect(sink); speakers.connect(ac.destination);
    mEl = new Audio(); mEl.loop = true; mEl.preload = 'auto'; mg = ac.createGain(); mg.gain.value = 0; ac.createMediaElementSource(mEl).connect(mg); mg.connect(master);
    setMusic(); ac.resume();
  }
  const COARSE = matchMedia('(pointer:coarse)').matches;
  // في المعاينة يشغّل المقطع صوته بنفسه فيبقى مع صورته. نمرره عبر المازج فقط إذا تغيّر مستواه أو في التسجيل الحي
  function wire(k, force) { if (!ac || k.g || !k.video || !(force || (S.vol > 0 && S.vol < 100))) return; k.g = ac.createGain(); k.g.gain.value = 0; ac.createMediaElementSource(k.el).connect(k.g); k.g.connect(master); k.g.connect(an); }
  const HUSH = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
  function unlock(force) { // الآيفون يسمح بالتشغيل داخل اللمسة نفسها فقط، لذلك نفتح كل الأصوات قبل أي انتظار
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    audio(); clips.forEach(k => wire(k, force));
    if (mEl && !mEl.dataset.ok) { if (!mEl.src) mEl.src = HUSH; mEl.play().then(() => { mEl.dataset.ok = 1; if (!playing) mEl.pause(); }).catch(() => {}); }
    for (const k of ready()) if (k.video && !k.free) { k.free = true; k.el.play().catch(() => {}); k.el.pause(); }
  }
  const has = id => TRACKS.some(t => t.id === id), trackId = () => { const id = S.music === 'auto' ? ST.music : S.music; return id === 'mine' || has(id) ? id : 'none'; };
  const blobs = {}, raw = {};
  async function setMusic() {
    const id = trackId(); let u = '';
    if (id === 'mine') u = mine;
    else if (id !== 'none') { try { if (!blobs[id]) { raw[id] = await (await fetch(`music/${id}.mp3`)).blob(); blobs[id] = URL.createObjectURL(raw[id]); } u = blobs[id]; } catch { say('لم تُحمّل الموسيقى. تحقق من الاتصال، أو اختر ملفًا من جهازك.'); } }
    if (!mEl || id !== trackId() || mEl.dataset.u === u) return;
    mEl.dataset.u = u; if (u) { mEl.src = u; if (playing) mEl.play().catch(() => {}); } else { mEl.pause(); mEl.removeAttribute('src'); }
  }
  function mix(q) {
    for (const k of clips) { if (k.g) k.g.gain.value = playing && cur && cur.k === k ? S.vol / 100 : 0; if (k.video) k.el.muted = !S.vol || demoEnd > 0; }
    const self = cur && cur.k && cur.k.video && !cur.k.g && S.vol > 0;
    if (!mg) return;
    an.getByteTimeDomainData(buf); let p = 0; for (const v of buf) p = Math.max(p, Math.abs(v - 128));
    const goal = S.duck && (self || p > 6) ? .45 : 1; duckG += (goal - duckG) * (goal < duckG ? .18 : .025);
    mg.gain.value = playing && !demoEnd ? S.mvol / 100 * duckG * Math.min(1, T / .4 + .2) * Math.min(1, Math.max(0, (q.total - T) / 1.4)) : 0;
  }

  // ---------- التشغيل
  const once = (el, ev, ms) => new Promise(r => { const d = () => { clearTimeout(h); el.removeEventListener(ev, d); r(); }, h = setTimeout(d, ms); el.addEventListener(ev, d); });
  async function cue(k, t) { if (Math.abs(k.el.currentTime - t) < .03 && !k.el.seeking) return; const w = once(k.el, 'seeked', 2500); k.el.currentTime = t; await w; }
  async function enter(s, off) {
    const my = ++token, old = cur; cur = s; s.live = false;
    if (s.k && s.k.video) {
      await cue(s.k, s.k.in + off); if (my !== token || !playing) return;
      try { await s.k.el.play(); } catch (e) { if (my === token && e.name !== 'AbortError') { stop(); say('منع المتصفح تشغيل المقطع. اضغط «تشغيل» مرة أخرى.'); } return; }
      if (my !== token) return;
    }
    if (old && old.k && old.k.video && old.k !== (s.k || 0)) old.k.el.pause();
    if (s.outro) clips.forEach(k => k.video && k.el.pause());
    t0 = performance.now() - off * 1000; s.live = true;
    const q = segs(), n = q[q.findIndex(x => x.a === s.a) + 1]; if (n && n.k && n.k.video && n.k !== s.k) cue(n.k, n.k.in);
  }
  async function play(from = T) {
    const q = segs(); if (from >= q.total - .05) from = 0;
    say(''); unlock(); T = from; playing = true; $('play').textContent = 'إيقاف'; duckG = 1;
    const s = at(q, T);
    await setMusic(); if (mEl.src) { try { mEl.currentTime = mEl.duration ? T % mEl.duration : 0; } catch {} mEl.play().catch(() => {}); }
    await enter(s, T - s.a); if (playing) requestAnimationFrame(tick);
  }
  function stop() { playing = false; demoEnd = 0; token++; clips.forEach(k => k.video && k.el.pause()); mEl && mEl.pause(); cur = null; $('play').textContent = 'تشغيل'; if (ac) mix(segs()); refresh(); }
  let drawn = 0;
  function tick(now = 0) {
    if (!playing) return;
    if (!exporting && now - drawn < 28 && now >= drawn) return requestAnimationFrame(tick); drawn = now;   // ٣٠ لقطة في الثانية تكفي وتخفف الحمل عن الهاتف
    const q = segs(), s = cur;
    if (s && s.live) {
      const off = s.k && s.k.video ? s.k.el.currentTime - s.k.in : (performance.now() - t0) / 1000;
      T = s.a + Math.min(Math.max(0, off), s.d - .001);
      if (off >= s.d - .02 || (s.k && s.k.video && s.k.el.ended)) {
        const n = q[q.findIndex(x => x.a === s.a) + 1];
        if (n) enter(n, 0); else { T = q.total; draw(); if (exporting) { exporting = 'end'; rec.stop(); } T = 0; return stop(); }
      }
    }
    if (demoEnd && T >= demoEnd) { const t = T; stop(); return seek(Math.max(0, t - .9)); }
    mix(q); draw(); $('scrub').value = T; $('time').textContent = `${fmt(T)} / ${fmt(q.total)}`; if (exporting) $('bar').value = T / q.total;
    requestAnimationFrame(tick);
  }
  async function seek(t) { if (playing) stop(); T = t; const s = at(segs(), t); refresh(); if (s.k && s.k.video) { await cue(s.k, s.k.in + t - s.a); if (T === t && !playing) refresh(); } }

  // يعرض حركة النص رقم i وحدها في المعاينة
  const first = i => { const q = segs(), mine = pages(S.motion === 'full')[S.texts.slice(0, i).filter(x => x.s.replace(/[\s*]/g, '')).length]; return mine && plan(Math.min(+S.dur || q.body, q.body), S.intro ? .75 : 0).find(y => y.page === mine[0]); };
  function demo(i) { if (exporting) return; if (playing) stop(); const p = first(i); if (!p) return refresh(); clips.forEach(k => k.video && (k.el.muted = true)); demoEnd = p.a + Math.min(p.d, Math.max(2.6, p.d)) - .02; play(Math.max(.01, p.a)); }

  // ---------- المقاطع
  function add(file) {
    const video = file.type.startsWith('video') || /\.(mp4|mov|m4v|webm)$/i.test(file.name), el = document.createElement(video ? 'video' : 'img');
    const k = { el, file, video, name: file.name, in: 0, out: 5, dur: 60, fx: 50, ok: false, url: URL.createObjectURL(file) }; clips.push(k);
    const bad = () => { if (k.ok || !clips.includes(k)) return; drop(k); say(`تعذر فتح «${file.name}» في هذا المتصفح. جرّب حفظه بصيغة MP4 (H.264) أو افتح الصفحة في Safari.`); };
    const good = async () => { if (k.ok) return; if (video) { k.dur = el.duration; if (!isFinite(k.dur) || !k.dur || !el.videoWidth) return bad(); try { k.track = await Media.open(file); if (k.track && k.track.end > .5) k.dur = Math.min(k.dur, k.track.end); } catch { k.track = null; } if (!clips.includes(k)) return; k.out = k.dur; } k.ok = true; clipUI(); if (video) { await once(el, 'loadeddata', 1500 * (el.readyState < 2)); await cue(k, .05); } seek(segs().find(s => s.k === k)?.a || 0); };
    el.onerror = bad; if (video) { el.playsInline = true; el.setAttribute('playsinline', ''); el.preload = 'auto'; el.onloadedmetadata = good; setTimeout(bad, 30000); } else el.onload = good;
    el.src = k.url; $('pool').append(el); if (video) el.load();
  }
  function drop(k) { if (playing) stop(); clips.splice(clips.indexOf(k), 1); if (k.video) { k.el.pause(); } k.el.onerror = null; k.el.remove(); URL.revokeObjectURL(k.url); T = 0; clipUI(); refresh(); }
  function clipUI() {
    $('clips').replaceChildren(...clips.map((k, i) => {
      const d = document.createElement('div'); d.className = 'clip';
      const top = document.createElement('div'); top.className = 'top'; const n = document.createElement('span'); n.textContent = k.ok ? k.name : `جارٍ فتح ${k.name}`; top.append(n);
      const b = (t, l, f) => { const x = document.createElement('button'); x.textContent = t; x.setAttribute('aria-label', `${l} ${k.name}`); x.onclick = f; top.append(x); };
      if (i) b('↑', 'قدّم', () => { if (playing) stop(); clips.splice(i - 1, 0, clips.splice(i, 1)[0]); clipUI(); seek(0); });
      b('حذف', 'حذف', () => drop(k)); d.append(top);
      const row = (t, min, max, st, v, show, set) => { const r = document.createElement('div'); r.className = 'r'; const a = document.createElement('span'), x = document.createElement('input'), o = document.createElement('output'); a.textContent = t; Object.assign(x, { type: 'range', min, max, step: st }); x.value = v; x.setAttribute('aria-label', `${t} ${k.name}`); o.textContent = show(v); x.oninput = () => { x.value = set(+x.value); o.textContent = show(+x.value); }; r.append(a, x, o); d.append(r); };
      const sec = v => v.toFixed(1) + ' ث', start = () => segs().find(s => s.k === k).a;
      if (k.ok && k.video) { row('البداية', 0, k.dur, .1, k.in, sec, v => { k.in = Math.min(v, k.out - .5); if (k.in < 0) k.in = 0; seek(start()); return k.in; }); row('النهاية', 0, k.dur, .1, k.out, sec, v => { k.out = Math.min(k.dur, Math.max(v, k.in + .5)); if (k.dur - k.out < .1) k.out = k.dur; seek(start() + len(k) - .05); return k.out; }); }
      if (k.ok && !k.video) row('المدة', 1, 60, .5, k.out, sec, v => { k.out = v; refresh(); return v; });
      if (k.ok) row('موضع القص', 0, 100, 1, k.fx, v => v + '%', v => { k.fx = v; refresh(); return v; });
      return d;
    }));
    sync();
  }

  // ---------- التصدير والحفظ
  const MIME = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const lock = on => { document.querySelectorAll('button,input,select,textarea').forEach(e => { if (e.id !== 'cancel') e.disabled = on; }); if (!on) sync(); };
  // يمزج صوت المقاطع مع الموسيقى دفعة واحدة على الخط الزمني نفسه
  async function soundtrack(q, say2) {
    const sr = Media.RATE, N = Math.ceil(q.total * sr), oc = new OfflineAudioContext(2, N, sr), out = oc.createDynamicsCompressor(); out.threshold.value = -4; out.ratio.value = 12; out.attack.value = .003; out.connect(oc.destination);
    const env = new Float32Array(Math.ceil(q.total * 50) + 1), cacheA = new Map();
    for (const s of q) if (s.k && s.k.video && S.vol > 0) {
      let b = null, o0 = s.k.in;
      try { const m = await Media.open(s.k.file, 'soun'), x = m && await Media.pcm(m, s.k.in, s.k.in + s.d); if (x) { b = oc.createBuffer(x.data.length, x.data[0].length, x.sr); x.data.forEach((d, i) => b.copyToChannel(d, i)); o0 = 0; say2.exact = true; } } catch (e) { console.warn(e); b = null; }
      if (!b) b = cacheA.get(s.k); if (b === undefined) { try { b = await oc.decodeAudioData(await s.k.file.arrayBuffer()); } catch { b = null; if (s.k.el.webkitAudioDecodedByteCount || s.k.el.audioTracks?.length) say2.push(s.k.name); } cacheA.set(s.k, b); } if (!b) continue;
      const n = oc.createBufferSource(), g = oc.createGain(), v = S.vol / 100, e = s.a + s.d; n.buffer = b; g.gain.setValueAtTime(0, s.a); g.gain.linearRampToValueAtTime(v, s.a + .01); g.gain.setValueAtTime(v, Math.max(s.a + .01, e - .04)); g.gain.linearRampToValueAtTime(0, e); n.connect(g); g.connect(out); n.start(s.a, o0, s.d);
      const d = b.getChannelData(0), h = b.sampleRate / 50; for (let i = 0; i < s.d * 50; i++) { const a = Math.floor((o0 * 50 + i) * h); let m = 0; for (let j = a; j < a + h && j < d.length; j += 8) m = Math.max(m, Math.abs(d[j])); env[Math.floor(s.a * 50) + i] = m * v; }
    }
    const id = trackId();
    if (raw[id] && S.mvol > 0) { try {
      const b = await oc.decodeAudioData(await raw[id].arrayBuffer()), n = oc.createBufferSource(), g = oc.createGain(), cur = new Float32Array(env.length); let x = 1;
      for (let i = 0; i < cur.length; i++) { const t = i / 50, goal = S.duck && env[i] > .047 ? .45 : 1; x += (goal - x) * (goal < x ? .2 : .03); cur[i] = S.mvol / 100 * x * Math.min(1, t / .4 + .2) * Math.min(1, Math.max(0, (q.total - t) / 1.4)); }
      n.buffer = b; n.loop = true; g.gain.setValueCurveAtTime(cur, 0, q.total); n.connect(g); g.connect(out); n.start(0);
    } catch { say2.push('الموسيقى'); } }
    return oc.startRendering();
  }
  const spin = document.createElement('canvas');
  async function shot(k, t) {           // يضع لقطة الثانية t من المقطع في k.shot
    if (!k.video) return;
    if (!k.rd && k.solid === undefined) k.solid = await Media.can(k.track);
    if (k.solid) try {
      if (!k.rd || t < k.rt) { k.rd?.close(); k.rd = Media.reader(k.track, t); } k.rt = t; const f = await k.rd.at(t), rot = k.track.rot; if (!f) throw new Error('no picture');
      if (!rot) { k.shot = f; return; }
      const a = f.displayWidth, b = f.displayHeight, z = Math.min(1, 1920 / Math.max(a, b)), side = rot % 180; spin.width = (side ? b : a) * z; spin.height = (side ? a : b) * z; const x = spin.getContext('2d'); x.translate(spin.width / 2, spin.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(f, -a * z / 2, -b * z / 2, a * z, b * z); k.shot = spin; return;
    } catch { k.rd?.close(); k.rd = null; k.solid = false; k.shot = null; }
    await cue(k, t);                    // بديل: قفز دقيق داخل المقطع لكل لقطة
  }
  async function run() {
    const H = S.H, sup = await Media.support(1080, H); if (!sup) return live();
    unlock(); stop(); say(''); exporting = true; result = null; let off = false, wake; $('cancel').onclick = () => off = true;
    $('done').hidden = true; $('prog').hidden = false; $('export').hidden = true; $('bar').value = 0; lock(true); try { wake = await navigator.wakeLock.request('screen'); } catch {}
    const miss = [], keepT = T; let blob = null, fail = '';
    try {
      await document.fonts.ready; await setMusic(); const q = segs(), N = Math.round(q.total * Media.FPS), sound = await soundtrack(q, miss);
      hold.width = snap.width = 0; T = 0; draw();
      blob = await Media.encode({ cv, sup, N, sound, stopped: () => off, tick: v => { $('bar').value = v; $('scrub').value = T; $('time').textContent = `${fmt(T)} / ${fmt(q.total)}`; }, paint: async t => { T = Math.min(t, q.total - .001); const s = at(q, T); for (const k of clips) if (k.rd && k !== s.k) { k.rd.close(); k.rd = null; k.shot = null; } if (s.k) await shot(s.k, s.k.in + T - s.a); draw(); } });
    } catch (e) { console.error(e); fail = e.message || String(e); }
    for (const k of clips) { k.rd?.close(); k.rd = null; k.shot = null; delete k.solid; }
    wake?.release(); exporting = false; lock(false); $('prog').hidden = true; $('export').hidden = false; T = keepT; seek(0);
    if (blob) { finish(blob, blob.type); $('fmt').textContent += ` · نسخة ${VER} · ${sup.kind}${sup.prime ? ' ' + Math.round(sup.prime / 48) : ''}${miss.exact ? ' · دقيق' : ''}`; } else if (!off) say(`لم يكتمل التصدير. أعد المحاولة، أو جرّب مقطعًا أقصر. (${fail.slice(0, 80)})`);
    if (blob && miss.length) say(`صُدّر الفيديو، لكن تعذرت قراءة صوت: ${miss.join('، ')}`);
  }
  function finish(blob, ty) {
    const mp4 = ty.includes('mp4'), mov = ty.includes('quicktime'); result = { blob, name: fileName(mp4 ? 'mp4' : mov ? 'mov' : 'webm') }; if ($('res').src) URL.revokeObjectURL($('res').src); $('res').src = URL.createObjectURL(blob); $('done').hidden = false;
    $('fmt').textContent = `${(blob.size / 1e6).toFixed(1)} ميغابايت، ${mp4 ? 'MP4' : mov ? 'MOV' : 'WebM. هذا المتصفح لا يصدّر MP4، وبعض المنصات لا تقبل WebM'}`; $('done').scrollIntoView({ block: 'nearest' });
  }
  async function live() {               // للأجهزة القديمة فقط: تسجيل حي بسرعة العرض
    $('hint').textContent = 'هذا الجهاز يسجّل بسرعة العرض، وقد يتأخر الصوت قليلًا. الأفضل تحديث النظام. أبقِ الصفحة مفتوحة.';
    if (!window.MediaRecorder || !cv.captureStream) return say('هذا المتصفح لا يدعم التصدير. حدّث الجهاز أو استخدم Chrome.');
    stop(); say(''); unlock(true); await document.fonts.ready;
    const type = MIME.find(m => MediaRecorder.isTypeSupported(m)) || '', st = cv.captureStream(30); sink.stream.getAudioTracks().forEach(a => st.addTrack(a));
    const chunks = []; rec = new MediaRecorder(st, { ...(type && { mimeType: type }), videoBitsPerSecond: 10e6, audioBitsPerSecond: 192000 });
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    let wake; try { wake = await navigator.wakeLock.request('screen'); } catch {}
    const broke = () => { if (document.hidden && exporting === true) abort('توقف التصدير لأن الصفحة أُغلقت أو انتقلت إلى الخلفية. أعد التصدير وأبقِها ظاهرة.'); };
    const abort = m => { exporting = 'no'; stop(); if (rec.state !== 'inactive') rec.stop(); say(m); };
    document.addEventListener('visibilitychange', broke); $('cancel').onclick = () => abort('');
    rec.onstop = () => {
      const ok = exporting === 'end'; exporting = false; speakers.gain.value = 1; wake?.release(); document.removeEventListener('visibilitychange', broke); st.getVideoTracks().forEach(t => t.stop()); lock(false); $('prog').hidden = true; $('export').hidden = false; seek(0);
      if (!ok) return; const ty = (rec.mimeType || type).split(';')[0] || 'video/mp4', blob = new Blob(chunks, { type: ty }); if (blob.size < 2000) return say('لم ينتج ملف. أعد المحاولة أو جرّب متصفحًا آخر.');
      finish(blob, ty);
    };
    rec.onerror = () => abort('حدث خطأ أثناء التصدير. جرّب مرة أخرى.');
    $('done').hidden = true; $('prog').hidden = false; $('export').hidden = true; lock(true); speakers.gain.value = 0; exporting = true;
    const q = segs(); T = 0; if (q[0].k.video) await cue(q[0].k, q[0].k.in); draw(); if (exporting !== true) return;
    await setMusic(); rec.start(); play(0);
  }
  const fileName = e => `${P.name} ${ST.name} ${(S.texts[0]?.s || '').replace(/\*/g, '').split('\n')[0].replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 40)}.${e}`;
  async function save(blob, name) {
    try {
      if (window.claude?.use) { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return; } }
      const file = new File([blob], name, { type: blob.type });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) { if (e.name !== 'AbortError') say('لم يُحفظ الملف. اضغط مطولًا على الفيديو واحفظه، أو افتح الأداة من رابطها المباشر.'); }
  }

  // ---------- الواجهة
  const seg = (el, items, get, set) => { el.replaceChildren(...items.map(([v, n]) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', get() === v); b.onclick = () => set(v); return b; })); };
  function look() {
    P = list.find(p => p.id === S.platform) || list[0]; S.platform = P.id; ST = P.styles.find(s => s.id === S.style) || P.styles[0]; S.style = ST.id;
    const known = m => P.moves?.some(x => x.id === m); if (S.move !== 'auto' && !known(S.move)) S.move = 'auto'; S.texts.forEach(x => { if (x.move && !known(x.move)) x.move = ''; });   // لكل منصة حركاتها
    document.documentElement.dataset.platform = P.id; document.documentElement.style.setProperty('--a', ST.accent); document.documentElement.style.setProperty('--on', ST.onAccent);
    $('platforms').hidden = true; seg($('platforms'), list.map(p => [p.id, p.name]), () => P.id, v => { S.platform = v; S.style = ''; look(); });
    seg($('styles'), P.styles.map(s => [s.id, s.name]), () => ST.id, v => { S.style = v; look(); });
    $('styles').querySelectorAll('button').forEach(b => b.style.flex = 1);
    $('badgeL').textContent = `كلمة «${ST.name}» فوق النص`; setMusic(); sync(); refresh();
  }
  function sync() {
    const n = ready().length, q = segs(); keep();
    $('export').disabled = $('cover').disabled = !n;
    $('sum').textContent = n ? `${P.name}، ${ST.name}. المدة ${fmt(q.total)}، المقاس 1080×${S.H}.` : 'أضف مقطعًا أولًا من خطوة «المقاطع».';
    $('volo').textContent = S.vol + '%'; $('mvolo').textContent = S.mvol + '%';
    $('sizes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.H));
  }
  function textUI() {
    $('texts').replaceChildren(...S.texts.map((x, i) => {
      const d = document.createElement('div'); d.className = 'clip';
      const ta = document.createElement('textarea'); ta.value = x.s; ta.rows = 2; ta.maxLength = 500; ta.id = 'text' + i; ta.setAttribute('aria-label', `النص ${i + 1}`);
      ta.oninput = () => { x.s = ta.value; keep(); show(i); };
      const row = document.createElement('div'); row.className = 'top'; const l = document.createElement('label'), n = document.createElement('input'); l.className = 'at'; l.append('يبدأ عند الثانية'); n.type = 'number'; n.min = 0; n.step = .5; n.inputMode = 'decimal'; n.placeholder = 'تلقائي'; n.value = x.at ?? ''; n.id = 'at' + i; l.append(n);
      n.oninput = () => { x.at = n.value === '' ? null : +n.value; keep(); show(i); };
      const del = document.createElement('button'); del.textContent = 'حذف'; del.setAttribute('aria-label', `حذف النص ${i + 1}`); del.disabled = S.texts.length < 2; del.onclick = () => { S.texts.splice(i, 1); textUI(); refresh(); keep(); };
      const ml = document.createElement('label'), ms = document.createElement('select'); ml.className = 'at'; ml.append('حركته'); ms.id = 'move' + i; ms.add(new Option('مثل الاختيار العام', '')); P.moves?.forEach(m => ms.add(new Option(`${m.name}، ${m.mood}`, m.id))); ms.value = x.move || '';
      ms.onchange = () => { x.move = ms.value; keep(); demo(i); }; ml.append(ms); ml.hidden = !P.moves;
      row.append(l, del); d.append(ta, row, ml); return d;
    }));
  }
  function moveUI() {
    const all = P.moves ? [{ id: 'auto', name: 'منوّع', mood: 'كل نص بحركة' }, ...P.moves] : []; $('movebox').hidden = !all.length;
    $('moves').replaceChildren(...all.map(m => { const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('small'); n.textContent = m.name; t.textContent = m.mood; b.append(n, t); b.setAttribute('aria-pressed', S.move === m.id); b.onclick = () => { S.move = m.id; S.texts.forEach(x => x.move = ''); keep(); moveUI(); textUI(); demo(0); }; return b; }));
    $('speeds').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.v === S.speed); b.onclick = () => { S.speed = +b.dataset.v; keep(); moveUI(); demo(0); }; });
  }
  function show(i) { // تقفز المعاينة إلى النص الذي تكتبه
    const q = segs(), p = first(i);
    p ? seek(Math.min(p.a + Math.min(1.6, p.d * .6), q.total - .01)) : refresh();
  }
  function start() {
    const opts = [...(TRACKS.length ? [['auto', 'تلقائي حسب القالب']] : []), ...TRACKS.map(t => [t.id, t.name]), ['none', 'بلا موسيقى']]; opts.forEach(([v, n]) => $('music').add(new Option(n, v)));
    look(); moveUI(); textUI(); $('addText').onclick = () => { S.texts.push({ s: '' }); textUI(); $('texts').lastChild.querySelector('textarea').focus(); };
    if (!TRACKS.length) S.music = 'none';
    for (const id of ['city', 'dur', 'vol', 'mvol', 'music', 'duck', 'fit', 'motion', 'badge', 'intro', 'outro', 'outroText']) {
      const e = $(id), b = e.type === 'checkbox'; b ? e.checked = S[id] : e.value = S[id];
      e.addEventListener(e.tagName === 'SELECT' || b ? 'change' : 'input', () => { S[id] = b ? e.checked : e.type === 'range' ? +e.value : e.value; if (id === 'music') setMusic(); if (T > segs().total) T = 0; sync(); refresh(); });
    }
    $('files').onchange = e => { say(''); [...e.target.files].forEach(add); e.target.value = ''; clipUI(); };
    $('mfile').onchange = e => { const f = e.target.files[0]; if (!f) return; if (mine) URL.revokeObjectURL(mine); mine = URL.createObjectURL(f); raw.mine = f; let o = $('music').querySelector('[value=mine]'); if (!o) { o = new Option('', 'mine'); $('music').add(o); } o.textContent = f.name; $('music').value = S.music = 'mine'; setMusic(); e.target.value = ''; };
    $('sizes').onclick = e => { const v = +e.target.dataset.v; if (v) { S.H = v; sync(); refresh(); } };
    $('play').onclick = () => playing ? stop() : play(); $('restart').onclick = () => { stop(); play(0); };
    $('scrub').oninput = e => seek(+e.target.value);
    $('export').onclick = run; $('save').onclick = () => result && save(result.blob, result.name);
    $('cover').onclick = () => { if (playing) stop(); draw('cover'); cv.toBlob(b => { draw(); save(b, fileName('png')); }, 'image/png'); };
    document.querySelector('nav').onclick = e => { const p = e.target.dataset.p; if (!p) return; document.querySelectorAll('nav button').forEach(b => { b.setAttribute('aria-selected', b.dataset.p === p); $('p-' + b.dataset.p).hidden = b.dataset.p !== p; }); };
    look();
    document.fonts.load('700 40px Cairo', 'خبر').then(() => { cache.clear(); refresh(); });
    list.forEach(p => p.images.forEach(async n => { try { const i = new Image(); i.src = URL.createObjectURL(await (await fetch(p.dir + n)).blob()); await i.decode(); pics[p.id + '/' + n] = i; refresh(); } catch { say('لم تُحمّل ملفات المنصة. أعد تحميل الصفحة.'); } }));
  }
  const blank = document.createElement('canvas'); blank.width = blank.height = 1;
  const pick = id => { if (playing) stop(); if (S.platform !== id) { $('done').hidden = true; result = null; } S.platform = id; S.style = ''; cache.clear(); look(); moveUI(); textUI(); };
  return { add: p => list.push(p), start, blank, pick, pause: () => playing && stop() };
})();
