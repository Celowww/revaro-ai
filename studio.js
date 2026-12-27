'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const objects = {
    bird: [
      'Колибри',
      'Колибри застыла в воздухе в три четверти. Тонкий клюв направлен влево, два асимметричных крыла подняты вправо, хвост расправлен веером. Покажи каждое перо.',
      'сапфирово-синего',
      '61 134 255',
    ],
    fish: [
      'Рыбка',
      'Бойцовая рыбка плывёт по диагонали влево и вверх. Тело изгибается буквой S, полупрозрачные на вид складки плавников обрамляют его как шлейф платья. Покажи каждую чешуйку.',
      'огненно-янтарного',
      '255 120 50',
    ],
    fly: [
      'Бабочка',
      'Махаон в полёте. Ракурс в три четверти, голова направлена влево и вверх, тонкие усики и завиток хоботка. Крылья раскрыты по диагонали, на них тонкий узор из прожилок.',
      'переливчатого сиреневого',
      '208 130 255',
    ],
  };
  const materials = {
    glass: [
      'Стекло',
      (color) =>
        'Собери скульптуру из сотен слоёв прозрачного ' +
        color +
        ' оптического стекла. Луч сверху, яркие блики по граням, преломление света внутри. Несколько сверкающих осколков в воздухе.',
    ],
    gold: [
      'Золото',
      () =>
        'Изобрази миниатюрный механизм из полированного и матового золота. Между пластинами видны крошечные шестерёнки, винты и детали из чёрного титана. Тёплая контровая подсветка, тончайшие отблески, в воздухе крупицы золотой фольги.',
      '255 180 81',
    ],
    paper: [
      'Бумага',
      () =>
        'Сложи скульптуру из сотен граней белой матовой бумаги в технике оригами. Волокна на срезах, чёткие сгибы, холодный боковой свет и глубокие тени между слоями. В воздухе несколько белых обрезков. Монохром.',
      '185 204 237',
    ],
  };
  const lab = $('lab'),
    canvas = $('dust'),
    motion = $('motion');
  const ctx = canvas.getContext('2d');
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = system.matches,
    visible = true,
    raf = 0,
    last = 0,
    time = 0;
  let w,
    h,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  const lights = Array.from({ length: 116 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random() * 6.28,
  ]);
  const file = (o, m) => 'assets/lab/' + o + '-' + m + '.webp';
  let object = 'bird',
    material = 'glass',
    color = objects.bird[3];

  // Pick a few natural highlights instead of floating glints across the black background.
  const glints = [];
  let region;
  function fit() {
    const area = $('zoom').getBoundingClientRect();
    const bounds = lab.getBoundingClientRect();
    const size = Math.min(area.width, area.height);
    region = {
      left: area.x - bounds.x + (area.width - size) / 2,
      top: area.y - bounds.y + (area.height - size) / 2,
      size,
    };
  }
  function sparkle(image) {
    glints.length = 0;
    if (!ctx || !image.naturalWidth || material === 'paper') return;
    const edge = 90;
    const sample = document.createElement('canvas');
    sample.width = sample.height = edge;
    const brush = sample.getContext('2d', { willReadFrequently: true });
    if (!brush) return;
    brush.drawImage(image, 0, 0, edge, edge);
    let pixels;
    try {
      pixels = brush.getImageData(0, 0, edge, edge).data;
    } catch {
      return;
    }
    for (let i = 0; i < 500 && glints.length < 12; i++) {
      const px = Math.floor(Math.random() * edge),
        py = Math.floor(Math.random() * edge);
      const n = (py * edge + px) * 4;
      if (pixels[n] + pixels[n + 1] + pixels[n + 2] < 542) continue;
      if (glints.some((g) => Math.hypot(g.px - px, g.py - py) < 11)) continue;
      glints.push({ px, py, phase: glints.length * 0.88, angle: Math.random() * 0.55 - 0.28 });
    }
    fit();
  }
  function highlights() {
    if (!region || stopped) return;
    ctx.save();
    ctx.fillStyle = '#fff';
    for (const { px, py, phase, angle } of glints) {
      const t = (time + phase) % 10.6;
      if (t > 1.08) continue;
      const intensity = Math.sin((t * Math.PI) / 1.08) ** 3;
      const size = intensity * Math.min(region.size * 0.029, 22);
      const a = region.left + ((px + 0.5) * region.size) / 90,
        b = region.top + ((py + 0.5) * region.size) / 90;
      ctx.save();
      ctx.translate(a, b);
      ctx.rotate(angle);
      ctx.globalAlpha = intensity * 0.88;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#fff';
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(0, 0, 0, -size * 0.72);
      ctx.quadraticCurveTo(0, 0, size, 0);
      ctx.quadraticCurveTo(0, 0, 0, size * 0.72);
      ctx.quadraticCurveTo(0, 0, -size, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Pause the particle field outside the viewport, in dialogs and in background tabs.
  function frame(now) {
    if (now - last >= 32) {
      time += Math.min(60, now - last) * 0.001;
      last = now;
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      render();
    }
    raf = requestAnimationFrame(frame);
  }
  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgb(' + color + ')';
    for (const [u, v, z, a] of lights) {
      const px = (u * 0.83 + 0.17) * w + x * z * 29 + Math.cos(a + time * 0.3) * z * 16;
      const py = ((v + 1 - ((time * (0.006 + z * 0.01)) % 1)) % 1) * h + y * z * 29;
      ctx.globalAlpha = (0.22 + 0.19 * Math.sin(a + time * 1.35)) * Math.min(1, u * 2);
      ctx.beginPath();
      ctx.arc(px, py, z * z * 1.7 + 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    highlights();
    lab.style.setProperty('--beam', (70 + x * 6).toFixed(2) + '%');
  }
  function sync() {
    cancelAnimationFrame(raf);
    lab.classList.toggle('still', stopped);
    motion.title = stopped ? 'Включить анимацию' : 'Остановить анимацию';
    motion.setAttribute('aria-label', motion.title);
    if (!stopped && visible && !document.hidden && !document.querySelector('dialog[open]') && ctx)
      raf = requestAnimationFrame(frame);
    else render();
  }
  new ResizeObserver(() => {
    const dpr = Math.min(1.5, devicePixelRatio);
    w = lab.clientWidth;
    h = lab.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx?.scale(dpr, dpr);
    render();
  }).observe(lab);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  }).observe(lab);
  for (const d of document.querySelectorAll('dialog'))
    new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', sync);
  lab.onpointermove = (e) => {
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  };
  lab.onpointerleave = () => {
    tx = ty = 0;
  };
  motion.onclick = () => {
    stopped = !stopped;
    sync();
  };
  system.addEventListener('change', () => {
    stopped = system.matches;
    sync();
  });
  new ResizeObserver(fit).observe($('zoom'));
  if ($('subject').complete) sparkle($('subject'));
  else $('subject').addEventListener('load', (e) => sparkle(e.target), { once: true });
  sync();

  let revision = 0;
  const note = lab.querySelector('.load-note');
  function error() {
    note.hidden = false;
    note.textContent = 'Не удалось загрузить кадр. ';
    const retry = document.createElement('button');
    retry.textContent = 'Повторить';
    retry.onclick = () => change(object, material);
    note.append(retry);
  }
  $('subject').onerror = () => {
    if (!revision) error();
  };
  if ($('subject').complete && !$('subject').naturalWidth) error();
  async function change(o, m) {
    object = o;
    material = m;
    const turn = ++revision;
    const [name, , , tint] = objects[o];
    color = materials[m][2] || tint;
    lab.style.setProperty('--tone', color);
    $('specimen').textContent = name;
    $('number').textContent = '0' + (Object.keys(objects).indexOf(o) + 1) + ' / 03';
    for (const el of lab.querySelectorAll('[data-object]'))
      el.setAttribute('aria-pressed', el.dataset.object === o);
    for (const el of lab.querySelectorAll('[data-material]'))
      el.setAttribute('aria-pressed', el.dataset.material === m);
    const old = $('subject');
    old.classList.add('pending');
    note.hidden = true;
    const loading = setTimeout(() => {
      if (turn === revision) {
        note.textContent = 'Загрузка кадра…';
        note.hidden = false;
      }
    }, 350);
    const image = new Image();
    image.alt = name + ' · ' + materials[m][0];
    image.src = file(o, m);
    try {
      await image.decode();
      if (turn !== revision) return;
      image.id = 'subject';
      old.replaceWith(image);
      sparkle(image);
      note.hidden = true;
      if (!stopped) {
        image.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
          duration: 540,
          easing: 'cubic-bezier(.15,.55,.3,1)',
        });
        old.removeAttribute('id');
        old.setAttribute('aria-hidden', 'true');
        old.className = 'previous';
        $('zoom').prepend(old);
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 540 }).finished.then(() => old.remove());
      }
      render();
    } catch {
      if (turn === revision) {
        old.hidden = true;
        error();
      }
    } finally {
      clearTimeout(loading);
    }
  }
  for (const b of lab.querySelectorAll('[data-object]')) b.onclick = () => change(b.dataset.object, material);
  for (const b of lab.querySelectorAll('[data-material]'))
    b.onclick = () => change(object, b.dataset.material);
  $('recipe').onclick = () => {
    const [name, pose, hue] = objects[object];
    const [surface, detail] = materials[material];
    const template =
      'Создай фотореалистичный студийный макроснимок. ' +
      pose +
      '\n\n' +
      detail(hue) +
      '\n\nКвадратная композиция. Один объект целиком на чёрном фоне, без подставки. Оставь немного воздуха по краям. Резкие детали в фокусе, без надписей и логотипов.';
    window.studioPrompt.open({
      id: 'lab-' + object + '-' + material,
      title: name + ' · ' + surface.toLowerCase(),
      template,
      photo: file(object, material),
    });
  };
  const deepLink = /^lab-(bird|fish|fly)-(glass|paper|gold)$/.exec(window.studioPrompt.initial);
  if (deepLink) {
    change(deepLink[1], deepLink[2]);
    $('recipe').click();
  }
  const viewer = document.querySelector('.viewer'),
    split = $('split'),
    wipe = $('wipe');
  let sides;
  function showPair() {
    split.querySelector('.hint').textContent = 'Передвигай границу по изображению';
    const labels = split.querySelectorAll('.which span');
    viewer.querySelectorAll('img').forEach((el, i) => {
      const mat = sides[i];
      labels[i].textContent = materials[mat][0];
      el.alt = objects[object][0] + ' · ' + materials[mat][0];
      el.onerror = () => {
        split.querySelector('.hint').textContent = 'Кадр недоступен. Выбери другую пару.';
      };
      el.src = file(object, mat);
    });
    wipe.value = 50;
    wipe.oninput();
  }
  wipe.oninput = () => {
    viewer.style.setProperty('--cut', wipe.value + '%');
    wipe.setAttribute(
      'aria-valuetext',
      materials[sides[0]][0] +
        ' ' +
        wipe.value +
        '%, ' +
        materials[sides[1]][0] +
        ' ' +
        (100 - wipe.value) +
        '%',
    );
  };
  $('detail').onclick = () => {
    const magnified = viewer.classList.toggle('magnified');
    $('detail').setAttribute('aria-pressed', magnified);
  };
  $('swap').onclick = () => {
    sides.push(sides.shift());
    showPair();
  };
  let start,
    swiped = false;
  const zoom = $('zoom');
  zoom.onpointerdown = (e) => {
    swiped = false;
    start = { x: e.clientX, y: e.clientY };
    zoom.setPointerCapture(e.pointerId);
  };
  zoom.onpointercancel = () => {
    start = null;
  };
  zoom.onpointerup = (e) => {
    if (!start) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > Math.max(38, Math.abs(dy))) {
      swiped = true;
      const keys = Object.keys(objects);
      change(keys[(keys.indexOf(object) + (dx < 0 ? 1 : 2)) % 3], material);
    }
  };
  zoom.onclick = (e) => {
    if (!swiped || !e.detail) $('compare').click();
  };
  $('compare').onclick = () => {
    viewer.classList.remove('magnified');
    $('detail').setAttribute('aria-pressed', false);
    sides = [material, ...Object.keys(materials).filter((m) => m !== material)];
    $('pair').textContent = objects[object][0] + ' · Сравнение';
    showPair();
    split.showModal();
  };
})();
