(() => {
  const routes = {
    walk: {
      title: 'Пешком · 5 минут',
      directions: 'От станции «Шёлковая» идите по переулку до дома 8. Сверните в арку и пройдите во двор. Синяя дверь будет справа.',
      map: 'Схема пешего пути от станции «Шёлковая» до входа в LACQ'
    },
    taxi: {
      title: 'От места высадки · 1 минута',
      directions: 'Точка высадки — у дальней арки дома 8 со стороны Шёлкового переулка. Пройдите через арку во двор, затем налево к синей двери.',
      map: 'Схема пути от места высадки такси через дальнюю арку к синей двери LACQ'
    }
  };
  const print = document.querySelector('.route-print');
  const switches = document.querySelectorAll('.route-switch button');
  for (const button of switches) {
    button.addEventListener('click', () => {
      const mode = button.dataset.way;
      print.dataset.route = mode;
      document.getElementById('route-title').textContent = routes[mode].map;
      document.getElementById('route-duration').textContent = routes[mode].title;
      document.getElementById('route-steps').textContent = routes[mode].directions;
      switches.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    });
  }

  const goals = {
    nails: [
      ['clean', 'Только форма и уход', 'Если есть старое покрытие, уточните при визите, понадобится ли дополнительное время на снятие.'],
      ['gel', 'Однотонное покрытие', 'Можно заранее выбрать оттенок в палитре студии и показать мастеру при визите.'],
      ['art', 'Рисунок или хром', 'Сохраните один-два референса. С мастером вы решите, какие детали подойдут вашей длине.'],
      ['extensions', 'Добавить длину', 'Возьмите референс длины и формы. Примерьте длину с учётом того, как привыкли работать руками.']
    ],
    feet: [
      ['express', 'Привести в порядок пальцы', 'Этот вариант подходит, если нужна обработка пальцев и форма ногтей. Уход за стопами входит в полный педикюр.'],
      ['full', 'Добавить уход за стопами', 'При записи заложите время на всю процедуру. В неё входят обработка стоп, пальцев и кутикулы.'],
      ['pedigel', 'Сделать педикюр с цветом', 'Сохраните понравившийся оттенок. Если на ногтях уже есть покрытие, скажите об этом перед началом.']
    ],
    hair: [
      ['cut', 'Изменить длину или форму', 'Приготовьте фото стрижки и подумайте, сколько времени готовы тратить на укладку утром.'],
      ['style', 'Собраться на событие', 'Покажите фото желаемой укладки. Если планируете надеть украшения для волос, захватите их с собой.'],
      ['tint', 'Освежить оттенок', 'Сфотографируйте текущий цвет при дневном свете. Перед процедурой мастер уточнит историю окрашиваний.'],
      ['colour', 'Получить ровный цвет', 'Сохраните пример оттенка и расскажите мастеру о предыдущих окрашиваниях. Цена в каталоге указана для длины до плеч.']
    ],
    face: [
      ['brows', 'Подчеркнуть форму бровей', 'Сохраните фото привычного макияжа, чтобы обсудить густоту, форму и насыщенность цвета.'],
      ['lashes', 'Подчеркнуть изгиб ресниц', 'Придите без туши, чтобы мастер мог оценить естественную длину и направление ресниц.'],
      ['makeup', 'Подобрать макияж к образу', 'Возьмите фото наряда и один референс макияжа. Они помогут выбрать оттенки и интенсивность.']
    ]
  };
  const consultStart = document.getElementById('start-consult');
  function option(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'consult-option';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }
  function showOptions(title, step, items, backAction) {
    flow.innerHTML = heading(title, 'Онлайн-консультация · ' + step + ' из 2');
    const choices = document.createElement('div');
    choices.className = 'consult-options';
    choices.append(...items);
    flow.append(choices);
    if (backAction) {
      const back = option('Изменить направление', backAction);
      back.className = 'back';
      flow.append(back);
    } else {
      const note = document.createElement('p');
      note.className = 'consult-hint';
      note.textContent = 'Автоматический подбор по каталогу LACQ.';
      flow.append(note);
    }
    reveal();
  }
  function askArea() {
    showOptions('Что вас интересует?', 1, groups.map(group =>
      option(group.name, () => askGoal(group))));
  }
  function askGoal(group) {
    showOptions('Какого результата хотите?', 2, goals[group.id].map(([id, label, tip]) =>
      option(label, () => recommend(id, tip, group))), askArea);
  }
  function recommend(id, tip, group) {
    const service = services.get(id);
    flow.innerHTML = heading(service.name, 'Результат консультации') +
      '<p class="consult-detail"></p><p class="consult-price"></p>' +
      '<aside class="consult-prep"><h3>Перед визитом</h3><p></p></aside>';
    flow.querySelector('.consult-detail').textContent = service.detail;
    flow.querySelector('.consult-price').textContent = cash(service.price) + ' · ' + service.mins + ' мин';
    flow.querySelector('.consult-prep p').textContent = tip;
    const book = option('Выбрать время', () => begin(group.id, id));
    book.className = 'pill ink flow-cta';
    const again = option('Изменить ответы', () => askGoal(group));
    again.className = 'back';
    flow.append(book, again);
    reveal();
  }
  consultStart.addEventListener('click', askArea);
})();
