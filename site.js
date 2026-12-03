// Every page: glass nav state, staggered scroll reveal, in-view clip playback and the tile spotlight.
// With prefers-reduced-motion nothing moves; without JS everything is already visible.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The header firms up once the page has scrolled (only colour and shadow change, never its size).
  const head = document.querySelector('.site-head');
  if (head) {
    let queued = false;
    const set = () => {
      queued = false;
      head.classList.toggle('scrolled', scrollY > 8);
      // Thin gradient line under the nav: how far down the page you are.
      const max = document.documentElement.scrollHeight - innerHeight;
      head.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    };
    addEventListener('scroll', () => queued || ((queued = true), requestAnimationFrame(set)), { passive: true });
    set();
  }

  const els = document.querySelectorAll('.reveal');
  const clips = document.querySelectorAll('video.clip');
  if (still || !('IntersectionObserver' in window)) {
    for (const e of els) e.classList.add('in');
    return;
  }
  // Siblings that reveal together enter one after another (capped so nothing waits long).
  for (const e of els) {
    const sibs = [...e.parentElement.children].filter((x) => x.classList.contains('reveal'));
    const i = sibs.indexOf(e);
    if (i > 0) e.style.setProperty('--d', `${Math.min(i, 5) * 0.08}s`);
  }
  const io = new IntersectionObserver(
    (list) => {
      for (const x of list)
        if (x.isIntersecting) {
          x.target.classList.add('in');
          io.unobserve(x.target);
        }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  for (const e of els) io.observe(e);
  // Clips load and play only while on screen (muted, looped, inline).
  const play = new IntersectionObserver((list) => {
    for (const x of list) {
      const v = x.target;
      if (x.isIntersecting) {
        v.preload = 'auto';
        v.play().catch(() => {});
      } else v.pause();
    }
  }, { threshold: 0.25 });
  for (const v of clips) play.observe(v);

  // Rating numbers tick up once when seen (the HTML keeps the real value; same width throughout).
  const nums = [...document.querySelectorAll('.proof b')].filter((b) => /^\d+\.\d$/.test(b.textContent));
  const tick = new IntersectionObserver((list) => {
    for (const x of list) {
      if (!x.isIntersecting) continue;
      tick.unobserve(x.target);
      const b = x.target;
      const end = Number(b.textContent);
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1100);
        b.textContent = (end * (1 - (1 - k) ** 3)).toFixed(1);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 1 });
  for (const b of nums) tick.observe(b);

  // Marquee strips stop when off screen.
  const strip = new IntersectionObserver((list) => {
    for (const x of list) x.target.classList.toggle('off', !x.isIntersecting);
  });
  for (const m of document.querySelectorAll('.marquee')) strip.observe(m);

  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  // Pointer effects (mouse and trackpad only).
  const rel = (el, e) => {
    const r = el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, r.width, r.height];
  };
  // Spotlight: tiles light up under the cursor.
  for (const t of document.querySelectorAll('.tile'))
    t.addEventListener('pointermove', (e) => {
      const [x, y] = rel(t, e);
      t.style.setProperty('--mx', `${x}px`);
      t.style.setProperty('--my', `${y}px`);
    });
  // Pricing cards lean toward the cursor, at most 4 degrees.
  for (const p of document.querySelectorAll('.plan')) {
    p.addEventListener('pointermove', (e) => {
      const [x, y, w, h] = rel(p, e);
      const dx = x / w - 0.5;
      const dy = y / h - 0.5;
      p.style.setProperty('--tx', (-dy).toFixed(3));
      p.style.setProperty('--ty', dx.toFixed(3));
      p.style.setProperty('--tilt', `${(Math.min(1, Math.hypot(dx, dy) * 2) * 4).toFixed(2)}deg`);
    });
    p.addEventListener('pointerleave', () => p.style.setProperty('--tilt', '0deg'));
  }
  // Install band: the soft orbs drift toward the cursor.
  for (const c of document.querySelectorAll('.band.cta'))
    c.addEventListener('pointermove', (e) => {
      const [x, y, w, h] = rel(c, e);
      c.style.setProperty('--ox', `${((x / w - 0.5) * 120).toFixed(0)}px`);
      c.style.setProperty('--oy', `${((y / h - 0.5) * 80).toFixed(0)}px`);
    });
})();
