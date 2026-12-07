/* Первый экран: анимированная швейная машина, педаль и параллакс. */
(() => {
  const { $, $$, reduce, fine } = window.STR;
  const svg = $('#machine');
  if (!svg) return;
  const needle = $('#m-needle'), takeup = $('#m-takeup'), wheel = $('#m-wheel'), thread = $('#m-thread');
  const stitches = $('#m-stitches'), fabricPat = $('#fabric-pat'), spoolPat = $('#spool-pat'), dial = $('#m-dial');
  const spmEl = $('#m-spm'), countEl = $('#stitch-count'), pedal = $('#pedal'), stage = $('#stage');
  const pats = $$('.m-pat', svg);

  const IDLE = 1.6, FAST = 7.5, FEED = 15;
  let phase = 0.15, speed = IDLE, pressing = false, visible = true, raf = 0, last = 0, patIdx = 0, patTimer = 0, shownCount = -1, shownSpm = -1;

  const render = () => {
    const c = Math.cos(2 * Math.PI * phase);
    const ny = 13 * (1 - c);
    const ty = -28 * Math.cos(2 * Math.PI * (phase - 0.08));
    needle.setAttribute('transform', `translate(0 ${ny.toFixed(2)})`);
    takeup.setAttribute('transform', `translate(0 ${ty.toFixed(2)})`);
    wheel.setAttribute('transform', `translate(546 170) rotate(${((phase * 360) % 360).toFixed(1)})`);
    const feed = phase * FEED;
    stitches.style.strokeDashoffset = (feed % 15).toFixed(2);
    fabricPat.setAttribute('patternTransform', `translate(${(-(feed % 28)).toFixed(2)} 0)`);
    spoolPat.setAttribute('patternTransform', `translate(0 ${((phase * 3.5) % 10).toFixed(2)})`);
    const ey = 322 + ny;
    thread.setAttribute('d',
      `M318 66C292 64 266 82 252 100C238 118 184 116 166 133C158 141 164 150 171 152L197 ${(166 + ty).toFixed(1)}` +
      `C199 ${(214 + ty * 0.3).toFixed(1)} 168 ${(262 + ny * 0.5).toFixed(1)} 167 ${ey.toFixed(1)}`);
    const n = Math.floor(phase);
    if (n !== shownCount) { shownCount = n; countEl.textContent = n.toLocaleString('ru-RU'); }
    const spm = Math.round(speed * 120);
    if (spm !== shownSpm) { shownSpm = spm; spmEl.textContent = spm; }
  };

  const setPattern = i => {
    patIdx = i % pats.length;
    pats.forEach((p, k) => p.classList.toggle('on', k === patIdx));
    dial.setAttribute('transform', `rotate(${patIdx * 120})`);
  };

  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const target = pressing ? FAST : (reduce ? 0 : IDLE);
    speed += (target - speed) * (1 - Math.exp(-dt * (pressing ? 3 : 2.2)));
    phase += speed * dt;
    patTimer += dt;
    if (patTimer > 3.2) { patTimer = 0; setPattern(patIdx + 1); }
    render();
    const keep = visible && !document.hidden && (!reduce || pressing || speed > 0.05);
    raf = keep ? requestAnimationFrame(loop) : 0;
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  if (reduce) speed = 0;
  render();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !reduce) run(); }, { threshold: 0.05 }).observe(svg);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !reduce) run(); });

  /* педаль: зажать — ускорить */
  const press = on => {
    pressing = on;
    pedal.classList.toggle('on', on);
    if (on) run();
  };
  const startPress = e => { e.preventDefault(); press(true); };
  pedal.addEventListener('pointerdown', startPress);
  svg.addEventListener('pointerdown', startPress);
  ['pointerup', 'pointercancel', 'blur'].forEach(ev => addEventListener(ev, () => pressing && press(false)));
  pedal.addEventListener('contextmenu', e => e.preventDefault());
  pedal.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !pressing) { e.preventDefault(); press(true); } });
  pedal.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') press(false); });

  /* параллакс предметов вокруг машины */
  if (fine && !reduce) {
    const floats = $$('.float', stage);
    const hero = $('#top');
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      floats.forEach(f => {
        const d = parseFloat(f.dataset.depth) || 0;
        f.style.setProperty('--px', (nx * d).toFixed(1) + 'px');
        f.style.setProperty('--py', (ny * d).toFixed(1) + 'px');
      });
    });
    hero.addEventListener('pointerleave', () => floats.forEach(f => { f.style.setProperty('--px', '0px'); f.style.setProperty('--py', '0px'); }));
  }
})();
