/* «До и после»: шторка между кривой и ровной строчкой. Рисунок строится один раз, при перетаскивании меняются только сдвиги слоёв. */
(() => {
  const { $, reduce, clamp } = window.STR;
  const box = $('#ba'), range = $('#ba-range');
  if (!box || !range) return;

  /* одинаковый «случайный» рисунок при каждой загрузке */
  let seed = 7;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };
  const W = 1000, X0 = 40, X1 = 960;
  const ROWS = [{ y: 72, c: '#FF3D7F' }, { y: 140, c: '#3B5BFF' }, { y: 206, c: '#14C9A0' }];
  const f = n => n.toFixed(1);
  const stitch = (x1, y1, x2, y2, c, w = 4.6) =>
    `<line x1="${f(x1)}" y1="${f(y1 + 1.6)}" x2="${f(x2)}" y2="${f(y2 + 1.6)}" stroke="rgba(28,20,66,.18)" stroke-width="${w}"/>` +
    `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${w}"/>`;

  /* после: ровная прямая, ровный зигзаг, ровная прямая */
  const after = () => {
    let s = '';
    for (let x = X0; x + 22 <= X1; x += 30) s += stitch(x, ROWS[0].y, x + 22, ROWS[0].y, ROWS[0].c);
    for (let x = X0, up = true; x + 18 <= X1; x += 18, up = !up) s += stitch(x, ROWS[1].y + (up ? 13 : -13), x + 18, ROWS[1].y + (up ? -13 : 13), ROWS[1].c, 4);
    for (let x = X0; x + 15 <= X1; x += 22) s += stitch(x, ROWS[2].y, x + 15, ROWS[2].y, ROWS[2].c);
    return s;
  };

  /* до: разная длина, пропуски, петли, «борода» из нитки, сборка ткани */
  const loop = (x, y, c) => {
    const r = rnd(5, 9);
    return `<path d="M${f(x - r)} ${f(y)} c${f(-r * 0.4)} ${f(r * 2.4)} ${f(r * 2.4)} ${f(r * 2.4)} ${f(r * 2)} 0" fill="none" stroke="${c}" stroke-width="3"/>`;
  };
  const before = () => {
    let s = '';
    /* складки на ткани от перетянутой нити */
    for (let i = 0; i < 7; i++) {
      const x = 90 + i * 140 + rnd(-30, 30), bend = rnd(-40, 40), tilt = rnd(-60, 60);
      const d = `M${f(x)} -10 C${f(x + bend)} 80 ${f(x - bend + tilt * 0.5)} 180 ${f(x + tilt)} 270`;
      s += `<path d="${d}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="7"/>` +
        `<path d="${d}" transform="translate(7 0)" fill="none" stroke="rgba(28,20,66,.07)" stroke-width="7"/>`;
    }
    let x = X0;
    while (x < X1 - 10) {
      const len = rnd(6, 34), y = ROWS[0].y + rnd(-5, 5);
      if (rnd(0, 1) < 0.16) { x += rnd(30, 70); continue; }
      s += stitch(x, y, Math.min(X1, x + len), y + rnd(-4, 4), ROWS[0].c);
      if (rnd(0, 1) < 0.18) s += loop(x + len / 2, y + 6, ROWS[0].c);
      x += len + rnd(4, 26);
    }
    x = X0;
    let up = true;
    while (x < X1 - 20) {
      const step = rnd(10, 30), amp = rnd(4, 20);
      if (rnd(0, 1) < 0.1) { x += rnd(25, 45); continue; }
      s += stitch(x, ROWS[1].y + (up ? amp : -amp), x + step, ROWS[1].y + (up ? -amp : amp) + rnd(-4, 4), ROWS[1].c, 4);
      x += step; up = !up;
    }
    x = X0;
    while (x < X1 - 10) {
      const len = rnd(8, 24), y = ROWS[2].y + Math.sin(x / 38) * 7;
      if (rnd(0, 1) < 0.12) { x += rnd(30, 60); continue; }
      s += stitch(x, y, x + len, ROWS[2].y + Math.sin((x + len) / 38) * 7, ROWS[2].c);
      if (rnd(0, 1) < 0.14) s += loop(x + len / 2, y + 6, ROWS[2].c);
      x += len + rnd(5, 18);
    }
    /* «борода»: клубок нитки, который наматывается под лапкой */
    let d = 'M330 204';
    for (let i = 0; i < 26; i++) d += ` q${f(rnd(-26, 26))} ${f(rnd(-22, 22))} ${f(rnd(-18, 18))} ${f(rnd(-14, 14))}`;
    s += `<path d="${d}" fill="none" stroke="${ROWS[2].c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    return s;
  };

  const svg = inner => `<svg viewBox="0 0 ${W} 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke-linecap="round">${inner}</g></svg>`;
  $('.ba-before', box).insertAdjacentHTML('afterbegin', svg(before()));
  $('.ba-after .ba-in', box).insertAdjacentHTML('afterbegin', svg(after()));

  let pos = 50, hint = 0, touched = false;
  const set = v => {
    pos = clamp(v, 0, 100);
    box.style.setProperty('--pos', pos.toFixed(2) + '%');
    range.value = Math.round(pos);
    range.setAttribute('aria-valuetext', `После ремонта: ${Math.round(100 - pos)}%`);
  };
  const stopHint = () => { touched = true; cancelAnimationFrame(hint); };
  const fromEvent = e => { const r = box.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };

  /* мышь двигает сразу; палец — только если тянут вбок, иначе даём прокрутить страницу */
  let drag = false, sx = 0, sy = 0, pending = false;
  box.addEventListener('pointerdown', e => {
    if (e.button) return;
    stopHint();
    sx = e.clientX; sy = e.clientY;
    if (e.pointerType === 'mouse') { drag = true; box.setPointerCapture(e.pointerId); box.classList.add('drag'); fromEvent(e); }
    else pending = true;
  });
  box.addEventListener('pointermove', e => {
    if (pending) {
      const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
      if (dx > 6 && dx > dy) { pending = false; drag = true; box.setPointerCapture(e.pointerId); box.classList.add('drag'); }
      else if (dy > 8) pending = false;
    }
    if (drag) fromEvent(e);
  });
  const end = () => { drag = pending = false; box.classList.remove('drag'); };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  range.addEventListener('input', () => { stopHint(); set(+range.value); });

  /* подсказка: один раз показываем, что шторку можно двигать */
  set(50);
  if (!reduce) {
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting || touched) return;
      o.disconnect();
      const keys = [50, 24, 76, 50], seg = 750, t0 = performance.now() + 300;
      const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      const tick = now => {
        if (touched) return;
        const t = Math.max(0, now - t0), i = Math.min(keys.length - 2, Math.floor(t / seg)), k = Math.min(1, (t - i * seg) / seg);
        set(keys[i] + (keys[i + 1] - keys[i]) * ease(k));
        if (t < seg * (keys.length - 1)) hint = requestAnimationFrame(tick);
      };
      hint = requestAnimationFrame(tick);
    }, { threshold: 0.6 }).observe(box);
  }
})();
