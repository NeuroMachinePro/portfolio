/* Онлайн-диагностика: симптом → узлы на схеме, причины, цена и совет. */
(() => {
  const { $, $$ } = window.STR;
  const data = window.STROCHKA;
  const wrap = $('#symptoms'), out = $('#diag-result'), scheme = $('#scheme'), box = $('#scheme-box');
  if (!wrap || !data) return;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rub = n => n.toLocaleString('ru-RU');
  const parts = $$('.part', scheme), spots = $$('.hs', box);
  /* подпись точки открываем влево, а если слева не хватает места (узкий экран) — вправо */
  const place = () => {
    const bw = box.clientWidth;
    spots.forEach(h => {
      const w = $('span', h).offsetWidth, x = h.offsetLeft, half = h.offsetWidth / 2;
      const roomL = x - half - 8 - 6, roomR = bw - x - half - 8 - 6;
      h.classList.toggle('flip', w > roomL && roomR > roomL);
    });
  };
  place();
  if ('ResizeObserver' in window) new ResizeObserver(place).observe(box);
  document.fonts?.ready.then(place);

  const tip = document.createElement('div');
  tip.className = 'scheme-tip';
  tip.setAttribute('role', 'status');
  box.append(tip);
  let tipTimer = 0;
  const showTip = id => {
    const p = data.parts[id];
    tip.innerHTML = `<b>${esc(p.name)}.</b> ${esc(p.about)}`;
    tip.classList.add('show');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => tip.classList.remove('show'), 5200);
  };

  const buttons = data.symptoms.map(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sym';
    b.textContent = s.label;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => select(s.id, true, true));
    wrap.append(b);
    return b;
  });

  let current = null;
  function select(id, animate, reveal) {
    const s = data.symptoms.find(x => x.id === id);
    if (!s) return;
    current = id;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', data.symptoms[i].id === id));
    scheme.classList.add('has-on');
    parts.forEach(p => p.classList.toggle('on', s.parts.includes(p.dataset.part)));
    spots.forEach(h => h.classList.toggle('on', s.parts.includes(h.dataset.part)));
    out.innerHTML = `
      <p class="r-kicker">Диагноз по симптому</p>
      <h3 class="r-title">${esc(s.label)}</h3>
      <p class="r-lead">${esc(s.lead)}</p>
      <div class="r-parts">${s.parts.map(p => `<span class="r-part">${esc(data.parts[p].name)}</span>`).join('')}</div>
      <ul class="r-causes" aria-label="Вероятные причины">${s.causes.map(([c, p]) => `<li><div class="r-c-top"><span>${esc(c)}</span><b>${p}%</b></div><div class="bar"><i style="--w:${p}%"></i></div></li>`).join('')}</ul>
      <div class="r-diy"><b>Проверьте сами до приезда</b>${esc(s.diy)}</div>
      <div class="r-meta">
        <div><small>Стоимость</small><b>${rub(s.price[0])}–${rub(s.price[1])} ₽</b></div>
        <div><small>Время работы</small><b>${esc(s.time)}</b></div>
        <div class="${s.onsite ? 'ok' : 'warn'}"><small>Где чиню</small><b>${s.onsite ? 'У вас дома' : 'Иногда в мастерской'}</b></div>
      </div>
      <p class="r-fix"><b>Что сделаю:</b> ${esc(s.fix)}</p>
      <button class="btn btn-primary r-cta" type="button" data-order data-problem="${esc(s.label)}">Вызвать мастера с этой проблемой</button>`;
    if (animate) { out.classList.remove('swap'); void out.offsetWidth; out.classList.add('swap'); }
    /* на телефоне результат ниже схемы и кнопок: показываем его, если он за экраном */
    if (reveal && innerWidth <= 980) {
      const r = out.getBoundingClientRect();
      if (r.top > innerHeight * 0.75 || r.top < 0) out.scrollIntoView({ behavior: window.STR.reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }

  spots.forEach(h => h.addEventListener('click', () => {
    const id = h.dataset.part;
    showTip(id);
    const cur = data.symptoms.find(x => x.id === current);
    if (!cur || !cur.parts.includes(id)) {
      const s = data.symptoms.find(x => x.parts.includes(id));
      if (s) select(s.id, true);
    }
  }));

  select(data.symptoms[0].id, false);
})();
