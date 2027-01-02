// شاشة الدخول: تركيب لوجو لقطة، ثم اختيار المنصة، ثم انتقال بهوية المنصة المختارة
{
  const $ = id => document.getElementById(id), gate = $('gate'), veil = $('veil'), root = document.documentElement, quiet = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const g = $('lg').getContext('2d'), film = new Image(), wait = ms => new Promise(r => setTimeout(r, ms)); let picked = false, t0 = 0, busy = false;
  const frame = n => { g.clearRect(0, 0, 400, 400); g.drawImage(film, n % 8 * 400, (n >> 3) * 400, 400, 400, 0, 0, 400, 400); };
  const choose = () => { if (picked) return; picked = true; gate.classList.add('named', 'pick'); if (film.complete && film.naturalWidth) frame(47); };
  const step = now => { t0 ||= now; const n = Math.floor((now - t0) / 1000 * 24); if (picked) return frame(47); frame(Math.min(47, n)); if (n > 33) gate.classList.add('named'); n > 62 ? choose() : requestAnimationFrame(step); };
  film.onload = () => (film.decode?.() || Promise.resolve()).catch(() => {}).then(() => quiet || picked ? (choose(), frame(47)) : requestAnimationFrame(step)); film.onerror = choose; film.src = 'icons/intro.webp'; setTimeout(choose, 7000);
  const shut = on => { for (const e of document.querySelectorAll('main,header')) e.inert = on; root.style.overflow = on ? 'hidden' : ''; };
  addEventListener('DOMContentLoaded', () => { if (!gate.hidden) shut(true); $('back').onclick = () => { Studio.pause(); gate.hidden = false; choose(); shut(true); }; });
  gate.addEventListener('click', async e => {
    const b = e.target.closest('#cards button'); if (!picked) return choose(); if (!b || busy) return; busy = true;
    if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r));
    const q = b.getBoundingClientRect(); veil.className = b.className; veil.querySelector('img').src = b.querySelector('img').src; veil.hidden = false;
    if (!quiet) { await veil.animate({ clipPath: [`inset(${q.top}px ${innerWidth - q.right}px ${innerHeight - q.bottom}px ${q.left}px round 22px)`, 'inset(0 0 0 0 round 0)'] }, { duration: 480, easing: 'cubic-bezier(.6,0,.2,1)' }).finished.catch(() => {}); }
    Studio.pick(b.dataset.id); gate.hidden = true; shut(false); scrollTo(0, 0); if (!quiet) await wait(260);
    veil.classList.add('out'); root.classList.add('enter'); await wait(quiet ? 0 : 950); veil.hidden = true; busy = false; await wait(300); root.classList.remove('enter');
  });
}
