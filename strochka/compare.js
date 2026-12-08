/* «До и после»: шторка между двумя снимками строчки. При перетаскивании меняются только сдвиги слоёв, снимки не перерисовываются. */
(() => {
  const { $, reduce, clamp } = window.STR;
  const box = $('#ba'), range = $('#ba-range');
  if (!box || !range) return;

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
