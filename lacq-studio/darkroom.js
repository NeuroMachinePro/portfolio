(() => {
  const panel = document.getElementById('darkroom');
  const paper = document.getElementById('optical-print');
  const brush = paper.getContext('2d', {alpha: false});
  const first = document.getElementById('negative-a');
  const second = document.getElementById('negative-b');
  const slider = document.getElementById('prism-position');
  const readout = document.getElementById('glass-readout');
  const status = document.getElementById('print-status');
  const save = document.getElementById('print-download');
  const layers = new Map();
  const width = paper.width, height = paper.height;
  let frames = null, loadId = 0, count = 19, value = 0.55, target = value;
  let frameId = 0, lastTime = 0, contact = null, showedIntro = false;

  for (const [index, look] of looks.entries()) {
    first.add(new Option(look.title, String(index)));
    second.add(new Option(look.title, String(index)));
  }
  second.value = '2';

  function loadLayer(index) {
    if (layers.has(index)) return layers.get(index);
    const task = (async () => {
      const photo = new Image();
      photo.src = 'assets/' + looks[index].id + '.webp';
      await photo.decode();
      const layer = document.createElement('canvas');
      layer.width = width;
      layer.height = height;
      const scale = Math.max(width / photo.width, height / photo.height);
      const cropWidth = width / scale, cropHeight = height / scale;
      layer.getContext('2d').drawImage(photo, (photo.width - cropWidth) * 0.91,
        (photo.height - cropHeight) * 0.45, cropWidth, cropHeight, 0, 0, width, height);
      return layer;
    })().catch(error => { layers.delete(index); throw error; });
    layers.set(index, task);
    return task;
  }

  async function prepare() {
    const id = ++loadId;
    save.disabled = true;
    const a = Number(first.value), b = Number(second.value);
    const pair = looks[a].title + ' / ' + looks[b].title;
    try {
      const prepared = await Promise.all([loadLayer(a), loadLayer(b)]);
      if (id !== loadId) return;
      frames = prepared;
      document.getElementById('print-pair').textContent = pair;
      paper.setAttribute('aria-label', 'Оптический постер. ' + pair);
      if (!showedIntro) {
        showedIntro = true;
        if (!motion.matches) value = 0.31;
      }
      save.disabled = false;
      status.textContent = '';
      draw(value);
      wakePrint();
    } catch (error) {
      if (id !== loadId) return;
      status.classList.remove('sr');
      status.textContent = 'Не удалось загрузить фото. Выберите кадр ещё раз.';
    }
  }

  function draw(position) {
    if (!frames) return;
    const [a, b] = frames;
    const band = width * 0.43;
    const middle = (width + band) * position - band * 0.5;
    const start = middle - band / 2, end = middle + band / 2;
    const step = band / count;
    brush.globalAlpha = 1;
    brush.drawImage(a, 0, 0);
    if (end < width) {
      const x = Math.max(0, Math.floor(end));
      if (x < width) brush.drawImage(b, x, 0, width - x, height, x, 0, width - x, height);
    }
    // A fluted lens displaces the photograph sideways within each rib.
    // The local surface angle also changes how much of the second exposure is visible.
    for (let x = Math.max(0, Math.floor(start)); x < Math.min(width, end); x += 2) {
      const t = (x - start) / band;
      const phase = ((x - start) % step) / step;
      const curve = Math.sin((phase - 0.5) * Math.PI);
      const strength = Math.sin(Math.max(0, Math.min(1, t)) * Math.PI);
      const displacement = curve * step * 0.68 * strength;
      const mix = Math.max(0, Math.min(1, t + curve * strength * 0.64));
      const sourceA = Math.min(width - 2, Math.max(0, x + displacement));
      const sourceB = Math.min(width - 2, Math.max(0, x - displacement));
      brush.globalAlpha = 1;
      brush.drawImage(a, sourceA, 0, 2, height, x, 0, 2, height);
      brush.globalAlpha = mix;
      brush.drawImage(b, sourceB, 0, 2, height, x, 0, 2, height);
      brush.globalAlpha = Math.pow(Math.max(0, 1 - phase * 3.8), 3) * strength * 0.41;
      brush.fillStyle = '#e5f5ff';
      brush.fillRect(x, 0, 2, height);
    }
    brush.globalAlpha = 1;
    brush.fillStyle = '#fff9ed';
    brush.save();
    brush.shadowColor = '#1b142944';
    brush.shadowBlur = 10;
    brush.font = 'italic 104px Editorial,Georgia,serif';
    brush.fillText('Lacq.', 32, height - 31);
    brush.restore();
  }

  function animate(now) {
    frameId = 0;
    if (panel.hidden || document.hidden || !frames) return;
    const elapsed = Math.min(60, Math.max(1, now - lastTime));
    lastTime = now;
    const distance = target - value;
    value = motion.matches || Math.abs(distance) < 0.001 ? target :
      value + distance * (1 - Math.exp(-elapsed / 88));
    draw(value);
    if (value !== target) frameId = requestAnimationFrame(animate);
  }
  function wakePrint() {
    if (frameId || panel.hidden || document.hidden || !frames) return;
    lastTime = performance.now() - 16;
    frameId = requestAnimationFrame(animate);
  }
  function position(percent) {
    const bounded = Math.max(0, Math.min(100, Math.round(percent)));
    slider.value = String(bounded);
    readout.value = bounded + '%';
    target = bounded / 100;
    wakePrint();
  }
  function moveGlass(event) {
    const rect = paper.getBoundingClientRect();
    position((event.clientX - rect.left) / rect.width * 100);
  }
  paper.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary) return;
    contact = event.pointerId;
    paper.setPointerCapture(contact);
    moveGlass(event);
  };
  paper.onpointermove = event => { if (event.pointerId === contact) moveGlass(event); };
  paper.onlostpointercapture = () => { contact = null; };
  slider.oninput = () => position(Number(slider.value));
  for (const field of [first, second]) {
    let previous = field.value;
    field.addEventListener('focus', () => { previous = field.value; });
    field.onchange = () => {
      const other = field === first ? second : first;
      if (other.value === field.value) other.value = previous;
      previous = field.value;
      prepare();
    };
  }
  panel.querySelectorAll('[data-rib]').forEach(button => {
    button.onclick = () => {
      count = Number(button.dataset.rib);
      panel.querySelectorAll('[data-rib]').forEach(item =>
        item.setAttribute('aria-pressed', String(item === button)));
      wakePrint();
    };
  });
  save.onclick = async () => {
    if (!frames) return;
    await document.fonts.ready;
    value = target;
    draw(value);
    const print = document.createElement('canvas');
    print.width = width + 40;
    print.height = height + 100;
    const ink = print.getContext('2d');
    ink.fillStyle = '#fff9ed';
    ink.fillRect(0, 0, print.width, print.height);
    ink.drawImage(paper, 20, 20);
    ink.fillStyle = '#27273e';
    ink.font = '23px Body,Arial,sans-serif';
    ink.fillText(document.getElementById('print-pair').textContent, 23, height + 65, width - 210);
    ink.textAlign = 'right';
    ink.font = '16px monospace';
    ink.fillText('Фотолаб LACQ', width + 16, height + 64);
    print.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'lacq-optical-' + looks[Number(first.value)].id + '-' + looks[Number(second.value)].id + '.png';
      link.click();
      status.textContent = 'Постер готов к скачиванию.';
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
  };
  new MutationObserver(() => { if (!panel.hidden) prepare(); })
    .observe(panel, {attributes: true, attributeFilter: ['hidden']});
  document.addEventListener('visibilitychange', wakePrint);
  document.fonts.ready.then(wakePrint);
  if (!panel.hidden) prepare();
})();
