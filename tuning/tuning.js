(function () {
  'use strict';
  const $ = (key) => document.getElementById(key);
  const input = new URLSearchParams(location.search);
  const path = '../assets/tuning/';
  const models = {
    m5: ['BMW M5', 'G90', 'седан BMW M5 G90'],
    gt3: ['Porsche 911 GT3', '992.1', 'Porsche 911 GT3 поколения 992.1'],
    r35: ['Nissan GT-R', 'R35 · 2017', 'Nissan GT-R R35 2017 года'],
    f458: ['Ferrari 458 Italia', 'F142', 'Ferrari 458 Italia'],
    rv: ['Lamborghini Revuelto', 'Этаж −04', 'Lamborghini Revuelto'],
  };
  const styles = {
    tokyo: [
      'Ночной Токио',
      'Токио',
      'Глубокий фиолетовый металлик с синими и алыми отражениями, тёмные кованые диски с полированной кромкой, тонкий карбоновый сплиттер и пороги. Поставь машину на пустой улице Синдзюку в Токио после дождя. Вдали мягкое боке красных и синих вывесок. На мокром асфальте отражается свет витрин.',
    ],
    cyber: [
      'Киберпанк',
      'Киберпанк',
      'Сатиновый графит и переливы тёмной бирюзы, гранёный обвес с расширителями арок. Тонкие малиновые и голубые линии подчёркивают кромки, на закрытых колёсных дисках светящиеся обода. Дай мягкую подсветку под днищем. Тёмный тоннель с малиновыми полосами света, холодными лазерами и лёгкой дымкой вдали.',
    ],
    carbon: [
      'Чёрный карбон',
      'Карбон',
      'Покрой кузов настоящим чёрным карбоном под полуматовым лаком. Мелкое диагональное плетение тянется вдоль изгибов кузова. На сплиттере и порогах тонкая золотистая окантовка. Бронзовые кованые многоспицевые диски, золотистые суппорты. Чёрная фотостудия с вертикальными тёплыми светильниками. Скользящий свет проявляет фактуру капота.',
    ],
    race: [
      'Гоночная версия',
      'Гонки',
      'Подготовь автомобиль к гонкам на выносливость. Сплиттер, расширенные арки, пороги и одно гоночное антикрыло. Бело-серебристый кузов с асимметричными красно-чёрными полосами, номер «04» на двери, белые трековые диски и слики. Пустая пит-лейн с красно-белым поребриком и бетонными боксами. Яркое солнце, длинные чёткие тени.',
    ],
    future: [
      'Будущее',
      'Будущее',
      'Представь эту модель в 2045 году. Жемчужно-белые керамические панели с мягким опаловым блеском, гладкий аэродинамический обвес, графитовые нижние кромки, тонкая холодная светотехника и серебристые турбинные диски. Павильон из светлого травертина с плавными арками. Вдали солончак и розовое небо на рассвете. Мягкий контровой свет.',
    ],
  };
  const pick = (dict, key, initial) => (Object.hasOwn(dict, key) ? key : initial);
  const initialCar = pick(models, input.get('car'), 'm5');
  const angles = ['front', 'door', 'open', 'light', 'rear', 'cabin', 'panorama', 'hood', 'trunk', 'engine'];
  let car = initialCar,
    style = pick(styles, input.get('style'), 'tokyo'),
    loadTicket = 0,
    timer,
    downloadTicket = 0;
  let activeCar, activeStyle;
  const compare = $('compare'),
    slider = $('slider'),
    sheet = $('sheet');
  const id = () => car + '-' + style;
  const track = (event) => window.revaroTrack?.('cta_click', 'tuning:' + event + ':' + id());
  const position = (value) => {
    const pct = Math.min(100, Math.max(0, Math.round(value)));
    slider.value = String(pct);
    slider.setAttribute(
      'aria-valuetext',
      pct === 0
        ? 'Только тюнинг'
        : pct === 100
          ? 'Только оригинал'
          : `Оригинал ${pct}%, тюнинг ${100 - pct}%`,
    );
    compare.style.setProperty('--split', pct + '%');
    compare.classList.toggle('edge', pct === 0 || pct === 100);
    document
      .querySelectorAll('[data-pos]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(+btn.dataset.pos === pct)));
  };
  function message(text) {
    $('notice').textContent = text;
    $('notice').classList.add('visible');
    clearTimeout(timer);
    timer = setTimeout(() => $('notice').classList.remove('visible'), 2700);
  }
  function direct() {
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('car', car);
    url.searchParams.set('style', style);
    return url;
  }
  function updateLinks() {
    const url = direct();
    const garage = new URL('https://cars.revaromedia.ru/');
    let view = input.get('view');
    if (car !== initialCar || !angles.includes(view)) view = 'front';
    if (['m5', 'r35'].includes(car) ? view === 'engine' : ['hood', 'trunk'].includes(view)) view = 'front';
    if (view !== 'front' && car !== 'rv') url.searchParams.set('view', view);
    for (const [key, value] of [
      ['light', 'night'],
      ['lamps', 'off'],
    ]) {
      if (input.get(key) === value) {
        url.searchParams.set(key, value);
        garage.searchParams.set(key, value);
      }
    }
    garage.hash = car === 'rv' ? 'secret' : `${car}/${view}`;
    $('garage').href = garage.href;
    history.replaceState(null, '', url);
  }
  const img = async (file, alt) => {
    const node = new Image();
    node.alt = alt;
    node.draggable = false;
    node.fetchPriority = 'high';
    node.src = path + file;
    await node.decode();
    return node;
  };
  function choices() {
    $('styles').dataset.styleCar = car;
    $('styles').replaceChildren();
    for (const [key, [long, short]] of Object.entries(styles)) {
      const opt = document.createElement('button');
      opt.dataset.style = key;
      opt.setAttribute('aria-label', long);
      opt.innerHTML = `<img width="112" height="63" alt="" src="${path}${car}-${key}-mini.webp"><span class="long">${long}</span><span class="short">${short}</span><i aria-hidden="true"></i>`;
      opt.onclick = () => {
        if (style === key && !$('problem').hidden) return load();
        if (style === key) {
          position(0);
          return;
        }
        style = key;
        if (+slider.value >= 80) position(35);
        load();
        track('style');
      };
      $('styles').append(opt);
    }
  }
  async function load() {
    const request = ++loadTicket;
    const now = id();
    const name = models[car][0],
      theme = styles[style][0];
    const current = car;
    compare.setAttribute('aria-busy', 'true');
    $('loading').hidden = false;
    $('problem').hidden = true;
    $('download').disabled = slider.disabled = true;
    document.querySelectorAll('[data-pos]').forEach((b) => (b.disabled = true));
    $('model').textContent = name;
    $('series').textContent = 'CARS × AI   /   ' + models[car][1];
    $('look').textContent = theme;
    $('counter').textContent = '0' + (Object.keys(styles).indexOf(style) + 1) + ' / 05';
    document.title = `REVARO AI · ${name} · ${theme}`;
    updateLinks();
    if ($('styles').dataset.styleCar !== current) choices();
    $('styles')
      .querySelectorAll('button')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.style === style)));
    try {
      const [base, render] = await Promise.all([
        activeCar === current && $('pair').querySelector('.base')
          ? $('pair').querySelector('.base')
          : img(current + '-base.webp', name + ' в гараже'),
        img(now + '.webp', name + ' · ' + theme).catch(() => img(now + '.jpg', name + ' · ' + theme)),
      ]);
      if (request !== loadTicket) return;
      base.className = 'base';
      render.className = 'render';
      $('pair').dataset.scene = now;
      const original = document.createElement('div');
      original.className = 'original';
      original.append(base);
      $('pair').replaceChildren(render, original);
      slider.disabled = $('download').disabled = false;
      document.querySelectorAll('[data-pos]').forEach((b) => (b.disabled = false));
      activeCar = current;
      activeStyle = style;
    } catch {
      if (request !== loadTicket) return;
      $('problem').hidden = false;
    } finally {
      if (request === loadTicket) {
        $('loading').hidden = true;
        compare.setAttribute('aria-busy', 'false');
      }
    }
  }
  let drag = null;
  function move(e) {
    if (e.pointerId !== drag) return;
    const r = compare.getBoundingClientRect();
    position(((e.clientX - r.left) * 100) / r.width);
  }
  compare.addEventListener('pointerdown', (e) => {
    if (slider.disabled || e.button !== 0 || !e.isPrimary || e.target.closest('button')) return;
    drag = e.pointerId;
    compare.setPointerCapture(drag);
    slider.focus({ preventScroll: true });
    move(e);
  });
  compare.addEventListener('pointermove', move);
  compare.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  slider.oninput = () => position(+slider.value);
  document.querySelectorAll('[data-pos]').forEach((b) => (b.onclick = () => position(+b.dataset.pos)));
  $('retry').onclick = load;
  function modal(key, title) {
    for (const child of ['models', 'wall', 'recipe', 'manual']) $(child).hidden = child !== key;
    $('heading').textContent = title;
    sheet.dataset.mode = key;
    sheet.showModal();
    sheet.scrollTop = 0;
  }
  $('close').onclick = () => sheet.close();
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
  });
  sheet.addEventListener('close', () => {
    downloadTicket++;
  });
  $('change').onclick = () => {
    $('models').replaceChildren();
    for (const [key, [name, series]] of Object.entries(models)) {
      if (key === 'rv' && initialCar !== 'rv') continue;
      const button = document.createElement('button');
      button.dataset.car = key;
      button.setAttribute('aria-pressed', String(car === key));
      button.innerHTML = `<img width="112" height="63" src="${path}${key}-mini.webp" alt=""><span>${name}<small>${series}</small></span><i aria-hidden="true"></i>`;
      button.onclick = () => {
        sheet.close();
        if (key === car) return;
        car = key;
        position(36);
        load();
        track('car');
      };
      $('models').append(button);
    }
    modal('models', 'Сменить авто');
  };
  $('prompt').onclick = () => {
    $('caption').textContent = models[car][0] + ' · ' + styles[style][0];
    $('reference').href = path + car + '-base.webp';
    $('reference').download = 'REVARO-' + car + '-original.webp';
    $('copyText').value =
      `Используй приложенный кадр как основу. Оставь в точности тот же ${models[car][2]}, ракурс спереди в три четверти, положение колёс, линию крыши, форму стёкол, оптики и решётки. Не меняй камеру, масштаб, пропорции и границы кадра.\n\n${styles[style][2]}\n\nФотореалистичная автомобильная съёмка, естественная оптика и точные отражения. Машина целиком, нос направлен влево. Один горизонтальный кадр 16:9 без людей, других машин, титров и водяных знаков.`;
    $('copy').textContent = 'Скопировать промпт';
    $('copyStatus').textContent = '';
    modal('recipe', 'Промпт');
    window.revaroTrack?.('prompt_open', 'tuning-' + id());
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('copyText').value);
      $('copy').textContent = 'Скопировано';
      window.revaroTrack?.('prompt_copy', 'tuning-' + id());
    } catch {
      $('copyText').focus();
      $('copyText').select();
      $('copyStatus').textContent = 'Скопируй выделенный текст.';
    }
  };
  $('share').onclick = async () => {
    try {
      await navigator.clipboard.writeText(direct().href);
      message('Ссылка на образ скопирована');
      track('share');
    } catch {
      $('url').value = direct().href;
      modal('manual', 'Ссылка на образ');
      $('url').select();
    }
  };
  async function wallpaper(type) {
    const current = ++downloadTicket;
    const phone = type === 'phone';
    const name = id() + (phone ? '-phone' : '') + '.jpg';
    $('fileStatus').textContent = 'Загружаем обои…';
    $('preview').hidden = true;
    $('file').removeAttribute('href');
    $('file').setAttribute('aria-disabled', 'true');
    $('file').textContent = 'Сохранить';
    sheet
      .querySelectorAll('[data-format]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.format === type)));
    try {
      const image = await img(name, models[car][0] + ' · ' + styles[style][0]);
      if (current !== downloadTicket) return;
      image.id = 'preview';
      $('preview').replaceWith(image);
      $('file').href = image.src;
      $('file').download = 'REVARO-' + name;
      $('file').setAttribute('aria-disabled', 'false');
      $('fileStatus').textContent = `JPG · ${image.naturalWidth} × ${image.naturalHeight}`;
    } catch {
      if (current === downloadTicket)
        $('fileStatus').textContent = 'Не удалось загрузить обои. Нажми на формат ещё раз.';
    }
  }
  $('download').onclick = () => {
    if (activeCar !== car || activeStyle !== style) return;
    modal('wall', 'Обои');
    wallpaper(matchMedia('(orientation:portrait)').matches ? 'phone' : 'desktop');
  };
  sheet.querySelectorAll('[data-format]').forEach((b) => (b.onclick = () => wallpaper(b.dataset.format)));
  $('file').onclick = () => {
    if ($('file').hasAttribute('href')) track('download');
  };
  $('garage').onclick = () => track('garage');
  position(36);
  load();
})();
