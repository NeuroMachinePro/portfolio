/* Общие эффекты: шапка, появление, счётчики, наклон карточек, ленты, нить, бейдж, отзывы, фильтр. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* блокировка прокрутки страницы: меню и окно заявки могут быть открыты одновременно */
  const locks = new Set();
  const lock = (key, on) => {
    if (on) locks.add(key); else locks.delete(key);
    document.documentElement.style.overflow = locks.size ? 'hidden' : '';
  };
  window.STR = { $, $$, reduce, fine, clamp, lock };

  /* ---------- Заголовки по словам ---------- */
  /* заголовок целиком — в aria-label, слова-обёртки скрыты: VoiceOver не читает его по слову */
  const counters = new WeakMap();
  $$('.split').forEach(el => {
    const host = el.closest('h1, h2') || el;
    if (!counters.has(host)) host.setAttribute('aria-label', host.textContent.replace(/\s+/g, ' ').trim());
    let i = counters.get(host) || 0;
    const words = el.textContent.trim().split(/ +/);
    el.textContent = '';
    words.forEach((word, k) => {
      const w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      const wi = document.createElement('span');
      wi.className = 'wi';
      wi.textContent = word;
      wi.style.setProperty('--i', i++);
      w.append(wi);
      el.append(w);
      if (k < words.length - 1) el.append(' ');
    });
    counters.set(host, i);
  });

  /* ---------- Появление при прокрутке ---------- */
  const groups = new Map();
  $$('[data-reveal]').forEach(el => {
    const p = el.parentElement;
    const n = groups.get(p) || 0;
    groups.set(p, n + 1);
    el.style.setProperty('--dl', (n % 4) * 90 + 'ms');
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('[data-reveal], .sec .split, .cell, .tag').forEach(el => io.observe(el));

  /* бесконечные CSS-анимации (пятна, пульс, штрихи) стоят на паузе, пока блок за экраном */
  const pauseIO = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting)));
  $$('.hero, .sec, .ftr').forEach(el => pauseIO.observe(el));

  const heroSplits = $$('.hero .split');
  const start = () => {
    document.body.classList.add('loaded');
    heroSplits.forEach(el => el.classList.add('in'));
  };
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]) : Promise.resolve()).then(start);

  /* ---------- Счётчики ---------- */
  const fmt = (v, d) => d ? v.toFixed(d).replace('.', ',') : Math.round(v).toLocaleString('ru-RU');
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target, to = parseFloat(el.dataset.count), d = +el.dataset.decimals || 0, suf = el.dataset.suffix || '';
      if (reduce) { el.textContent = fmt(to, d) + suf; return; }
      const t0 = performance.now(), dur = 1700;
      const tick = now => {
        const k = clamp((now - t0) / dur, 0, 1), ease = 1 - Math.pow(2, -10 * k);
        el.textContent = fmt(to * (k === 1 ? 1 : ease), d) + suf;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => {
    if (!reduce) el.textContent = fmt(0, +el.dataset.decimals || 0) + (el.dataset.suffix || '');
    countIO.observe(el);
  });

  /* ---------- Шапка ---------- */
  const hdr = $('#hdr'), seam = $('.hdr-seam'), burger = $('#burger'), nav = $('#nav');
  const mcta = $('.m-cta'), hero = $('#top'), order = $('#order');
  let heroOut = false, orderIn = false, seamW = seam.clientWidth;
  /* полоса прогресса двигается трансформацией: на прокрутке нет пересчёта раскладки */
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    hdr.classList.toggle('scrolled', y > 10);
    seam.style.setProperty('--x', ((max > 0 ? clamp(y / max, 0, 1) : 0) * seamW).toFixed(1) + 'px');
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { seamW = seam.clientWidth; onScroll(); });
  onScroll();

  /* меню на узких экранах: закрытое не попадает в Tab, открытое делает страницу под собой недоступной */
  const burgerMode = matchMedia('(max-width: 1120px)');
  const behind = [$('main'), $('footer'), mcta].filter(Boolean);
  const syncNav = () => {
    const open = hdr.classList.contains('nav-open');
    nav.inert = burgerMode.matches && !open;
    behind.forEach(el => { el.inert = open; });
  };
  const setNav = open => {
    hdr.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    lock('nav', open);
    document.body.classList.toggle('menu-open', open);
    syncNav();
  };
  burger.addEventListener('click', () => setNav(!hdr.classList.contains('nav-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a, [data-order]')) setNav(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && hdr.classList.contains('nav-open')) { setNav(false); burger.focus(); } });
  burgerMode.addEventListener('change', e => { if (!e.matches) setNav(false); else syncNav(); });
  syncNav();

  const links = new Map($$('.nav a').map(a => [a.getAttribute('href').slice(1), a]));
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const a = links.get(e.target.id);
      if (a) a.classList.toggle('active', e.isIntersecting);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => secIO.observe(s));

  if (mcta) {
    const upd = () => mcta.classList.toggle('show', heroOut && !orderIn);
    new IntersectionObserver(([e]) => { heroOut = !e.isIntersecting; upd(); }, { rootMargin: '-60% 0px 0px 0px' }).observe(hero);
    new IntersectionObserver(([e]) => { orderIn = e.isIntersecting; upd(); }).observe(order);
  }

  /* ---------- Наклон карточек и магнитные кнопки ---------- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
    $$('[data-magnet]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 14}px ${((e.clientY - r.top) / r.height - 0.5) * 12}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* ---------- Бегущие ленты: скорость зависит от прокрутки ---------- */
  /* ширину ленты меряем заново, когда догрузятся шрифты и при смене ширины окна: иначе на стыке будет скачок */
  const bands = $$('.band').map(b => {
    const track = $('.band-track', b);
    return { track, one: track.innerHTML, speed: parseFloat(b.dataset.speed) || 0.5, x: 0, half: 1 };
  });
  const fillBands = () => bands.forEach(b => {
    b.track.innerHTML = b.one;
    const w1 = b.track.getBoundingClientRect().width || 1;
    b.track.innerHTML = b.one.repeat(Math.max(1, Math.ceil((innerWidth * 1.3) / w1)) * 2);
    b.half = b.track.getBoundingClientRect().width / 2 || 1;
    b.x = b.x % b.half;
  });
  fillBands();
  if (document.fonts) document.fonts.ready.then(fillBands);
  let bandW = innerWidth, bandT = 0;
  addEventListener('resize', () => { if (innerWidth === bandW) return; bandW = innerWidth; clearTimeout(bandT); bandT = setTimeout(fillBands, 150); });
  if (!reduce && bands.length) {
    let lastY = scrollY, vel = 0, dir = 1, visible = false, raf = 0, last = performance.now();
    const loop = now => {
      const dt = Math.min(48, now - last) / 16.67; last = now;
      const dy = scrollY - lastY; lastY = scrollY;
      vel += (dy - vel) * 0.12;
      if (Math.abs(vel) > 0.4) dir = vel > 0 ? 1 : -1;
      const boost = 1 + Math.min(Math.abs(vel) * 0.35, 7);
      bands.forEach(b => {
        b.x -= b.speed * boost * dir * dt * 1.1;
        if (b.x <= -b.half) b.x += b.half;
        if (b.x > 0) b.x -= b.half;
        b.track.style.transform = `translate3d(${b.x.toFixed(2)}px,0,0)`;
      });
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = performance.now(); lastY = scrollY; raf = requestAnimationFrame(loop); }
    }).observe($('.bands'));
  }

  /* ---------- Нить, которая прошивает страницу ---------- */
  const thread = $('#thread');
  if (thread) {
    /* Нить идёт по странице сверху вниз, поэтому открываем её по высоте: меняем высоту обёртки
       с overflow: hidden и двигаем иглу. Маски и расчёты по длине пути на каждом кадре не нужны. */
    const main = $('main'), clip = $('#thread-clip'), svg = $('#thread-svg'), group = $('#thread-paths'), grad = $('#thread-grad'), needle = $('#thread-needle');
    const plan = [['top', '#FF3D7F', 0], ['advantages', '#3B5BFF', 1], ['master', '#FFC72C', 0], ['types', '#FF3D7F', 1], ['problems', '#14C9A0', 0], ['reviews', '#1C1442', 1], ['order', '#1C1442', 0]];
    let pts = [], ys = [], yMin = 0, yMax = 0, mt = 0, cur = 0, target = 0, active = false, raf = 0;
    const build = () => {
      active = innerWidth > 1100 && getComputedStyle(thread).display !== 'none';
      thread.classList.toggle('on', active);
      if (!active) return;
      const W = main.clientWidth, H = main.offsetHeight;
      mt = main.getBoundingClientRect().top + scrollY;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      thread.style.height = svg.style.height = H + 'px';
      const xl = Math.max(16, (Math.max(0, W - 1240) / 2 + 40) / 2), xr = W - xl;
      const segs = [], stops = [];
      let px = 0, py = 0;
      plan.forEach(([id, color, side], i) => {
        const s = document.getElementById(id);
        const top = s.getBoundingClientRect().top + scrollY - mt, bot = top + s.offsetHeight;
        const x = side ? xr : xl;
        const ya = i === 0 ? top + s.offsetHeight * 0.5 : top + 70, yb = bot - 70;
        let d = i === 0 ? `M${x} ${ya}` : `M${px} ${py} C${px} ${top + 70} ${x} ${top - 50} ${x} ${ya + 90}`;
        if (i === plan.length - 1) d += ` L${x} ${bot - 150} c0 40 34 52 52 30 c14-18-4-44-24-30 c-18 12-4 34 10 40`;
        else d += ` L${x} ${yb}`;
        segs.push(d);
        px = x; py = yb;
        stops.push([top / H, color], [bot / H, color]);
      });
      /* по отрезку на раздел: при перерисовке полосы Safari рисует только тот кусок, что в неё попал */
      group.innerHTML = segs.map(d => `<path d="${d}"/>`).join('');
      grad.setAttribute('y2', H);
      grad.innerHTML = stops.map(([o, c]) => `<stop offset="${clamp(o, 0, 1).toFixed(4)}" stop-color="${c}"/>`).join('');
      pts = [];
      [...group.children].forEach(p => {
        const L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / 14));
        for (let k = 0; k <= n; k++) { const q = p.getPointAtLength((L * k) / n); pts.push([q.x, q.y]); }
      });
      let m = -Infinity;
      ys = pts.map(p => (m = Math.max(m, p[1])));
      yMin = ys[0]; yMax = ys[ys.length - 1];
      measure();
      cur = target;
      draw();
    };
    const measure = () => { target = clamp(scrollY + innerHeight * 0.68 - mt, yMin, yMax); };
    const draw = () => {
      clip.style.height = cur.toFixed(1) + 'px';
      let lo = 0, hi = ys.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (ys[mid] < cur) lo = mid + 1; else hi = mid; }
      let x = pts[0][0], y = pts[0][1], ang = 0;
      if (lo > 0) {
        const a = pts[lo - 1], b = pts[lo], span = ys[lo] - ys[lo - 1];
        const f = span > 0.01 ? clamp((cur - ys[lo - 1]) / span, 0, 1) : 1;
        x = a[0] + (b[0] - a[0]) * f; y = a[1] + (b[1] - a[1]) * f;
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI - 90;
      }
      needle.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${ang.toFixed(1)}deg)`;
    };
    const loop = () => {
      cur += (target - cur) * (reduce ? 1 : 0.12);
      draw();
      raf = Math.abs(target - cur) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    addEventListener('scroll', () => { if (!active) return; measure(); if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });
    let rt;
    const rebuild = () => { clearTimeout(rt); rt = setTimeout(build, 150); };
    addEventListener('resize', rebuild);
    if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(main);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
    addEventListener('load', build);
  }

  /* ---------- Бейдж мастера: качается на шнурке ---------- */
  const rig = $('#badge-rig'), badge = $('#badge');
  if (rig && badge) {
    let ang = 0, vel = 0, drag = false, raf = 0, grabOffset = 0;
    /* точка подвеса — верх зоны бейджа: у повёрнутого шнурка верх «гуляет», а у зоны нет */
    const pivot = () => { const r = rig.parentElement.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top }; };
    const angleAt = e => { const p = pivot(); return -Math.atan2(e.clientX - p.x, Math.max(40, e.clientY - p.y)) * 180 / Math.PI; };
    const step = () => {
      if (!drag) { vel += -ang * 0.045; vel *= 0.94; ang += vel; }
      rig.style.setProperty('--sw', ang.toFixed(2) + 'deg');
      raf = (drag || Math.abs(ang) > 0.05 || Math.abs(vel) > 0.05) ? requestAnimationFrame(step) : 0;
    };
    const kick = v => { vel += v; if (!raf) raf = requestAnimationFrame(step); };
    badge.addEventListener('pointerdown', e => {
      if (reduce) return;
      drag = true; badge.classList.add('drag');
      badge.setPointerCapture(e.pointerId);
      grabOffset = angleAt(e) - ang;
      if (!raf) raf = requestAnimationFrame(step);
    });
    badge.addEventListener('pointermove', e => {
      const r = badge.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      badge.style.setProperty('--hx', (x * 100).toFixed(1) + '%');
      badge.style.setProperty('--hy', (y * 100).toFixed(1) + '%');
      if (fine && !drag && !reduce) {
        badge.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg');
        badge.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
      }
      if (drag) {
        const prev = ang;
        ang = clamp(angleAt(e) - grabOffset, -38, 38);
        vel = ang - prev;
      }
    });
    const release = () => { if (!drag) return; drag = false; badge.classList.remove('drag'); kick(0); };
    badge.addEventListener('pointerup', release);
    badge.addEventListener('pointercancel', release);
    badge.addEventListener('pointerleave', () => { badge.style.setProperty('--ry', '0deg'); badge.style.setProperty('--rx', '0deg'); });
    /* на узком экране качаем слабее, чтобы бейдж не уходил за край */
    if (!reduce) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { kick(innerWidth < 600 ? 1.3 : 2.6); o.disconnect(); } }, { threshold: 0.5 }).observe(badge);
  }

  /* ---------- Фильтр техники ---------- */
  const chips = $$('.filters .chip'), cards = $$('.type-card');
  cards.forEach((c, i) => { c.style.viewTransitionName = 'eq-' + i; });
  chips.forEach(ch => ch.addEventListener('click', () => {
    const f = ch.dataset.filter;
    if (ch.getAttribute('aria-pressed') === 'true') return;
    chips.forEach(c => c.setAttribute('aria-pressed', c === ch));
    const apply = () => cards.forEach(c => { c.hidden = !(f === 'all' || c.dataset.cat === f); });
    if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
  }));

  /* ---------- Отзывы: перетаскивание и прогресс ---------- */
  const vp = $('#rev-viewport'), bar = $('#rev-bar');
  if (vp) {
    const progress = () => {
      const max = vp.scrollWidth - vp.clientWidth, ratio = vp.clientWidth / vp.scrollWidth;
      bar.style.width = (ratio * 100).toFixed(2) + '%';
      bar.style.transform = `translateX(${(max > 0 ? vp.scrollLeft / max : 0) * (1 / ratio - 1) * 100}%)`;
    };
    vp.addEventListener('scroll', progress, { passive: true });
    addEventListener('resize', progress);
    progress();
    const stepW = () => { const c = $('.rev', vp); return c ? c.getBoundingClientRect().width + 22 : 300; };
    $('#rev-prev').addEventListener('click', () => vp.scrollBy({ left: -stepW(), behavior: reduce ? 'auto' : 'smooth' }));
    $('#rev-next').addEventListener('click', () => vp.scrollBy({ left: stepW(), behavior: reduce ? 'auto' : 'smooth' }));
    let down = false, sx = 0, sl = 0, moved = false, v = 0, lx = 0, lt = 0, glideRaf = 0;
    vp.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = 0; vp.classList.remove('dragging'); }
      down = true; moved = false; sx = lx = e.clientX; sl = vp.scrollLeft; lt = performance.now(); v = 0;
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; vp.classList.add('dragging'); }
      if (!moved) return;
      vp.scrollLeft = sl - dx;
      const now = performance.now();
      v = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      /* отпустили после паузы — инерции нет */
      let vel = performance.now() - lt > 90 ? 0 : -v * 16;
      const glide = () => {
        vp.scrollLeft += vel; vel *= 0.92;
        if (Math.abs(vel) > 0.6) glideRaf = requestAnimationFrame(glide); else { glideRaf = 0; vp.classList.remove('dragging'); }
      };
      if (reduce || !vel) vp.classList.remove('dragging'); else glideRaf = requestAnimationFrame(glide);
    });
  }

  /* ---------- Слово в подвале: лоскуты на булавках ----------
     буква качается вокруг булавки в сторону, куда прошёл курсор, и затухает; пальцем — по касанию */
  const word = $('.ftr-word');
  if (word) {
    const letters = $$('.pl', word);
    const swing = (el, a) => {
      el.getAnimations().forEach(x => x.cancel());
      el.animate([0, 1, -0.62, 0.36, -0.2, 0.1, -0.04, 0].map(v => ({ transform: `rotate(${(v * a).toFixed(2)}deg)` })),
        { duration: 1600, easing: 'ease-in-out' });
    };
    if (reduce) word.classList.add('in');
    else {
      letters.forEach(el => {
        el.addEventListener('pointerenter', e => {
          if (e.pointerType !== 'mouse') return;
          const dx = e.movementX || 0;
          swing(el, (dx < 0 ? -1 : 1) * clamp(8 + Math.abs(dx) * 1.4, 8, 18));
        });
        el.addEventListener('pointerdown', () => swing(el, 14));
      });
      new IntersectionObserver(([e], o) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        word.classList.add('in');
        letters.forEach((el, i) => setTimeout(() => swing(el, i % 2 ? -9 : 9), 380 + i * 85));
      }, { threshold: 0.35 }).observe(word);
    }
  }

  /* ---------- Нить за курсором (физика верёвки) ---------- */
  const cv = $('#rope');
  if (cv && fine && !reduce) {
    const ctx = cv.getContext('2d');
    const N = 18, SEG = 7.5;
    let dpr = 1, W = 0, H = 0, mx = -100, my = -100, alive = 0, raf = 0, shown = false, alpha = 0;
    const pts = Array.from({ length: N }, () => ({ x: -100, y: -100, px: -100, py: -100 }));
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
    size();
    addEventListener('resize', size);
    const frame = () => {
      pts[0].x = mx; pts[0].y = my;
      for (let i = 1; i < N; i++) {
        const p = pts[i], vx = (p.x - p.px) * 0.97, vy = (p.y - p.py) * 0.97;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + 0.38;
      }
      for (let it = 0; it < 8; it++) {
        for (let i = 1; i < N; i++) {
          const a = pts[i - 1], b = pts[i];
          const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, diff = (dist - SEG) / dist;
          if (i === 1) { b.x -= dx * diff; b.y -= dy * diff; }
          else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; }
        }
        pts[0].x = mx; pts[0].y = my;
      }
      alpha += ((shown ? 1 : 0) - alpha) * 0.15;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (alpha > 0.02) {
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const trace = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < N - 1; i++) {
            const cx = (pts[i].x + pts[i + 1].x) / 2, cy = (pts[i].y + pts[i + 1].y) / 2;
            ctx.quadraticCurveTo(pts[i].x, pts[i].y, cx, cy);
          }
          ctx.lineTo(pts[N - 1].x, pts[N - 1].y);
        };
        trace(); ctx.strokeStyle = 'rgba(28,20,66,.85)'; ctx.lineWidth = 4.4; ctx.stroke();
        const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[N - 1].x, pts[N - 1].y);
        g.addColorStop(0, '#FF3D7F'); g.addColorStop(0.55, '#FFC72C'); g.addColorStop(1, '#14C9A0');
        trace(); ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.stroke();
        const t = pts[N - 1];
        ctx.beginPath(); ctx.arc(t.x, t.y, 3.4, 0, Math.PI * 2); ctx.fillStyle = '#14C9A0'; ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#1C1442'; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      let energy = 0;
      for (let i = 1; i < N; i++) energy += Math.abs(pts[i].x - pts[i].px) + Math.abs(pts[i].y - pts[i].py);
      alive = energy > 0.15 || Math.abs((shown ? 1 : 0) - alpha) > 0.02 ? 30 : alive - 1;
      raf = alive > 0 ? requestAnimationFrame(frame) : 0;
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (!shown && mx < -50) pts.forEach((p, i) => { p.x = p.px = e.clientX; p.y = p.py = e.clientY + i * SEG; });
      mx = e.clientX; my = e.clientY; shown = true; alive = 30;
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { shown = false; if (!raf) raf = requestAnimationFrame(frame); });
    addEventListener('blur', () => { shown = false; });
  }
})();
