const services = [
  { id: 'diagnostic', name: 'Компьютерная диагностика', group: 'Диагностика', price: 2500, minutes: 60, items: ['Считывание кодов ошибок', 'Проверка текущих параметров', 'Отчёт с рекомендациями мастера'] },
  { id: 'maintenance', name: 'Техническое обслуживание', group: 'Обслуживание', price: 4500, minutes: 120, items: ['Замена моторного масла и фильтра', 'Проверка уровней технических жидкостей', 'Осмотр приводных ремней и патрубков'] },
  { id: 'brakes', name: 'Тормозная система', group: 'Ремонт', price: 3200, minutes: 90, items: ['Замер толщины дисков и колодок', 'Проверка суппортов и магистралей', 'Замена изношенных деталей по согласованию'] },
  { id: 'suspension', name: 'Ремонт подвески', group: 'Ремонт', price: 3500, minutes: 120, items: ['Осмотр амортизаторов и опор', 'Проверка люфтов на подъёмнике', 'Замена неисправных элементов'] },
  { id: 'wheels', name: 'Шиномонтаж', group: 'Обслуживание', price: 4000, minutes: 60, items: ['Демонтаж и установка шин', 'Балансировка четырёх колёс', 'Проверка давления и вентилей'] },
  { id: 'electrics', name: 'Диагностика электрики', group: 'Диагностика', price: 2800, minutes: 90, items: ['Тест аккумулятора под нагрузкой', 'Проверка напряжения генератора', 'Поиск утечек тока'] }
];
const $ = selector => document.querySelector(selector);
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const shortDate = date => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
const minuteLabel = value => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
const serviceById = id => services.find(service => service.id === id);
const calendar = '<svg aria-hidden="true"><use href="#calendar"/></svg>';
const booking = $('#booking');

const content = $('#booking-content');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selected = services[0];
let category = 'Все';

function showService(service, animate = true) {
  selected = service;
  const number = String(services.indexOf(service) + 1).padStart(2, '0');
  const screen = $('#service-screen');
  $('#part-image').src = 'assets/' + service.id + '.jpg';
  $('.part-code').textContent = 'МБ / ' + number;
  $('.service-group').textContent = service.group;
  $('#service-name').textContent = service.name;
  $('#service-price').textContent = 'от ' + money(service.price);
  $('#service-duration').textContent = service.minutes + ' мин · работа';
  $('#service-jobs').replaceChildren(...service.items.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  document.querySelectorAll('[data-service]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.service === service.id)));
  if (animate) {
    screen.classList.remove('change');
    void screen.offsetWidth;
    screen.classList.add('change');
  }
}
function drawServices() {
  const matching = services.filter(service => category === 'Все' || service.group === category);
  $('#service-list').innerHTML = matching.map(service => {
    const number = String(services.indexOf(service) + 1).padStart(2, '0');
    return '<button class="service-row" aria-controls="service-screen" data-service="' + service.id + '"><span class="card-code">' + number + '</span><span class="row-name">' + service.name + '</span><span class="row-symbol" aria-hidden="true">+</span></button>';
  }).join('');
  showService(matching.includes(selected) ? selected : matching[0], false);
}
$('.filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  category = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  drawServices();
});
$('#service-list').addEventListener('click', event => {
  const button = event.target.closest('[data-service]');
  if (!button) return;
  showService(serviceById(button.dataset.service));
  if (matchMedia('(max-width:740px)').matches) $('#service-screen').scrollIntoView({block:'nearest',behavior:reduceMotion.matches ? 'instant' : 'smooth'});
});
$('#book-selected').onclick = () => showBooking(selected.id);
$('.close').onclick = () => booking.close();
booking.addEventListener('click', event => { if (event.target === booking) booking.close(); });

const slide = $('#scan-input');
let sweep = 0;
function renderScan(value) {
  const position = Math.round(value);
  slide.value = position;
  slide.setAttribute('aria-valuetext', 'Кузов ' + position + ' процентов, рентген ' + (100 - position) + ' процентов');
  $('#vehicle').style.setProperty('--cut', position + '%');
  $('#vehicle').classList.toggle('photo-only', position === 100 || position === 0);
  $('#mode-photo').setAttribute('aria-pressed', String(position === 100));
  $('#mode-scan').setAttribute('aria-pressed', String(position < 100));
}
function moveScan(end) {
  cancelAnimationFrame(sweep);
  if (reduceMotion.matches) { renderScan(end); return; }
  const start = Number(slide.value);
  const started = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - started) / 750);
    renderScan(start + (end - start) * (1 - (1 - t) ** 3));
    if (t < 1) sweep = requestAnimationFrame(frame);
  }
  sweep = requestAnimationFrame(frame);
}
slide.addEventListener('input', () => { cancelAnimationFrame(sweep); renderScan(Number(slide.value)); });
$('#mode-photo').onclick = () => moveScan(100);
$('#mode-scan').onclick = () => moveScan(Number(slide.value) === 0 ? 76 : 0);
renderScan(76);
const names = ['Диагностика', 'Обслуживание', 'Тормозные системы', 'Подвеска', 'Шиномонтаж', 'Автоэлектрика'];
const strip = '<div class="ticker-group">' + names.map(name => '<span>' + name + '</span>').join('') + '</div>';
$('.ticker-track').innerHTML = strip + strip;
document.querySelectorAll('.stages details').forEach(stage => {
  stage.addEventListener('toggle', () => {
    if (stage.open) document.querySelectorAll('.stages details').forEach(other => { if (other !== stage) other.open = false; });
  });
});
const photo = $('.work-photo');
let queued = false;
addEventListener('scroll', () => {
  if (queued || reduceMotion.matches) return;
  queued = true;
  requestAnimationFrame(() => {
    const rect = photo.getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) photo.style.setProperty('--depth', Math.round((.5 - (rect.top + rect.height / 2) / innerHeight) * 15) + 'px');
    queued = false;
  });
}, {passive:true});
drawServices();
const storageKey = 'motor-bureau.visits.v1';
function readVisits() {
  const visits = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (!Array.isArray(visits)) throw new Error('storage');
  return visits.filter(visit => visit && serviceById(visit.service) && /^\d{4}-\d{2}-\d{2}$/.test(visit.date) && Number.isInteger(visit.start));
}
function moscowNow() {
  return new Date(Date.now() + 3 * 3600000).toISOString();
}
function slotOptions(service, date, visits) {
  const now = moscowNow();
  const slots = [];
  if (!date || date < now.slice(0, 10)) return slots;
  for (let start = 540; start + service.minutes <= 1200; start += 30) {
    if (date === now.slice(0,10) && minuteLabel(start) <= now.slice(11,16)) continue;
    const overlaps = visits.some(visit => visit.date === date && start < visit.start + serviceById(visit.service).minutes && start + service.minutes > visit.start);
    if (!overlaps) slots.push(start);
  }
  return slots;
}
function showBooking(id = services[0].id) {
  $('#booking-title').textContent = 'Запись на сервис';
  const today = moscowNow().slice(0,10);
  const endDate = new Date(Date.now() + 3 * 3600000 + 60 * 86400000).toISOString().slice(0,10);
  content.innerHTML = `<form id="visit-form"><div class="steps-indicator" aria-hidden="true"><i class="on"></i><i id="progress-two"></i></div><p class="step-title" id="step-title">01 / Выберите визит</p>
    <div id="visit-step"><label class="field">Услуга<select name="service">${services.map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('')}</select></label>
    <div class="date-shortcuts" aria-label="Ближайшие дни"></div>
    <div class="field-row"><label class="field">Дата визита<input type="date" name="date" required min="${today}" max="${endDate}" value="${today}"></label>
    <label class="field">Время, МСК<select name="time" required></select></label></div><p class="info-tag" id="estimate"></p></div>
    <div id="car-step" hidden><div class="ticket"><strong id="summary-service"></strong><p id="summary-time"></p></div><label class="field">Ваш автомобиль<input name="car" maxlength="70" required disabled placeholder="Марка и модель" autocomplete="off"></label>
    <button class="form-back" type="button" id="go-back">Изменить время или услугу</button></div>
    <p class="small-note" style="margin-top:12px">Демонстрационная запись сохраняется на этом устройстве. Время московское.</p>
    <p class="form-error" id="form-error" role="status"></p><button class="cta" type="submit" id="next-step">Продолжить</button></form>`;
  if (!booking.open) booking.showModal();
  const form = $('#visit-form');
  const fields = form.elements;
  fields.service.value = id;
  let carStep = false;
  const shortcuts = $('.date-shortcuts');
  for (let day = 0; day < 5; day++) {
    const date = new Date(Date.parse(today + 'T12:00:00Z') + day * 86400000);
    const value = date.toISOString().slice(0,10);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.day = value;
    button.textContent = new Intl.DateTimeFormat('ru-RU', {weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(date);
    button.onclick = () => { fields.date.value = value; refresh(); };
    shortcuts.append(button);
  }
  function changeStep(next) {
    carStep = next;
    $('#visit-step').hidden = next;
    $('#car-step').hidden = !next;
    fields.car.disabled = !next;
    $('#progress-two').classList.toggle('on', next);
    $('#step-title').textContent = next ? '02 / Ваш автомобиль' : '01 / Выберите визит';
    $('#next-step').innerHTML = next ? calendar + 'Подтвердить запись' : 'Продолжить';
    if (next) {
      $('#summary-service').textContent = serviceById(fields.service.value).name;
      $('#summary-time').textContent = shortDate(fields.date.value) + ' · ' + minuteLabel(Number(fields.time.value)) + ' МСК';
      fields.car.focus();
    } else { refresh(); fields.service.focus(); }
  }
  $('#go-back').onclick = () => changeStep(false);
  function refresh(initial = false) {
    const service = serviceById(fields.service.value);
    $('#estimate').textContent = 'от ' + money(service.price) + ' · ' + service.minutes + ' мин';
    try {
      const visits = readVisits();
      let slots = slotOptions(service, fields.date.value, visits);
      if (initial && !slots.length) {
        const nextDay = new Date(new Date(today + 'T12:00:00Z').valueOf() + 86400000);
        fields.date.value = nextDay.toISOString().slice(0,10);
        slots = slotOptions(service, fields.date.value, visits);
      }
      shortcuts.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.day === fields.date.value)));
      fields.time.innerHTML = slots.map(start => '<option value="' + start + '">' + minuteLabel(start) + '</option>').join('') || '<option value="">Нет окон</option>';
      form.querySelector('[type=submit]').disabled = !slots.length;
      $('#form-error').textContent = slots.length ? '' : 'Выберите другой день для визита.';
    } catch { $('#form-error').textContent = 'Для записи разрешите локальное хранение данных в браузере.'; form.querySelector('[type=submit]').disabled = true; }
  }
  fields.service.onchange = fields.date.onchange = () => refresh();
  fields.car.oninput = () => fields.car.setCustomValidity('');
  refresh(true);
  form.onsubmit = async event => {
    event.preventDefault();
    if (!carStep) { changeStep(true); return; }
    if (!fields.car.value.trim()) { fields.car.setCustomValidity('Введите марку и модель.'); fields.car.reportValidity(); return; }
    const save = () => {
      const service = serviceById(fields.service.value);
      const visits = readVisits();
      const start = Number(fields.time.value);
      if (!slotOptions(service, fields.date.value, visits).includes(start)) { changeStep(false); $('#form-error').textContent = 'Это время уже занято. Выберите другое окно.'; return; }
      const visit = { id: crypto.randomUUID(), service: service.id, date: fields.date.value, start, car: fields.car.value.trim() };
      localStorage.setItem(storageKey, JSON.stringify([...visits, visit]));
      showTickets(visit.id);
    };
    try { if (navigator.locks) await navigator.locks.request(storageKey, save); else save(); }
    catch { $('#form-error').textContent = 'Не удалось сохранить запись. Проверьте доступ к хранилищу браузера.'; }
  };
}
function showTickets(newId) {
  if (!booking.open) booking.showModal();
  $('#booking-title').textContent = newId ? 'Вы записаны' : 'Мои записи';
  content.replaceChildren();
  let visits;
  try { visits = readVisits().sort((a,b) => a.date.localeCompare(b.date) || a.start - b.start); }
  catch { content.textContent = 'Хранилище записей недоступно.'; return; }
  const visible = newId ? visits.filter(v => v.id === newId) : visits;
  const note = document.createElement('p');
  note.className = 'small-note';
  note.textContent = visible.length ? 'Демонстрационный талон · сохранён на этом устройстве' : 'На этом устройстве пока нет записей.';
  content.append(note);
  for (const visit of visible) {
    const ticket = document.createElement('div');
    ticket.className = 'ticket';
    const name = document.createElement('strong');
    const info = document.createElement('p');
    const car = document.createElement('p');
    name.textContent = serviceById(visit.service).name;
    info.textContent = shortDate(visit.date) + ' · ' + minuteLabel(visit.start) + ' МСК';
    car.textContent = visit.car;
    ticket.append(name, info, car);
    if (!newId) {
      const cancel = document.createElement('button');
      cancel.className = 'cancel';
      cancel.textContent = 'Отменить запись';
      cancel.onclick = async () => {
        if (cancel.dataset.confirm !== 'yes') { cancel.dataset.confirm = 'yes'; cancel.textContent = 'Подтвердить отмену'; return; }
        const remove = () => localStorage.setItem(storageKey, JSON.stringify(readVisits().filter(v => v.id !== visit.id)));
        try { if (navigator.locks) await navigator.locks.request(storageKey, remove); else remove(); showTickets(); }
        catch { cancel.textContent = 'Ошибка сохранения. Повторить'; }
      };
      ticket.append(cancel);
    }
    content.append(ticket);
  }
  const button = document.createElement('button');
  button.className = 'cta';
  button.textContent = newId ? 'Готово' : 'Записаться на сервис';
  button.onclick = () => newId ? booking.close() : showBooking();
  content.append(button);
  button.focus({preventScroll:true});
}
document.querySelectorAll('[data-book]').forEach(button => button.onclick = () => showBooking());
$('#my-bookings').onclick = () => showTickets();
