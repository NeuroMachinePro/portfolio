/* Заявка: пошаговое окно, маска телефона, проверка и демо уведомления в Telegram. */
(() => {
  const { $, $$ } = window.STR;
  const dlg = $('#order-dlg'), form = $('#order-form'), quick = $('#quick-form');
  if (!dlg || !form) return;
  const formPane = $('#dlg-form-pane'), done = $('#dlg-done'), chat = $('#tg-chat'), status = $('#tg-status');
  const steps = $$('.step', form), bars = $$('.dlg-progress i', dlg), stepN = $('#dlg-step-n');
  const btnPrev = $('[data-prev]', form), btnNext = $('[data-next]', form), btnSubmit = $('[data-submit]', form);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* варианты неисправностей в шаге 2 */
  const symWrap = $('#dlg-symptoms');
  [...window.STROCHKA.symptoms.map(s => s.label), 'Нужно ТО и чистка', 'Другое'].forEach(label => {
    const l = document.createElement('label');
    l.className = 'opt';
    l.innerHTML = `<input type="radio" name="problem" value="${esc(label)}"><span>${esc(label)}</span>`;
    symWrap.append(l);
  });

  /* маска телефона */
  const digits = v => {
    let d = v.replace(/\D/g, '');
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d && d[0] !== '7') d = '7' + d;
    return d.slice(0, 11);
  };
  const mask = d => {
    if (!d) return '';
    const p = d.slice(1);
    let s = '+7';
    if (p.length) s += ' (' + p.slice(0, 3);
    if (p.length >= 3) s += ')';
    if (p.length > 3) s += ' ' + p.slice(3, 6);
    if (p.length > 6) s += '-' + p.slice(6, 8);
    if (p.length > 8) s += '-' + p.slice(8, 10);
    return s;
  };
  $$('input[type="tel"]').forEach(inp => {
    inp.addEventListener('input', () => { inp.value = mask(digits(inp.value)); inp.closest('.field')?.classList.remove('invalid'); });
    inp.addEventListener('focus', () => { if (!inp.value) inp.value = '+7 ('; });
    inp.addEventListener('blur', () => { if (digits(inp.value).length <= 1) inp.value = ''; });
  });
  $$('input, textarea').forEach(i => i.addEventListener('input', () => i.closest('.invalid')?.classList.remove('invalid')));
  $$('input[type="checkbox"]').forEach(i => i.addEventListener('change', () => i.closest('.invalid')?.classList.remove('invalid')));

  /* шаги */
  let step = 1;
  const go = n => {
    step = n;
    steps.forEach(s => { s.hidden = +s.dataset.step !== n; });
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    stepN.textContent = n;
    btnPrev.hidden = n === 1;
    btnNext.hidden = n === 3;
    btnSubmit.hidden = n !== 3;
    const first = steps[n - 1].querySelector('input:checked, input, textarea');
    if (first && dlg.open) setTimeout(() => first.focus({ preventScroll: true }), 30);
  };
  btnNext.addEventListener('click', () => go(Math.min(3, step + 1)));
  btnPrev.addEventListener('click', () => go(Math.max(1, step - 1)));
  form.addEventListener('change', e => {
    if (e.target.name === 'eq' && step === 1) setTimeout(() => go(2), 260);
  });

  const lock = on => { document.documentElement.style.overflow = on ? 'hidden' : ''; };
  const open = ({ eq, problem } = {}) => {
    form.reset();
    formPane.hidden = false; done.hidden = true;
    if (eq) { const r = form.querySelector(`input[name="eq"][value="${CSS.escape(eq)}"]`); if (r) r.checked = true; }
    if (problem) { const r = form.querySelector(`input[name="problem"][value="${CSS.escape(problem)}"]`); if (r) r.checked = true; }
    go(eq ? 2 : 1);
    $$('.invalid', form).forEach(f => f.classList.remove('invalid'));
    if (!dlg.open) dlg.showModal();
    lock(true);
  };
  dlg.addEventListener('close', () => lock(false));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-order]');
    if (!t) return;
    e.preventDefault();
    open({ eq: t.dataset.eq, problem: t.dataset.problem });
  });

  /* проверка */
  const check = (scope, names) => {
    let ok = true, firstBad = null;
    names.forEach(n => {
      const inp = scope.querySelector(`[name="${n}"]`);
      let valid = true;
      if (n === 'phone') valid = digits(inp.value).length === 11;
      else if (inp.type === 'checkbox') valid = inp.checked;
      else valid = inp.value.trim().length > 1;
      const holder = inp.closest('.field, .consent');
      holder.classList.toggle('invalid', !valid);
      if (!valid) { ok = false; firstBad = firstBad || inp; }
    });
    if (firstBad) firstBad.focus();
    return ok;
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!check(form, ['phone', 'address', 'consent'])) return;
    const f = new FormData(form);
    showDone({
      name: f.get('name'), phone: mask(digits(f.get('phone'))), address: f.get('address'),
      eq: f.get('eq') || 'Не указано', problem: f.get('problem') || 'Не указано', comment: f.get('comment'), when: f.get('when')
    });
  });

  quick?.addEventListener('submit', e => {
    e.preventDefault();
    if (!check(quick, ['phone', 'consent'])) return;
    const f = new FormData(quick);
    const data = { name: f.get('name'), phone: mask(digits(f.get('phone'))), address: 'уточнить по телефону', eq: 'Уточнить', problem: f.get('problem') || 'Уточнить по телефону', when: 'Перезвонить' };
    quick.reset();
    form.reset();
    if (!dlg.open) dlg.showModal();
    lock(true);
    showDone(data);
  });

  /* экран «Заявка принята» и сообщение бота */
  let timers = [];
  function showDone(d) {
    timers.forEach(clearTimeout); timers = [];
    let n = +(localStorage.getItem('strochka-lead') || 142) + 1;
    try { localStorage.setItem('strochka-lead', n); } catch (_) {}
    const num = String(n).padStart(4, '0');
    formPane.hidden = true; done.hidden = false;
    dlg.scrollTop = 0;
    $('#done-title').textContent = `Заявка №${num} принята!`;
    $('#done-text').textContent = `${d.name ? d.name.trim() + ', м' : 'М'}астер перезвонит в течение 10 минут.`;
    const check = $('.done-check', done);
    check.replaceWith(check.cloneNode(true));
    chat.innerHTML = '<div class="tg-typing"><i></i><i></i><i></i></div>';
    status.textContent = 'печатает…';
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    const rows = [
      `🧵 <b>Новая заявка №${num}</b>`,
      `👤 ${esc(d.name?.trim() || 'Без имени')}`,
      `📞 ${esc(d.phone)}`,
      `📍 ${esc(d.address)}`,
      `🧰 ${esc(d.eq)}`,
      `⚠️ ${esc(d.problem)}`,
      d.comment?.trim() ? `💬 ${esc(d.comment.trim())}` : '',
      `🕒 ${esc(d.when || 'Сегодня')}`
    ].filter(Boolean);
    timers.push(setTimeout(() => {
      status.textContent = 'бот';
      chat.innerHTML = `<div class="tg-msg">${rows.join('<br>')}<time>${time}</time></div><div class="tg-btns"><span>📞 Позвонить</span><span>✅ Взять в работу</span></div>`;
    }, 1300));
  }
})();
