// قراءة ملفات MP4/MOV لقطة لقطة، وكتابة ملف MP4. كل لقطة وكل عينة صوت لها وقتها الدقيق، فلا ينفصل الصوت عن الصورة
const Media = (() => {
  // ---------- القراءة
  const boxes = (v, a, b) => { const o = []; while (a + 8 <= b) { let n = v.getUint32(a), h = 8; const t = String.fromCharCode(v.getUint8(a + 4), v.getUint8(a + 5), v.getUint8(a + 6), v.getUint8(a + 7)); if (n === 1) { n = Number(v.getBigUint64(a + 8)); h = 16; } else if (n === 0) n = b - a; if (n < h) break; o.push({ t, a: a + h, b: Math.min(a + n, b) }); a += n; } return o; };
  const hex2 = n => n.toString(16).padStart(2, '0');
  async function open(file, want = 'vide') {           // يرجع مسار الفيديو أو null إذا لم يكن الملف من نوع يمكن قراءته
    let p = 0, moov = null;
    while (p + 8 <= file.size) {
      const v = new DataView(await file.slice(p, p + 16).arrayBuffer()); let n = v.getUint32(0), t = ''; for (let i = 4; i < 8; i++) t += String.fromCharCode(v.getUint8(i));
      if (n === 1) n = Number(v.getBigUint64(8)); else if (n === 0) n = file.size - p; if (n < 8) return null;
      if (t === 'moov') { moov = new DataView(await file.slice(p, p + n).arrayBuffer()); break; } p += n;
    }
    if (!moov) return null; const v = moov, get = (x, t) => boxes(v, x.a, x.b).find(y => y.t === t), root = boxes(v, 8, v.byteLength), mvhd = root.find(x => x.t === 'mvhd'); if (root.some(x => x.t === 'mvex')) return null;
    const mscale = v.getUint32(mvhd.a + (v.getUint8(mvhd.a) ? 20 : 12));
    for (const tr of root.filter(x => x.t === 'trak')) {
      const mdia = get(tr, 'mdia'), hd = get(mdia, 'hdlr'); if (v.getUint32(hd.a + 8) !== (want === 'vide' ? 0x76696465 : 0x736f756e)) continue;
      const md = get(mdia, 'mdhd'), v1 = v.getUint8(md.a), scale = v.getUint32(md.a + (v1 ? 20 : 12)), stbl = get(get(mdia, 'minf'), 'stbl'), tb = n => get(stbl, n);
      const tk = get(tr, 'tkhd'), mx = tk.a + (v.getUint8(tk.a) ? 52 : 40), rot = Math.round(Math.atan2(v.getInt32(mx + 4), v.getInt32(mx)) / (Math.PI / 2)) * 90;
      const en = boxes(v, tb('stsd').a + 8, tb('stsd').b)[0]; let extra = {}, desc, codec;
      if (want === 'soun') {
        if (en.t !== 'mp4a') continue; const ver = v.getUint16(en.a + 8); let kids = boxes(v, en.a + 28 + (ver === 1 ? 16 : ver === 2 ? 36 : 0), en.b); const wv = kids.find(x => x.t === 'wave'); if (wv) kids = boxes(v, wv.a, wv.b);
        const es = kids.find(x => x.t === 'esds'); if (!es) continue; let q = es.a + 4, asc = null;
        while (q < es.b) { const tag = v.getUint8(q++); let n = 0, c; do { c = v.getUint8(q++); n = n << 7 | c & 127; } while (c & 128); if (tag === 3) { const fl = v.getUint8(q + 2); q += 3 + (fl & 128 ? 2 : 0) + (fl & 32 ? 2 : 0); } else if (tag === 4) q += 13; else if (tag === 5) { asc = new Uint8Array(v.buffer.slice(v.byteOffset + q, v.byteOffset + q + n)); break; } else q += n; }
        if (!asc) continue; let ot = asc[0] >> 3, fi = (asc[0] & 7) << 1 | asc[1] >> 7; desc = asc; codec = 'mp4a.40.' + ot; const ch = ver === 2 ? v.getUint32(en.a + 40) : v.getUint16(en.a + 16); extra = { rate: [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000][fi] || scale, ch: asc[1] >> 3 & 15 || ch };
      } else {
      const ext = boxes(v, en.a + 78, en.b), cf = ext.find(x => x.t === 'avcC' || x.t === 'hvcC'); if (!cf) return null;
      desc = new Uint8Array(v.buffer.slice(v.byteOffset + cf.a, v.byteOffset + cf.b));
      if (cf.t === 'avcC') codec = 'avc1.' + hex2(desc[1]) + hex2(desc[2]) + hex2(desc[3]);
      else {
        let comp = 0; const raw = (desc[2] << 24 | desc[3] << 16 | desc[4] << 8 | desc[5]) >>> 0; for (let i = 0; i < 32; i++) if (raw >>> i & 1) comp = (comp | 1 << 31 - i) >>> 0;
        const con = [...desc.slice(6, 12)]; while (con.length && !con.at(-1)) con.pop();
        codec = `hvc1.${['', 'A', 'B', 'C'][desc[1] >> 6]}${desc[1] & 31}.${comp.toString(16)}.${desc[1] & 32 ? 'H' : 'L'}${desc[12]}${con.map(x => '.' + x.toString(16)).join('')}`;
      }
      }
      let off = 0; const ed = get(tr, 'edts'), el = ed && get(ed, 'elst');
      if (el) { const q = v.getUint8(el.a), c = v.getUint32(el.a + 4), sz = q ? 20 : 12; for (let i = 0, a = el.a + 8; i < c; i++, a += sz) { const d = q ? Number(v.getBigUint64(a)) : v.getUint32(a), m = q ? Number(v.getBigInt64(a + 8)) : v.getInt32(a + 4); if (m < 0) off += d / mscale; else { off -= m / scale; break; } } }
      const rd = (b, per, f) => { const n = v.getUint32(b.a + 4); for (let i = 0; i < n; i++) f(b.a + 8 + i * per, i); };
      const sz = tb('stsz'), one = v.getUint32(sz.a + 4), N = v.getUint32(sz.a + 8), size = new Float64Array(N), pos = new Float64Array(N), pts = new Float64Array(N), key = new Uint8Array(N); for (let i = 0; i < N; i++) size[i] = one || v.getUint32(sz.a + 12 + i * 4);
      let i = 0, t = 0, last = 0; rd(tb('stts'), 8, a => { const c = v.getUint32(a), d = v.getUint32(a + 4); last = d; for (let j = 0; j < c && i < N; j++) { pts[i++] = t; t += d; } });
      if (tb('ctts')) { i = 0; rd(tb('ctts'), 8, a => { const c = v.getUint32(a), d = v.getInt32(a + 4); for (let j = 0; j < c && i < N; j++) pts[i++] += d; }); }
      if (tb('stss')) rd(tb('stss'), 4, a => key[v.getUint32(a) - 1] = 1); else key.fill(1);
      const co = [], sc = []; tb('co64') ? rd(tb('co64'), 8, a => co.push(Number(v.getBigUint64(a)))) : rd(tb('stco'), 4, a => co.push(v.getUint32(a))); rd(tb('stsc'), 12, a => sc.push([v.getUint32(a) - 1, v.getUint32(a + 4)]));
      i = 0; for (let c = 0, s = 0; c < co.length && i < N; c++) { while (s + 1 < sc.length && sc[s + 1][0] <= c) s++; let a = co[c]; for (let j = 0; j < sc[s][1] && i < N; j++) { pos[i] = a; a += size[i++]; } }
      let end = 0; for (i = 0; i < N; i++) { pts[i] = pts[i] / scale + off; end = Math.max(end, pts[i] + last / scale); }
      return { file, codec, desc, rot: (rot + 360) % 360, N, size, pos, pts, key, end, w: v.getUint16(en.a + 24), h: v.getUint16(en.a + 26), ...extra };
    }
    return null;
  }
  const cfg = m => ({ codec: m.codec, description: m.desc, codedWidth: m.w, codedHeight: m.h });
  const can = async m => { try { return !!m && !!window.VideoDecoder && (await VideoDecoder.isConfigSupported(cfg(m))).supported; } catch { return false; } };
  function reader(m, from) {            // at(t): اللقطة الظاهرة عند الثانية t، مع التقدم للأمام فقط
    const q = []; let i = 0, wake = () => {}, err = null, done = false, flushed = false, buf = null, b0 = 0, got = 0;
    for (let j = 0; j < m.N; j++) if (m.key[j] && m.pts[j] <= from + 1e-3) i = j;
    const dec = new VideoDecoder({ output: f => { got++; q.push(f); wake(); }, error: e => { err = e; wake(); } }); dec.configure(cfg(m));
    const data = async j => { const a = m.pos[j], n = m.size[j]; if (!buf || a < b0 || a + n > b0 + buf.byteLength) { b0 = a; buf = await m.file.slice(a, a + Math.max(n, 4e6)).arrayBuffer(); } return new Uint8Array(buf, a - b0, n); };
    return {
      async at(t) {
        const us = t * 1e6 + 500, t0 = performance.now(), had = got;
        for (;;) {
          if (got === had && performance.now() - t0 > 4000) throw new Error('stalled');   // إذا توقف مفكك الجهاز ننتقل للطريقة البديلة بدل التعليق
          if (err) throw err; while (q.length > 1 && q[1].timestamp <= us) q.shift().close();
          if (q.length > 1 || done) return q[0];
          if (i < m.N) { if (dec.decodeQueueSize < 6) { const d = await data(i); if (err) throw err; dec.decode(new EncodedVideoChunk({ type: m.key[i] ? 'key' : 'delta', timestamp: Math.round(m.pts[i] * 1e6), data: d })); i++; if (dec.decodeQueueSize < 4) await new Promise(r => { const h = setTimeout(r, 0); wake = () => { clearTimeout(h); r(); }; }); continue; } }
          else if (!flushed) { flushed = true; dec.flush().then(() => { done = true; wake(); }, e => { err = e; wake(); }); }
          if (!done && q.length < 2) await new Promise(r => { const h = setTimeout(r, 30); wake = () => { clearTimeout(h); r(); }; });
        }
      },
      close() { q.forEach(f => f.close()); q.length = 0; try { dec.close(); } catch {} },
    };
  }

  // يفك صوت المقطع من a إلى b بأوقات الملف نفسه، فلا يدخل الصمت الذي تضيفه الأجهزة قبل الصوت
  async function pcm(m, a, b) {
    const c = { codec: m.codec, description: m.desc, sampleRate: m.rate, numberOfChannels: m.ch }; if (!window.AudioDecoder || !(await AudioDecoder.isConfigSupported(c)).supported) return null;
    let out = null, sr = 0, at = null, err = null; const t0 = a - .1, put = d => {
      if (!out) { sr = d.sampleRate; out = Array.from({ length: Math.min(2, d.numberOfChannels) }, () => new Float32Array(Math.ceil((b - a) * sr))); }
      const n = d.numberOfFrames, due = (d.timestamp / 1e6 - a) * sr; if (at === null || Math.abs(due - at) > sr * .04) at = Math.round(due); const x = new Float32Array(n);
      out.forEach((o, i) => { d.copyTo(x, { planeIndex: i, format: 'f32-planar' }); const s = Math.max(0, -at), e = Math.min(n, o.length - at); if (e > s) o.set(x.subarray(s, e), at + s); }); at += n; d.close();
    };
    const dec = new AudioDecoder({ output: d => { try { put(d); } catch (e) { err = e; } }, error: e => err = e }); dec.configure(c); let buf = null, b0 = 0;
    for (let i = 0; i < m.N && !err; i++) {
      if (m.pts[i] < t0 || m.pts[i] > b + .1) continue; const p = m.pos[i], n = m.size[i]; if (!buf || p < b0 || p + n > b0 + buf.byteLength) { b0 = p; buf = await m.file.slice(p, p + Math.max(n, 1e6)).arrayBuffer(); }
      dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round(m.pts[i] * 1e6), data: new Uint8Array(buf, p - b0, n) })); while (dec.decodeQueueSize > 50 && !err) await new Promise(r => setTimeout(r, 2));
    }
    if (!err) await dec.flush(); try { dec.close(); } catch {} if (err) throw err; return out && { data: out, sr };
  }
  // يقيس كم عينة يؤخر مرمّز هذا الجهاز الصوت: نبضة معروفة المكان، نرمّزها ثم نفكها ونرى أين صارت
  async function delay(cfg) {
    const at = 12000, N = 24000, chunks = []; let desc = null, err = null;
    const e = new AudioEncoder({ error: x => err = x, output: (k, m) => { if (m?.decoderConfig) desc = m.decoderConfig; const d = new Uint8Array(k.byteLength); k.copyTo(d); chunks.push([d, k.timestamp]); } }); e.configure(cfg);
    const d = new Float32Array(N * 2); d[at] = d[N + at] = .9; const x = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: N, numberOfChannels: 2, timestamp: 0, data: d }); e.encode(x); x.close(); await e.flush(); e.close(); if (err || !desc) throw err || new Error('delay');
    let n = 0, top = 0, where = 0; const dec = new AudioDecoder({ error: z => err = z, output: a => { const y = new Float32Array(a.numberOfFrames); a.copyTo(y, { planeIndex: 0, format: 'f32-planar' }); y.forEach((v, i) => { if (Math.abs(v) > top) { top = Math.abs(v); where = n + i; } }); n += y.length; a.close(); } });
    dec.configure(desc); chunks.forEach(([data], i) => dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round(i * 1024 / RATE * 1e6), data }))); await dec.flush(); dec.close(); if (err || top < .05) throw err || new Error('delay'); return where - at;
  }

  // ---------- الكتابة
  const cat = a => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  const u = (n, ...x) => { const o = new Uint8Array(n * x.length), v = new DataView(o.buffer); x.forEach((y, i) => n === 4 ? v.setUint32(i * 4, y >>> 0) : n === 2 ? v.setUint16(i * 2, y) : v.setUint8(i, y)); return o; };
  const str = s => Uint8Array.from(s, x => x.charCodeAt(0)), box = (t, ...x) => { const b = cat(x); return cat([u(4, b.length + 8), str(t), b]); }, full = (t, ver, fl, ...x) => box(t, u(4, ver << 24 | fl), ...x);
  const MAT = u(4, 65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);
  function mp4({ W, H, fps, video, vdesc, color, audio, adesc, kind, prime = 0, rate }) {
    const aac = kind === 'aac', raw = kind === 'pcm', TS = 90000, step = TS / fps, dur = x => Math.round(x * 1000), vN = video.length, aN = audio.length, spf = aac ? 1024 : 960;
    const order = video.map(x => x.ts), cts = order.map((t, i) => Math.round(t * TS / 1e6 - i * step)), low = Math.min(0, ...cts.slice(0, 20)), hasC = cts.some(x => x);
    // ثانية صورة ثم ثانية صوت
    const vc = [], ac = []; for (let i = 0; i < vN; i += fps) vc.push([i, Math.min(vN, i + fps)]); const per = Math.round(rate / spf); for (let i = 0; i < aN; i += per) ac.push([i, Math.min(aN, i + per)]);
    const seq = []; for (let i = 0; i < Math.max(vc.length, ac.length); i++) { if (vc[i]) seq.push([0, ...vc[i]]); if (ac[i]) seq.push([1, ...ac[i]]); }
    const runs = (a, f) => { const r = []; for (const x of a) r.length && r.at(-1)[1] === x ? r.at(-1)[0]++ : r.push([1, x]); return f(r); };
    const frames = raw ? audio.reduce((n, x) => n + x.data.length / 4, 0) : aN * spf;
    const build = base => {
      const off = [[], []]; let p = base; for (const [k, a, b] of seq) { off[k].push(p); for (let i = a; i < b; i++) p += (k ? audio : video)[i].data.length; }
      const tbl = (k, list, ch, stsd, stts, extra) => box('stbl', stsd, stts, ...extra, full('stsc', 0, 0, runs(ch.map(x => k && raw ? list.slice(x[0], x[1]).reduce((n, y) => n + y.data.length / 4, 0) : x[1] - x[0]), r => { let n = 1; return cat([u(4, r.length), ...r.map(([c, v]) => { const o = u(4, n, v, 1); n += c; return o; })]); })), k && raw ? full('stsz', 0, 0, u(4, 4, frames)) : full('stsz', 0, 0, u(4, 0, list.length, ...list.map(x => x.data.length))), full('stco', 0, 0, u(4, off[k].length, ...off[k])));
      const head = (id, tkdur, snd, w, h, ts, mdur, hd, name, mh, st, edit) => box('trak', full('tkhd', 0, 3, u(4, 0, 0, id, 0, tkdur, 0, 0), u(2, 0, snd, snd ? 256 : 0, 0), MAT, u(4, w << 16, h << 16)), box('edts', full('elst', 0, 0, u(4, 1, tkdur, edit, 65536))),
        box('mdia', full('mdhd', 0, 0, u(4, 0, 0, ts, mdur), u(2, 0x55c4, 0)), full('hdlr', 0, 0, u(4, 0), str(hd), u(4, 0, 0, 0), str(name + '\0')), box('minf', mh, box('dinf', full('dref', 0, 0, u(4, 1), full('url ', 0, 1))), st)));
      const colr = color ? [box('colr', str('nclx'), u(2, 1, 1, 1), u(1, 0))] : [];
      const vsd = full('stsd', 0, 0, u(4, 1), box('avc1', u(4, 0), u(2, 0, 1), u(4, 0, 0, 0, 0), u(2, W, H), u(4, 0x480000, 0x480000, 0), u(2, 1), new Uint8Array(32), u(2, 24, 65535), box('avcC', vdesc), ...colr));
      const keys = video.flatMap((x, i) => x.key ? [i + 1] : []), vt = tbl(0, video, vc, vsd, full('stts', 0, 0, u(4, 1, vN, step)), [full('stss', 0, 0, u(4, keys.length, ...keys)), ...(hasC ? [full('ctts', 1, 0, runs(cts, r => cat([u(4, r.length), ...r.map(x => u(4, ...x))])))] : [])]);
      const sec = vN / fps, tr = [head(1, dur(sec), 0, W, H, TS, vN * step, 'vide', 'Video', full('vmhd', 0, 1, u(2, 0, 0, 0, 0)), vt, 0)];
      if (aN) {
        const ds = (t, ...x) => { const b = cat(x); return cat([u(1, t, 128, 128, 128, b.length), b]); };
        const cf = raw ? new Uint8Array(0) : aac ? full('esds', 0, 0, ds(3, u(2, 2), u(1, 0), ds(4, u(1, 0x40, 0x15, 0, 0, 0), u(4, 192000, 192000), ds(5, adesc)), ds(6, u(1, 2)))) : box('dOps', u(1, 0, 2), u(2, 312), u(4, rate), u(2, 0), u(1, 0));
        const asd = full('stsd', 0, 0, u(4, 1), box(raw ? 'sowt' : aac ? 'mp4a' : 'Opus', u(4, 0), u(2, 0, 1), u(4, 0, 0), u(2, 2, 16, 0, 0), u(4, rate * 65536), cf));
        tr.push(head(2, dur(Math.min(sec, (frames - prime) / rate)), 1, 0, 0, rate, frames, 'soun', 'Sound', full('smhd', 0, 0, u(4, 0)), tbl(1, audio, ac, asd, full('stts', 0, 0, raw ? u(4, 1, frames, 1) : u(4, 1, aN, spf)), []), prime));
      }
      return box('moov', full('mvhd', 0, 0, u(4, 0, 0, 1000, dur(sec), 65536), u(2, 256, 0), u(4, 0, 0), MAT, u(4, 0, 0, 0, 0, 0, 0, 3)), ...tr);
    };
    const ftyp = raw ? box('ftyp', str('qt  '), u(4, 512), str('qt  ')) : box('ftyp', str('isom'), u(4, 512), str('isomiso2avc1mp41')), n = build(0).length, base = ftyp.length + n + 8; let len = 8; for (const x of video) len += x.data.length; for (const x of audio) len += x.data.length;
    const parts = [ftyp, build(base), u(4, len), str('mdat')]; for (const [k, a, b] of seq) for (let i = a; i < b; i++) parts.push((k ? audio : video)[i].data);
    return new Blob(parts, { type: raw ? 'video/quicktime' : 'video/mp4' });
  }
  const RATE = 48000, FPS = 30;
  async function support(W, H) {        // أفضل إعداد متاح، أو null إذا لزمت الطريقة القديمة
    if (!window.VideoEncoder || !window.VideoFrame) return null; let vc = null, ac = null;
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028', 'avc1.640032']) { const c = { codec, width: W, height: H, bitrate: 9e6, framerate: FPS, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { vc = c; break; } } catch {} }
    if (window.AudioEncoder && window.AudioDecoder) for (const x of [{ codec: 'mp4a.40.2', bitrate: 192000 }, { codec: 'mp4a.40.2', bitrate: 160000 }, { codec: 'mp4a.40.2', bitrate: 128000 }, { codec: 'mp4a.40.2' }, { codec: 'opus', bitrate: 192000 }]) { const c = { ...x, sampleRate: RATE, numberOfChannels: 2 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) { ac = c; break; } } catch {} }
    let kind = ac ? ac.codec === 'opus' ? 'opus' : 'aac' : 'pcm', prime = 0;
    if (ac) try { prime = await delay(ac); if (prime < 0 || prime > 6000) throw 0; } catch { ac = null; kind = 'pcm'; prime = 0; }   // إن لم نستطع القياس نكتب الصوت خامًا، فهو بلا تأخير أصلًا
    return vc ? { vc, ac, kind, prime } : null;
  }
  async function encode({ cv, sup, N, paint, sound, tick, stopped }) {
    const video = [], audio = []; let vdesc, color = false, adesc = u(1, 0x11, 0x90), err = null; const bad = e => err = e;
    const copy = k => { const d = new Uint8Array(k.byteLength); k.copyTo(d); return d; }, bytes = d => ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice();
    const L = sound.getChannelData(0), R = sound.getChannelData(1), len = Math.round(N / FPS * RATE), B = 4800;
    if (sup.kind === 'pcm') for (let a = 0; a < len; a += 1024) { const n = Math.min(1024, len - a), d = new DataView(new ArrayBuffer(n * 4)); for (let i = 0; i < n; i++) { d.setInt16(i * 4, Math.max(-1, Math.min(1, L[a + i])) * 32767, true); d.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, R[a + i])) * 32767, true); } audio.push({ data: new Uint8Array(d.buffer) }); }
    else {
    const ae = new AudioEncoder({ error: bad, output: (k, m) => { if (m?.decoderConfig?.description) adesc = bytes(m.decoderConfig.description); audio.push({ data: copy(k) }); } }); ae.configure(sup.ac);
    for (let a = 0; a < len && !err; a += B) { const n = Math.min(B, len - a), d = new Float32Array(n * 2); d.set(L.subarray(a, a + n)); d.set(R.subarray(a, a + n), n); const x = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(a / RATE * 1e6), data: d }); ae.encode(x); x.close(); if (ae.encodeQueueSize > 40) await new Promise(r => setTimeout(r, 4)); }
    await ae.flush(); ae.close();
    }
    const ve = new VideoEncoder({ error: bad, output: (k, m) => { const c = m?.decoderConfig; if (c?.description) { vdesc = bytes(c.description); color = c.colorSpace?.matrix === 'bt709'; } video.push({ data: copy(k), key: k.type === 'key', ts: k.timestamp }); } }); ve.configure(sup.vc);
    for (let i = 0; i < N; i++) {
      if (err) throw err; if (stopped()) { try { ve.close(); } catch {} return null; }
      await paint(i / FPS); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); ve.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      while (ve.encodeQueueSize > 3 && !err) await new Promise(r => setTimeout(r, 2)); if (i % 5 === 0) { tick(i / N); await new Promise(r => setTimeout(r, 0)); }
    }
    await ve.flush(); ve.close(); if (err) throw err; if (!vdesc || video.length !== N) throw new Error('encoder');
    return mp4({ W: cv.width, H: cv.height, fps: FPS, video, vdesc, color, audio, adesc, kind: sup.kind, prime: sup.prime, rate: RATE });
  }
  return { open, can, reader, pcm, mp4, support, encode, RATE, FPS };
})();
