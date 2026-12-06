const parts = {
  disc: ['Тормозной диск','Колодки зажимают рабочие поверхности диска. Каналы между ними помогают отводить тепло.'],
  caliper: ['Суппорт','Поршни суппорта прижимают колодки к диску. При осмотре проверяют их подвижность и герметичность уплотнений.'],
  pads: ['Тормозные колодки','Фрикционные накладки создают тормозное усилие. Неравномерный износ может указывать на проблему с направляющими или поршнями.'],
  hub: ['Ступица','Ступица соединяет колесо с подвеской. Перед установкой диска проверяют люфт и очищают привалочную поверхность.']
};
const modelState = {part:'disc',spread:.42,spin:false,wire:false};
let model = null;
const partName = document.createElement('span');
partName.className = 'part-pointer';
partName.setAttribute('aria-hidden','true');
const wire = document.createElement('button');
wire.id = 'wire'; wire.textContent = 'Сетка'; wire.setAttribute('aria-pressed','false');
$('.viewport-controls').prepend(wire);
function selectPart(id) {
  modelState.part = id;
  $('#part-title').textContent = parts[id][0];
  $('#part-description').textContent = parts[id][1];
  partName.textContent = parts[id][0];
  document.querySelectorAll('[data-part]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.part === id)));
  model?.update();
}
$('.part-buttons').onclick = event => {
  const button = event.target.closest('[data-part]');
  if (button) selectPart(button.dataset.part);
};
$('#explode').oninput = event => {
  modelState.spread = Number(event.target.value) / 100;
  $('#explode-value').value = event.target.value + '%';
  model?.update();
};
$('#rotate').onclick = () => {
  modelState.spin = !modelState.spin;
  $('#rotate').setAttribute('aria-pressed',String(modelState.spin));
  model?.update();
};
wire.onclick = () => {
  modelState.wire = !modelState.wire;
  wire.setAttribute('aria-pressed',String(modelState.wire));
  model?.update();
};
$('#reset-view').onclick = () => {
  modelState.spin = false; modelState.wire = false; modelState.spread = .42;
  $('#rotate').setAttribute('aria-pressed','false'); wire.setAttribute('aria-pressed','false');
  $('#explode').value = 42; $('#explode-value').value = '42%';
  selectPart('disc'); model?.reset();
};
$('#brake-visit').onclick = () => showBooking('brakes');
selectPart('disc');
function loadLocalScript(src) {
  return new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = src; script.onload = resolve; script.onerror = reject; document.head.append(script);
  });
}
async function loadModel() {
  try {
    await loadLocalScript('vendor/three.min.js');
    await loadLocalScript('brake-lab.js');
    model = createBrakeLab($('#model-view'),modelState,selectPart,partName);
    model.update();
  } catch {
    $('.model-room').classList.add('still-view');
    $('.room-label').textContent = 'Схема тормозного механизма';
    $('.viewport-controls').hidden = true; $('.explosion').hidden = true;
  }
}
const loadObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) { loadObserver.disconnect(); loadModel(); }
}, {rootMargin:'500px'});
loadObserver.observe($('#lab'));
const scanLevel = $('#scan-level');
const scanObserver = new MutationObserver(() => { scanLevel.value = (100 - Number(slide.value)) + '%'; });
scanObserver.observe(slide,{attributes:true,attributeFilter:['aria-valuetext']});
const issues = [
  ['Загорелся Check Engine','diagnostic','Начните со считывания кодов и проверки параметров. Мастер сопоставит их с тем, когда появилась индикация.'],
  ['Слышен стук на неровностях','suspension','Осмотр на подъёмнике поможет проверить шарниры, опоры и крепления подвески.'],
  ['Вибрация при торможении','brakes','Мастер проверит диски, колодки и работу суппортов.'],
  ['Автомобиль плохо запускается','electrics','Начнём с проверки аккумулятора, напряжения зарядки и цепи запуска.'],
  ['Подошёл срок обслуживания','maintenance','Сверим пробег и историю работ с регламентом вашего автомобиля.'],
  ['Нужно сменить шины','wheels','Подберём окно для смены комплекта и балансировки колёс.']
];
function selectSymptom(index) {
  const [,id,explanation] = issues[index];
  const service = serviceById(id);
  document.querySelectorAll('[data-issue]').forEach(btn => btn.setAttribute('aria-pressed',String(Number(btn.dataset.issue) === index)));
  const result = $('#guide-result');
  result.replaceChildren();
  const heading = document.createElement('h3'); heading.textContent = service.name;
  const paragraph = document.createElement('p'); paragraph.textContent = explanation;
  const action = document.createElement('button'); action.className = 'cta'; action.textContent = 'Выбрать время · от ' + money(service.price);
  action.onclick = () => { $('#guide').close(); showBooking(id); };
  result.append(heading,paragraph,action);
}
issues.forEach(([label],index) => {
  const button = document.createElement('button'); button.type = 'button'; button.dataset.issue = index;
  button.textContent = label; button.setAttribute('aria-pressed','false'); button.onclick = () => selectSymptom(index);
  $('#symptoms').append(button);
});
$('#open-symptoms').onclick = () => { selectSymptom(0); $('#guide').showModal(); };
for (const modal of [$('#guide'),$('#report')]) {
  modal.querySelector('.close').onclick = () => modal.close();
  modal.onclick = event => { if (event.target === modal) modal.close(); };
}
document.querySelectorAll('.report-open').forEach(button => button.onclick = () => $('#report').showModal());
$('#faq-bookings').onclick = () => showTickets();
const menuToggle = $('.nav-toggle');
function setMenu(open) {
  $('.topbar').classList.toggle('menu-open',open);
  menuToggle.setAttribute('aria-expanded',String(open));
  menuToggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
}
menuToggle.onclick = () => setMenu(menuToggle.getAttribute('aria-expanded')!=='true');
$('#page-nav').onclick = () => setMenu(false);
$('.nav-book').addEventListener('click',()=>setMenu(false));
document.addEventListener('keydown',event=>{if(event.key==='Escape')setMenu(false);});
let progressQueued=false;
function pageProgress() {
  progressQueued=false;
  const max=document.documentElement.scrollHeight-innerHeight;
  document.documentElement.style.setProperty('--reading',String(max>0?Math.max(0,Math.min(1,scrollY/max)):0));
}
addEventListener('scroll',()=>{if(!progressQueued){progressQueued=true;requestAnimationFrame(pageProgress);}},{passive:true});
pageProgress();
