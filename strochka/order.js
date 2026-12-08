/* Заявка: пошаговое окно, маска телефона, проверка и демо уведомления в Telegram. */
(() => {
  const { $, $$, lock } = window.STR;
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

  /* маска телефона: «+7 (999) 123-45-67». Первую набранную 8 или 7 считаем кодом страны,
     вставку «8 999…» и «+7 999…» разбираем, курсор не прыгает в конец, Backspace стирает цифру за скобкой */
  const national = raw => {
    let d = String(raw).replace(/\D/g, '');
    if (/^\s*\+/.test(raw) && d[0] === '7') d = d.slice(1);
    if (d.length > 10 && (d[0] === '8' || d[0] === '7')) d = d.slice(1);
    return d.slice(0, 10);
  };
  const digits = v => { const n = national(v); return n ? '7' + n : ''; };
  const mask = d => {
    const p = d.slice(1);
    if (!p) return d ? '+7 (' : '';
    let s = '+7 (' + p.slice(0, 3);
    if (p.length > 3) s += ') ' + p.slice(3, 6);
    if (p.length > 6) s += '-' + p.slice(6, 8);
    if (p.length > 8) s += '-' + p.slice(8, 10);
    return s;
  };
  /* место в отформатированной строке сразу после k-й цифры номера (код страны не считаем) */
  const caretAt = (s, k) => {
    if (k <= 0) return Math.min(s.length, 4);
    let seen = 0;
    for (let i = 3; i < s.length; i++) if (/\d/.test(s[i]) && ++seen === k) return i + 1;
    return s.length;
  };
  $$('input[type="tel"]').forEach(inp => {
    let prev = '', trunk = false;
    inp.addEventListener('input', e => {
      const raw = inp.value, pos = inp.selectionStart ?? raw.length;
      let n = national(raw);
      const head = raw.slice(0, pos);
      let k = head.replace(/\D/g, '').length - (/^\s*\+7/.test(raw) && head.includes('7') ? 1 : 0);
      if (e.inputType === 'deleteContentBackward' && n === prev && k > 0) {
        /* стёрли скобку, пробел или дефис: убираем и цифру перед ними */
        n = n.slice(0, k - 1) + n.slice(k); k--;
      } else if (!prev && !trunk && e.inputType === 'insertText' && (n[0] === '8' || n[0] === '7')) {
        /* первая набранная 8 — это «восьмёрка» перед номером, а не начало кода */
        n = n.slice(1); k = Math.max(0, k - 1); trunk = true;
      }
      k = Math.min(Math.max(0, k), n.length);
      prev = n;
      inp.value = n ? mask('7' + n) : (/\d/.test(raw) || raw.includes('(') ? '+7 (' : '');
      if (document.activeElement === inp) { const c = caretAt(inp.value, k); inp.setSelectionRange(c, c); }
    });
    inp.addEventListener('focus', () => { if (!inp.value) { inp.value = '+7 ('; prev = ''; trunk = false; } });
    inp.addEventListener('blur', () => { if (!national(inp.value)) { inp.value = ''; prev = ''; trunk = false; } });
    inp.form?.addEventListener('reset', () => { prev = ''; trunk = false; });
  });

  const clearErr = i => { i.removeAttribute('aria-invalid'); i.closest('.invalid')?.classList.remove('invalid'); };
  $$('input, textarea').forEach(i => i.addEventListener('input', () => clearErr(i)));
  $$('input[type="checkbox"]').forEach(i => i.addEventListener('change', () => clearErr(i)));
  /* текст ошибки связан с полем, чтобы его прочитала программа экранного доступа */
  $$('.err').forEach((err, i) => {
    const inp = err.parentElement.querySelector('input, textarea');
    if (!inp) return;
    err.id = err.id || 'err-' + i;
    inp.setAttribute('aria-describedby', err.id);
  });

  /* шаги */
  let step = 1, autoT = 0, tapAt = 0, openedAt = 0, filled = false;
  const legends = steps.map((s, i) => { const l = $('legend', s); l.id = l.id || 'dlg-legend-' + (i + 1); return l.id; });
  const go = n => {
    clearTimeout(autoT);
    step = n;
    steps.forEach(s => { s.hidden = +s.dataset.step !== n; });
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    stepN.textContent = n;
    btnPrev.hidden = n === 1;
    btnNext.hidden = n === 3;
    btnSubmit.hidden = n !== 3;
    dlg.setAttribute('aria-labelledby', legends[n - 1]);
    dlg.scrollTop = 0;
    const s = steps[n - 1], el = s.querySelector('input:checked') || s.querySelector('input, textarea');
    if (el && dlg.open) setTimeout(() => el.focus({ preventScroll: true }), 30);
  };
  btnNext.addEventListener('click', () => go(Math.min(3, step + 1)));
  btnPrev.addEventListener('click', () => go(Math.max(1, step - 1)));
  /* выбор техники мышью или пальцем сразу ведёт дальше; стрелками с клавиатуры — нет */
  form.addEventListener('pointerdown', e => { if (e.target.closest('.eq-opts')) tapAt = performance.now(); });
  form.addEventListener('change', e => {
    filled = true;
    if (e.target.name === 'eq' && step === 1 && performance.now() - tapAt < 800) {
      clearTimeout(autoT);
      autoT = setTimeout(() => { if (step === 1) go(2); }, 260);
    }
  });
  form.addEventListener('input', () => { filled = true; });

  const open = ({ eq, problem } = {}) => {
    /* черновик живёт, пока заявку не отправили: случайно закрытое окно ничего не стирает */
    const draft = done.hidden && filled;
    if (!draft) { form.reset(); filled = false; }
    formPane.hidden = false; done.hidden = true;
    let eqOk = false;
    if (eq) { const r = form.querySelector(`input[name="eq"][value="${CSS.escape(eq)}"]`); if (r) { r.checked = true; eqOk = true; } }
    if (problem) { const r = form.querySelector(`input[name="problem"][value="${CSS.escape(problem)}"]`); if (r) r.checked = true; }
    $$('.invalid', form).forEach(f => f.classList.remove('invalid'));
    $$('[aria-invalid]', form).forEach(f => f.removeAttribute('aria-invalid'));
    if (!dlg.open) { dlg.showModal(); openedAt = performance.now(); }
    lock('dlg', true);
    go(eqOk ? 2 : draft ? step : 1);
  };
  dlg.addEventListener('close', () => { clearTimeout(autoT); lock('dlg', false); });
  /* по подложке закрываем, только если и нажали, и отпустили за краем окна, и не сразу после открытия:
     двойной клик по кнопке или выделение текста мышью окно не закрывают */
  const outside = e => { const r = dlg.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let downOut = false;
  dlg.addEventListener('pointerdown', e => { downOut = e.target === dlg && outside(e); });
  dlg.addEventListener('click', e => {
    if (e.target === dlg && downOut && outside(e) && performance.now() - openedAt > 500) dlg.close();
    downOut = false;
  });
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
      if (n === 'phone') valid = national(inp.value).length === 10;
      else if (inp.type === 'checkbox') valid = inp.checked;
      else valid = inp.value.trim().length > 1;
      inp.closest('.field, .consent').classList.toggle('invalid', !valid);
      if (valid) inp.removeAttribute('aria-invalid'); else inp.setAttribute('aria-invalid', 'true');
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
      name: f.get('name'), phone: mask(digits(f.get('phone'))), address: f.get('address').trim(),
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
    if (!dlg.open) { dlg.showModal(); openedAt = performance.now(); }
    lock('dlg', true);
    showDone(data);
  });

  /* экран «Заявка принята» и сообщение бота */
  let timers = [];
  function showDone(d) {
    timers.forEach(clearTimeout); timers = [];
    let n = 143;
    try { n = (parseInt(localStorage.getItem('strochka-lead'), 10) || 142) + 1; localStorage.setItem('strochka-lead', n); } catch (_) {}
    filled = false;
    const num = String(n).padStart(4, '0'), name = (d.name || '').trim();
    formPane.hidden = true; done.hidden = false;
    dlg.scrollTop = 0;
    const title = $('#done-title');
    title.textContent = `Заявка №${num} принята!`;
    $('#done-text').textContent = `${name ? name + ', м' : 'М'}астер перезвонит в течение 10 минут.`;
    /* фокус на заголовок: программа экранного доступа сразу сообщит, что заявка ушла */
    dlg.setAttribute('aria-labelledby', 'done-title');
    title.tabIndex = -1;
    setTimeout(() => title.focus({ preventScroll: true }), 40);
    const check = $('.done-check', done);
    check.replaceWith(check.cloneNode(true));
    chat.innerHTML = '<div class="tg-typing"><i></i><i></i><i></i></div>';
    status.textContent = 'печатает…';
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    const rows = [
      `🧵 <b>Новая заявка №${num}</b>`,
      `👤 ${esc(name || 'Без имени')}`,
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
