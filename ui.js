// حركة التنقل داخل الموقع: دائرة الشعار تتدحرج إلى الخطوة المختارة، والأقسام تدخل من جهتها
{
  const nav = document.querySelector('nav'), tabs = [...nav.querySelectorAll('button')], ind = document.getElementById('ind'), roll = document.getElementById('roll'), ball = roll.firstElementChild; let now = 0;
  const place = quick => {
    const b = tabs[now], x = b.offsetLeft, c = x + b.offsetWidth / 2 + 1; for (const e of [ind, roll, ball]) e.style.transitionDuration = quick ? '0s' : '';
    ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${x}px)`; roll.style.transform = `translateX(${c - 12}px)`; ball.style.transform = `rotate(${(c - tabs[0].offsetLeft) / 12}rad)`;
  };
  nav.addEventListener('click', e => {
    const i = tabs.indexOf(e.target); if (i < 0 || i === now) return; const p = document.getElementById('p-' + tabs[i].dataset.p), side = i > now ? 'from-l' : 'from-r'; now = i; place();
    p.classList.remove('from-l', 'from-r'); void p.offsetWidth; p.classList.add(side); setTimeout(() => p.classList.remove(side), 750);
  });
  new ResizeObserver(() => place(true)).observe(nav); place(true); document.fonts.ready.then(() => place(true));
  // أثناء التصدير تتدحرج الدائرة مع التقدم
  const bar = document.getElementById('bar'), run = document.querySelector('#track .ball'), move = () => { const d = (bar.parentElement.offsetWidth - 28) * bar.value; run.style.transform = `translateX(${-d}px) rotate(${-d / 14}rad)`; };
  new MutationObserver(move).observe(bar, { attributes: true, attributeFilter: ['value'] });

  if (!matchMedia('(prefers-reduced-motion:reduce)').matches && 'IntersectionObserver' in window) {
    const stage = document.getElementById('stage'), walk = document.getElementById('walk'), sky = document.querySelector('#sky svg'), wide = matchMedia('(min-width:900px)'); let io, due = false;
    const look = list => list.forEach(x => { const q = x.boundingClientRect; if (!q.height) return x.target.classList.remove('low', 'high'); x.target.classList.toggle('low', !x.isIntersecting && q.top > x.rootBounds?.top + 40); x.target.classList.toggle('high', !x.isIntersecting && q.top <= x.rootBounds?.top + 40); });
    const watch = () => { io.disconnect(); document.querySelectorAll('section>.p>*:not(#clips):not(#texts):not(#movebox):not([hidden]),#clips>*,#texts>*,#movebox>.f,#moves>*').forEach(e => { e.classList.add('rv'); io.observe(e); }); };
    const build = () => { io?.disconnect(); io = new IntersectionObserver(look, { rootMargin: `${wide.matches ? 0 : -stage.offsetHeight}px 0px -12px 0px` }); watch(); };
    const scroll = () => { due = false; const max = document.documentElement.scrollHeight - innerHeight, y = scrollY, k = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0, d = (stage.offsetWidth - 24) * k; walk.classList.toggle('on', k > .03); walk.style.transform = `translateX(${-d}px) rotate(${-d / 12}rad)`; sky.style.transform = `translate(${-y * .12}px,${-y * .22}px)`; };
    addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(scroll); } }, { passive: true });
    new ResizeObserver(build).observe(stage); for (const id of ['clips', 'texts', 'moves']) new MutationObserver(watch).observe(document.getElementById(id), { childList: true }); build(); scroll();
  }
}
