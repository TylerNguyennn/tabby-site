// Home pages (en, vi, zh-tw). Video: a local poster until play is pressed, so YouTube loads nothing
// before that. Hero screenshots: W3C APG tabs (labels above, arrow keys, Home/End) and swipe
// (scroll-snap). No auto-play.
document.querySelector('#video-player button')?.addEventListener('click', (e) => {
  const b = e.currentTarget;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.id}?rel=0&autoplay=1`;
  f.title = b.dataset.title;
  f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.allowFullscreen = true;
  b.replaceWith(f);
  f.focus();
});

(() => {
  const track = document.getElementById('hero-track');
  if (!track) return;
  const slides = [...track.children];
  const tabs = [...document.querySelectorAll('.showcase [role="tab"]')];
  const caption = document.getElementById('hero-caption');
  let current = 0;
  let target = null; // while a click scrolls past middle slides, don't flash their tabs
  const show = (n) => {
    current = n;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === n));
      t.tabIndex = j === n ? 0 : -1;
    });
    caption.textContent = slides[n].dataset.caption;
  };
  const go = (i, focus) => {
    const n = (i + slides.length) % slides.length;
    target = n;
    setTimeout(() => (target = null), 1000);
    show(n);
    if (focus) tabs[n].focus();
    track.scrollTo({ left: slides[n].offsetLeft - slides[0].offsetLeft });
  };
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const n = slides.indexOf(e.target);
        if (!e.isIntersecting || (target !== null && n !== target)) continue;
        target = null;
        if (n !== current) show(n);
      }
    },
    { root: track, threshold: 0.6 },
  );
  for (const s of slides) seen.observe(s);
  // A resize changes the slide width; keep the current slide in place.
  addEventListener('resize', () =>
    track.scrollTo({ left: slides[current].offsetLeft - slides[0].offsetLeft, behavior: 'instant' }),
  );
  tabs.forEach((t, j) => t.addEventListener('click', () => go(j)));
  document.querySelector('.showcase').addEventListener('keydown', (e) => {
    if (e.target.getAttribute('role') !== 'tab') return;
    const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    go(keys[e.key], true);
  });
})();

// Effects (skipped with prefers-reduced-motion): the hero shot straightens as you scroll, and two
// bento tiles get small looping demos that run only while the tile is on screen.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const stage = document.querySelector('.stage');
  if (stage && innerWidth > 600) {
    let queued = false;
    const tilt = () => {
      queued = false;
      const vh = innerHeight;
      const top = stage.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, 1 - (top - 0.12 * vh) / (0.6 * vh)));
      stage.style.setProperty('--tilt', `${(10 * (1 - p)).toFixed(2)}deg`);
      stage.style.setProperty('--ts', (0.97 + 0.03 * p).toFixed(4));
    };
    addEventListener('scroll', () => queued || ((queued = true), requestAnimationFrame(tilt)), { passive: true });
    addEventListener('resize', tilt);
    tilt();
  }
  const add = (sel, html) => {
    const shot = document.querySelector(sel);
    if (!shot) return null;
    const d = document.createElement('div');
    d.innerHTML = html;
    const demo = d.firstElementChild;
    demo.setAttribute('aria-hidden', 'true');
    shot.append(demo);
    return shot.closest('.tile');
  };
  // Tidy up: 39 open tabs become 35 (one copy and three saved tabs closed, as in the screenshot).
  const tidy = add('.t-mint .shot', '<div class="demo demo-count"><i>✓</i><b></b><s>/ 39</s></div>');
  // Save all: tab chips fly down into the collection.
  const colours = ['#F24E1E', '#4285F4', '#0F9D58', '#A259FF', '#F4B400'];
  const chips = colours
    .map((c, i) => `<span style="--c:${c};--i:${i};--y:${i * 38}px;--w:${48 + ((i * 23) % 40)}px"></span>`)
    .join('');
  const save = add('.t-violet .shot', `<div class="demo demo-fly">${chips}</div>`);
  const live = new IntersectionObserver(
    (list) => {
      for (const x of list) x.target.classList.toggle('live', x.isIntersecting);
    },
    { threshold: 0.35 },
  );
  for (const t of [tidy, save]) if (t) live.observe(t);

  // "What Tabby does" on wide screens: a pinned story. The feature texts scroll on the left; their
  // real screenshots cross-fade in a sticky stage on the right. Same elements, just rearranged.
  const bento = document.querySelector('#features .bento');
  if (bento && innerWidth >= 1024) {
    const tiles = [...bento.querySelectorAll('.tile:not(.plain)')];
    const story = document.createElement('div');
    story.className = 'story';
    const list = document.createElement('div');
    list.className = 'story-list';
    const stageEl = document.createElement('div');
    stageEl.className = 'story-stage';
    stageEl.innerHTML = `<div class="story-dots" aria-hidden="true">${tiles.map(() => '<i></i>').join('')}</div>`;
    const dots = [...stageEl.querySelectorAll('i')];
    const shots = tiles.map((t, k) => {
      const s = t.querySelector('.shot');
      s.classList.add([...t.classList].find((c) => c.startsWith('t-')));
      stageEl.append(s);
      const n = document.createElement('span');
      n.className = 'num';
      n.setAttribute('aria-hidden', 'true');
      n.textContent = `0${k + 1}`;
      t.prepend(n);
      list.append(t);
      return s;
    });
    story.append(list, stageEl);
    bento.before(story);
    const set = (k) => {
      tiles.forEach((t, j) => t.classList.toggle('on', j === k));
      for (const [j, s] of shots.entries()) {
        s.classList.toggle('on', j === k);
        s.classList.toggle('live', j === k);
      }
      dots.forEach((d, j) => d.classList.toggle('on', j === k));
      stageEl.style.setProperty('--st', getComputedStyle(tiles[k]).getPropertyValue('--tt'));
    };
    const mid = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) set(tiles.indexOf(e.target));
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    for (const t of tiles) mid.observe(t);
    set(0);
  }

  // Vertical tabs: loose tabs spring into named groups, "Undo" appears, the groups unfold; repeat.
  const vt = document.querySelector('.vt-win');
  if (vt) {
    let timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const reset = () => {
      timers.forEach(clearTimeout);
      timers = [];
      vt.classList.add('messy');
      vt.classList.remove('undo', 'press');
    };
    const loop = () => {
      at(900, () => vt.classList.remove('messy'));
      at(4600, () => vt.classList.add('undo'));
      at(5600, () => vt.classList.add('press'));
      at(5850, () => vt.classList.add('messy'));
      at(6300, () => vt.classList.remove('undo', 'press'));
      at(7600, loop);
    };
    reset();
    new IntersectionObserver(
      ([e]) => {
        reset();
        if (e.isIntersecting) loop();
      },
      { threshold: 0.35 },
    ).observe(vt);
  }

  // Hero: the aurora leans toward the cursor; a few tab chips and group pills float around the
  // product shot with a little parallax (wide screens with a mouse only).
  const hero = document.querySelector('.hero');
  const show = document.querySelector('.showcase');
  if (!hero || !show || innerWidth <= 1100 || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const F = [
    ['g', 'Tokyo', '#8AB4F8', '-3%', '40%', 1.2, -3],
    ['t', 'H', '#3B82F6', '-5%', '60%', 0.8, 2, 70],
    ['g', 'Mail', '#F28B82', '-1%', '82%', 1.4, 2],
    ['t', 'M', '#EA4335', '93%', '36%', 1, 3, 54],
    ['g', 'Chat', '#81C995', '95%', '56%', 1.3, -2],
    ['t', 'D', '#F59E0B', '92%', '78%', 0.9, -3, 62],
  ];
  const fl = document.createElement('div');
  fl.className = 'floaters';
  fl.setAttribute('aria-hidden', 'true');
  fl.innerHTML = F.map(([k, txt, c, x, y, depth, r, w], j) => {
    const inner = k === 'g' ? txt : `<i>${txt}</i><b style="display:block;width:${w}px;height:6px;border-radius:3px;background:color-mix(in srgb,currentColor 18%,transparent)"></b>`;
    return `<span style="--x:${x};--y:${y}" data-k="${depth}"><span class="${k === 'g' ? 'grp' : ''}" style="--c:${c};--d:${-j * 1.1}s;--r:${r}deg">${inner}</span></span>`;
  }).join('');
  show.append(fl);
  const items = [...fl.children];
  let mx = 0;
  let my = 0;
  let on = true;
  let queued = false;
  const move = () => {
    queued = false;
    if (!on) return;
    const sy = scrollY;
    for (const el of items) {
      const k = Number(el.dataset.k);
      el.style.setProperty('--px', `${(mx * 36 * k).toFixed(1)}px`);
      el.style.setProperty('--py', `${(my * 24 * k - sy * 0.12 * k).toFixed(1)}px`);
    }
    hero.style.setProperty('--ax', `${(mx * 6).toFixed(2)}%`);
    hero.style.setProperty('--ay', `${(my * 6).toFixed(2)}%`);
  };
  const ask = () => queued || ((queued = true), requestAnimationFrame(move));
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(hero);
  hero.addEventListener('pointermove', (e) => {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
    ask();
  });
  addEventListener('scroll', ask, { passive: true });
})();
