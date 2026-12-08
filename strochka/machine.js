/* Первый экран: машинка-картинка оживает. По ткани из-под лапки бежит строчка,
   на экране машинки — вид шва и скорость, педаль разгоняет, на скорости корпус дрожит.
   Всё рисуется в SVG поверх картинки в её же координатах (1438×1013). */
(() => {
  const { $, $$, reduce, fine } = window.STR;
  const machine = $('#machine');
  if (!machine) return;
  const body = $('#m-body'), guide = $('#m-guide'), seam = $('#m-seam'), seamSh = $('#m-seam-sh');
  const spmEl = $('#m-spm'), countEl = $('#stitch-count'), pedal = $('#pedal'), stage = $('#stage');
  const pats = $$('.m-pat', machine);

  const IDLE = 1.6, FAST = 7.5;
  const P = 30;          // длина одного стежка вдоль ткани, в пикселях картинки
  const A = 9;           // размах зигзага и волны
  let phase = 0.15, speed = IDLE, pressing = false, visible = true, raf = 0, last = 0;
  let patIdx = 0, patTimer = 0, shownCount = -1, shownSpm = -1;

  /* линия ткани: точки и нормали через каждые 3 px, считаем один раз */
  const L = guide.getTotalLength(), STEP = 3, N = Math.floor(L / STEP) + 1;
  const gx = new Float32Array(N), gy = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N);
  for (let i = 0; i < N; i++) { const p = guide.getPointAtLength(Math.min(L, i * STEP)); gx[i] = p.x; gy[i] = p.y; }
  for (let i = 0; i < N; i++) {
    const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
    const dx = gx[b] - gx[a], dy = gy[b] - gy[a], d = Math.hypot(dx, dy) || 1;
    nx[i] = -dy / d; ny[i] = dx / d;
  }
  /* точка на ткани: u — расстояние от лапки, off — сдвиг поперёк строчки */
  const at = (u, off) => {
    const f = Math.max(0, Math.min(N - 1.001, u / STEP)), i = f | 0, t = f - i;
    const x = gx[i] + (gx[i + 1] - gx[i]) * t + nx[i] * off, y = gy[i] + (gy[i + 1] - gy[i]) * t + ny[i] * off;
    return x.toFixed(1) + ' ' + y.toFixed(1);
  };
  /* ткань уезжает от иглы: весь рисунок шва сдвигается вдоль линии на s */
  const build = s => {
    const sh = s % P;
    let d = '';
    if (patIdx === 0) {                       // прямая строчка: стежок 62% шага, промежуток 38%
      for (let t = sh - P; t < L; t += P) {
        const a = Math.max(0, t), b = Math.min(L, t + P * 0.62);
        if (b <= a + 1) continue;
        d += 'M' + at(a, 0);
        for (let u = a + 6; u < b; u += 6) d += 'L' + at(u, 0);
        d += 'L' + at(b, 0);
      }
    } else if (patIdx === 1) {                // зигзаг
      const h = P / 2;
      let first = true, prevU = 0, prevO = 0;
      for (let j = 0, u = sh - P; u - h < L; j++, u += h) {
        const o = j % 2 ? A : -A;
        if (u >= 0 && u <= L) {
          if (first) { const k = (0 - prevU) / (u - prevU); d += 'M' + at(0, prevO + (o - prevO) * k); first = false; }
          d += 'L' + at(u, o);
        } else if (u > L && !first) { const k = (L - prevU) / (u - prevU); d += 'L' + at(L, prevO + (o - prevO) * k); break; }
        prevU = u; prevO = o;
      }
    } else {                                  // волна
      for (let u = 0; u <= L; u += 5) d += (u ? 'L' : 'M') + at(u, A * Math.sin(2 * Math.PI * (u - sh) / P));
    }
    return d;
  };

  const render = () => {
    const d = build(phase * P);
    seam.setAttribute('d', d);
    seamSh.setAttribute('d', d);
    /* на скорости корпус мелко дрожит: только transform слоя, без перерисовки картинки */
    const k = Math.max(0, (speed - IDLE) / (FAST - IDLE));
    if (k > 0.02) {
      const a = 2 * Math.PI * phase;
      body.style.transform = `translate(${(Math.sin(a * 2) * 1.3 * k).toFixed(2)}px, ${(Math.cos(a * 4) * 0.9 * k).toFixed(2)}px)`;
    } else if (body.style.transform) body.style.transform = '';
    const n = Math.floor(phase);
    if (n !== shownCount) { shownCount = n; countEl.textContent = n.toLocaleString('ru-RU'); }
    const spm = Math.round(speed * 120);
    if (spm !== shownSpm) { shownSpm = spm; spmEl.textContent = spm; }
  };

  const setPattern = i => {
    patIdx = i % pats.length;
    pats.forEach((p, k) => p.classList.toggle('on', k === patIdx));
  };

  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const target = pressing ? FAST : (reduce ? 0 : IDLE);
    speed += (target - speed) * (1 - Math.exp(-dt * (pressing ? 3 : 2.2)));
    phase += speed * dt;
    patTimer += dt;
    if (patTimer > 3.6) { patTimer = 0; setPattern(patIdx + 1); }
    render();
    const keep = visible && !document.hidden && (!reduce || pressing || speed > 0.05);
    raf = keep ? requestAnimationFrame(loop) : 0;
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  if (reduce) speed = 0;
  render();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !reduce) run(); }, { threshold: 0.05 }).observe(machine);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !reduce) run(); });

  /* педаль: зажать — ускорить; нажатие на саму машинку — то же самое */
  const press = on => {
    pressing = on;
    pedal.classList.toggle('on', on);
    if (on) run();
  };
  const startPress = e => { e.preventDefault(); press(true); };
  pedal.addEventListener('pointerdown', startPress);
  machine.addEventListener('pointerdown', startPress);
  ['pointerup', 'pointercancel', 'blur'].forEach(ev => addEventListener(ev, () => pressing && press(false)));
  pedal.addEventListener('contextmenu', e => e.preventDefault());
  machine.addEventListener('contextmenu', e => e.preventDefault());
  pedal.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !pressing) { e.preventDefault(); press(true); } });
  pedal.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') press(false); });

  /* параллакс предметов вокруг машины */
  if (fine && !reduce) {
    const floats = $$('.float', stage);
    const hero = $('#top');
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      floats.forEach(f => {
        const d = parseFloat(f.dataset.depth) || 0;
        f.style.setProperty('--px', (x * d).toFixed(1) + 'px');
        f.style.setProperty('--py', (y * d).toFixed(1) + 'px');
      });
    });
    hero.addEventListener('pointerleave', () => floats.forEach(f => { f.style.setProperty('--px', '0px'); f.style.setProperty('--py', '0px'); }));
  }
})();
