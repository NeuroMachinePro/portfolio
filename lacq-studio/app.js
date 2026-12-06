const $ = selector => document.querySelector(selector);
const looks = [
  {id:'chrome',title:'Киноварь и хром',alt:'Чёрное каре, серебристая подводка и зеркальные ногти на киноварном фоне'},
  {id:'chartreuse',title:'Волны шартреза',alt:'Короткая волнистая укладка с яркими прядями на фоне цвета шартрез'},
  {id:'plum',title:'Сливовый шёлк',alt:'Гладкая укладка платинового оттенка и сливовый макияж на фиолетовом фоне'}
];
const groups = [
  {id:'nails',name:'Маникюр',img:'hands',alt:'Вишнёвое покрытие и серебряные акценты на ногтях',items:[
    ['clean','Маникюр без покрытия','Обработка кутикулы и подбор формы.',1800,50],
    ['gel','Маникюр с гель-лаком','Обработка, форма и однотонное покрытие.',3000,90],
    ['art','Маникюр с дизайном','Покрытие и акцентный дизайн до четырёх ногтей.',3800,120],
    ['extensions','Наращивание ногтей','Моделирование длины и однотонное покрытие.',5400,180]]},
  {id:'feet',name:'Педикюр',img:'pedi',alt:'Розовый педикюр на подиуме малинового цвета',items:[
    ['express','Экспресс-педикюр','Обработка пальцев и форма ногтей.',2300,45],
    ['full','Полный педикюр','Обработка стоп, пальцев и кутикулы.',3200,75],
    ['pedigel','Педикюр с покрытием','Полная обработка и гель-лак.',4100,100]]},
  {id:'hair',name:'Волосы',img:'chartreuse',alt:'Короткая укладка с цветными волнами',wide:true,items:[
    ['style','Укладка','Мытьё, укладка по форме и стайлинг.',2400,60],
    ['cut','Стрижка','Консультация, мытьё, стрижка и укладка.',3600,75],
    ['tint','Тонирование','Подбор оттенка и тонирование до плеч.',5900,120],
    ['colour','Окрашивание в один тон','Окрашивание волос до плеч и укладка.',7400,150]]},
  {id:'face',name:'Брови и макияж',img:'plum',alt:'Сливовые тени и выразительные брови',wide:true,items:[
    ['brows','Архитектура бровей','Подбор формы, коррекция и окрашивание.',1900,45],
    ['lashes','Ламинирование ресниц','Изгиб и окрашивание натуральных ресниц.',3100,75],
    ['makeup','Макияж','Подготовка кожи и макияж под ваш образ.',4500,75]]}
];
const services = new Map(groups.flatMap(g=>g.items.map(([id,name,detail,price,mins])=>[id,{id,name,detail,price,mins,group:g.id}])));
const cash = n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const clock = n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const dateKey=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
const offsetDate=(key,days)=>new Date(Date.parse(key+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
const dateText=(key,opts)=>new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',...opts}).format(new Date(key+'T12:00:00Z'));
const labelDate=key=>dateText(key,{day:'numeric',month:'long'});
const htmlText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sheet=$('#sheet'),flow=$('#flow'),storageKey='lacq.visits.v1';
let draft={}, confirming='';
function readVisits(){
  const data=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(!Array.isArray(data))throw new Error('storage');
  return data.filter(v=>v && services.has(v.service) && Number.isInteger(v.start) && /^\d{4}-\d{2}-\d{2}$/.test(v.day));
}
function available(service,day){
  const now=new Date(Date.now()+10800000).toISOString();
  if(!day||day<now.slice(0,10)||day>offsetDate(now.slice(0,10),60))return [];
  const occupied=readVisits().filter(v=>v.day===day);
  const slots=[];
  for(let n=600;n+service.mins<=1260;n+=30){
    if(day===now.slice(0,10)&&clock(n)<=now.slice(11,16))continue;
    if(!occupied.some(v=>n<v.start+services.get(v.service).mins && n+service.mins>v.start))slots.push(n);
  }
  return slots;
}
function reveal(){
  if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
  const title=$('#dialog-title');title?.focus({preventScroll:true});
}
function heading(title,step=''){return (step?'<div class="stepcount">'+step+'</div>':'')+'<h2 tabindex="-1" id="dialog-title">'+title+'</h2>';}
function begin(group='nails',service='',design=''){
  confirming='';draft={group,service,design,day:dateKey(),start:null,name:''};
  if(service)when(true);else choose();
}
document.querySelectorAll('.book-start').forEach(button=>button.onclick=()=>begin());
$('.close').onclick=()=>sheet.close();sheet.onclick=e=>{if(e.target===sheet)sheet.close();};
function choose(){
  const group=groups.find(g=>g.id===draft.group);
  flow.innerHTML=heading('Выберите процедуру','Запись · 1 из 3')+'<div class="type-tabs" aria-label="Направление">'+groups.map(g=>'<button data-group="'+g.id+'" aria-pressed="'+(g===group)+'">'+g.name+'</button>').join('')+'</div><div>'+group.items.map(([id,name,detail,price,mins])=>'<button class="procedure" data-id="'+id+'"><span><strong>'+name+'</strong><small>'+detail+'</small></span><span class="cost">'+cash(price)+'<small>'+mins+' мин</small></span></button>').join('')+'</div>';
  flow.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{draft.group=b.dataset.group;choose();});
  flow.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{if(draft.service!==b.dataset.id)draft.design='';draft.service=b.dataset.id;draft.start=null;when(true);});reveal();
}
function summary(withDate){
  const s=services.get(draft.service);
  return '<div class="booking-summary"><strong>'+s.name+'</strong><p>'+cash(s.price)+' · '+s.mins+' мин</p>'+(draft.design?'<p>'+htmlText(draft.design)+'</p>':'')+(withDate?'<p>'+labelDate(draft.day)+' · '+clock(draft.start)+'–'+clock(draft.start+s.mins)+' МСК</p>':'')+'</div>';
}
function when(initial=false){
  const service=services.get(draft.service),today=dateKey();
  let slots=[],error='';
  try{
    slots=available(service,draft.day);
    if(initial && !slots.length && draft.day===today){draft.day=offsetDate(today,1);slots=available(service,draft.day);}
  }catch{error='Для демонстрационной записи разрешите хранение данных в браузере.';}
  if(!slots.includes(draft.start))draft.start=null;
  flow.innerHTML=heading('Когда вам удобно?','Запись · 2 из 3')+summary(false)+'<div class="daystrip" aria-label="Ближайшие дни">'+Array.from({length:5},(_,i)=>{const key=offsetDate(today,i);return '<button data-day="'+key+'" aria-pressed="'+(draft.day===key)+'">'+dateText(key,{day:'numeric',month:'short'})+'</button>';}).join('')+'</div><label class="field">Дата визита<input id="day" type="date" min="'+today+'" max="'+offsetDate(today,60)+'" value="'+draft.day+'"></label><p class="time-label">Начало процедуры, МСК</p><div class="times">'+slots.map(n=>'<button data-time="'+n+'" aria-pressed="'+(n===draft.start)+'">'+clock(n)+'</button>').join('')+'</div><p class="alert" role="status">'+(error||(!slots.length?'На этот день свободных окон нет. Выберите другую дату.':''))+'</p><button class="pill ink flow-cta" id="continue" '+(draft.start===null?'disabled':'')+'>Продолжить</button><button class="back" id="back">Изменить процедуру</button>';
  flow.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{draft.day=b.dataset.day;when();});
  $('#day').onchange=e=>{if(e.target.value&&e.target.validity.valid){draft.day=e.target.value;when();}else{$('#continue').disabled=true;flow.querySelector('.times').replaceChildren();flow.querySelector('.alert').textContent='Выберите дату в ближайшие 60 дней.';}};
  flow.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{draft.start=Number(b.dataset.time);flow.querySelectorAll('[data-time]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));$('#continue').disabled=false;});
  $('#continue').onclick=confirmVisit;$('#back').onclick=choose;reveal();
}
function confirmVisit(){
  flow.innerHTML=heading('Ваш визит','Запись · 3 из 3')+summary(true)+'<form id="confirm"><label class="field">Как к вам обращаться?<input name="name" autocomplete="given-name" maxlength="60" required placeholder="Имя"></label><p class="quiet">Это портфолио-демо. Талон сохранится в вашем браузере.</p><p class="alert" role="status"></p><button class="pill ink flow-cta">Сохранить запись</button></form><button class="back" id="back">Изменить дату и время</button>';
  const form=$('#confirm');form.elements.name.value=draft.name;
  form.elements.name.oninput=e=>{draft.name=e.target.value;e.target.setCustomValidity('');};
  form.onsubmit=async e=>{
    e.preventDefault();const name=draft.name.trim();
    if(!name){form.elements.name.setCustomValidity('Введите имя.');form.elements.name.reportValidity();return;}
    const commit=()=>{
      if(!available(services.get(draft.service),draft.day).includes(draft.start)){when();flow.querySelector('.alert').textContent='Это время уже занято. Выберите свободное окно.';return;}
      const visit={id:crypto.randomUUID(),service:draft.service,day:draft.day,start:draft.start,name,design:draft.design};
      localStorage.setItem(storageKey,JSON.stringify([...readVisits(),visit]));tickets(visit.id);
    };
    form.querySelector('button').disabled=true;
    try{if(navigator.locks)await navigator.locks.request(storageKey,commit);else commit();}
    catch{form.querySelector('.alert').textContent='Не удалось сохранить талон. Проверьте доступ к хранилищу браузера.';form.querySelector('button').disabled=false;}
  };
  $('#back').onclick=()=>when();reveal();
}
function tickets(id=''){
  let visits;
  try{visits=readVisits().filter(v=>!id||v.id===id).sort((a,b)=>a.day.localeCompare(b.day)||a.start-b.start);}
  catch{flow.innerHTML=heading('Мои записи')+'<p>Хранилище браузера недоступно.</p>';reveal();return;}
  flow.innerHTML=heading(id?'Талон сохранён':'Мои записи')+'<p class="quiet">'+(visits.length?'Демонстрационные визиты на этом устройстве.':'На этом устройстве пока нет записей.')+'</p>'+visits.map(v=>{const s=services.get(v.service);return '<article class="ticket '+(id?'accent':'')+'"><strong>'+s.name+'</strong><p>'+htmlText(v.name)+' · '+labelDate(v.day)+' · '+clock(v.start)+' МСК</p>'+(v.design?'<p>'+htmlText(v.design)+'</p>':'')+'<div class="total"><span>'+s.mins+' мин</span><b>'+cash(s.price)+'</b></div>'+(!id?'<button class="under" data-cancel="'+htmlText(v.id)+'">'+(confirming===v.id?'Подтвердить отмену':'Отменить визит')+'</button>':'')+'</article>';}).join('')+'<p class="alert" role="status"></p><button class="pill ink flow-cta" id="finish">'+(id?'Готово':'Выбрать процедуру')+'</button>';
  flow.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=async()=>{const key=b.dataset.cancel;if(confirming!==key){confirming=key;tickets();return;}
    try{const remove=()=>localStorage.setItem(storageKey,JSON.stringify(readVisits().filter(v=>v.id!==key)));if(navigator.locks)await navigator.locks.request(storageKey,remove);else remove();confirming='';tickets();}catch{flow.querySelector('.alert').textContent='Не удалось отменить визит. Попробуйте ещё раз.';}
  });
  $('#finish').onclick=()=>id?sheet.close():begin();reveal();
}
document.querySelectorAll('.visits-link').forEach(b=>b.onclick=()=>{confirming='';tickets();});
