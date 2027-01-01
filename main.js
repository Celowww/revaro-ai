'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const links = $('links');
  function menu(open) {
    $('menu').setAttribute('aria-expanded', open);
    links.classList.toggle('open', open);
  }
  $('menu').onclick = () => menu(!links.classList.contains('open'));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#menu')) menu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      menu(false);
      $('menu').focus();
    }
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('nav')) menu(false);
  });
  const nav = [...links.querySelectorAll('a[href^="#"]')];
  const sections = nav.map((a) => $(a.hash.slice(1)));
  function scroll() {
    $('bar').classList.toggle('raised', scrollY > 24);
    let active = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.42) active = i;
    });
    nav.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  scroll();
  window.addEventListener('scroll', scroll, { passive: true });
  for (const d of document.querySelectorAll('dialog')) {
    d.querySelector('.close').onclick = () => d.close();
    d.addEventListener('click', (e) => {
      const r = d.getBoundingClientRect();
      if (
        e.target === d &&
        (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      )
        d.close();
    });
  }

  // Private form values stay in this browser. Shared URLs contain only a public template ID.
  const session = new Map();
  function load(key) {
    if (session.has(key)) return session.get(key);
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }
  function save(key, val) {
    session.set(key, val);
    try {
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      $('storageNotice').hidden = false;
      return false;
    }
  }
  const cards = [...document.querySelectorAll('#prompts article')];
  const filters = [...document.querySelectorAll('.prompt-filters button')];
  const favorites = 'revaro-ai.favorites';
  const stored = load(favorites);
  const saved = new Set(Array.isArray(stored) ? stored : []);
  let category = 'all';
  const clean = (s) => s.toLowerCase().replaceAll('ё', 'е').trim();
  function filter() {
    const needle = clean($('query').value);
    let total = 0;
    for (const card of cards) {
      const liked = saved.has(card.dataset.prompt);
      const match = category === 'all' || card.dataset.cat === category || (category === 'saved' && liked);
      const fav = card.querySelector('.favorite');
      fav.setAttribute('aria-pressed', liked);
      fav.setAttribute(
        'aria-label',
        (liked ? 'Убрать из избранного · ' : 'В избранное · ') + card.querySelector('h3').textContent,
      );
      card.hidden =
        !match ||
        !clean(
          card.textContent +
            ' ' +
            card.dataset.prompt +
            ' ' +
            card.querySelector('template').content.textContent,
        ).includes(needle);
      if (!card.hidden) total++;
    }
    $('empty').hidden = !!total;
    $('empty').querySelector('p').textContent =
      category === 'saved' && !saved.size
        ? 'Здесь появятся промпты, которые ты отметишь закладкой.'
        : 'Совпадений нет. Попробуй другое слово или категорию.';
    for (const b of filters) b.setAttribute('aria-pressed', b.dataset.cat === category);
  }
  $('query').oninput = filter;
  for (const b of filters)
    b.onclick = () => {
      category = b.dataset.cat;
      filter();
    };
  $('empty').querySelector('button').onclick = () => {
    category = 'all';
    $('query').value = '';
    filter();
    filters[0].focus({ preventScroll: true });
  };
  const editor = $('editor');
  const copy = $('copy'),
    link = $('copyPromptLink'),
    preview = $('preview');
  const fallback = editor.querySelector('.fallback');
  const defaultTitle = document.title;
  let active;
  function setURL(id) {
    const url = new URL(location.href);
    if (id) url.searchParams.set('prompt', id);
    else url.searchParams.delete('prompt');
    if (url.hash.startsWith('#prompt-')) url.hash = '#prompts';
    history.replaceState(history.state, '', url);
  }
  editor.addEventListener('close', () => {
    active = null;
    document.title = defaultTitle;
    setURL('');
  });
  function render() {
    const { fields, template } = active;
    const fragments = template.split(/\[([^\]]+)\]/g);
    preview.replaceChildren();
    fragments.forEach((part, i) => {
      if (i % 2 === 0) preview.append(part);
      else {
        const value = fields.get(part).value.trim();
        const mark = document.createElement('mark');
        mark.textContent = value || '[' + part + ']';
        mark.classList.toggle('filled', !!value);
        preview.append(mark);
      }
    });
    $('resetPrompt').hidden = ![...fields.values()].some((el) => el.value);
    copy.textContent = 'Скопировать';
  }
  function persist() {
    render();
    const values = {};
    for (const [k, el] of active.fields) if (el.value.trim()) values[k] = el.value;
    const ok = save(active.key, Object.keys(values).length ? values : null);
    $('fieldHint').textContent = ok
      ? 'Поля сохраняются на этом устройстве. В ссылке только шаблон.'
      : 'Поля доступны до перезагрузки страницы.';
  }
  $('resetPrompt').onclick = () => {
    for (const el of active.fields.values()) el.value = '';
    persist();
  };
  function open({ id, title, template, photo }) {
    const key = 'revaro-ai.prompt.' + id;
    const old = load(key);
    const fields = new Map();
    active = { id, template, key, fields };
    document.title = 'REVARO AI · ' + title;
    $('title').textContent = title;
    $('kind').textContent = photo ? 'Визуальная студия' : 'Конструктор';
    $('recipeNote').hidden = !photo;
    if (photo) {
      $('recipeNote').querySelector('img').src = photo;
      $('download').href = photo;
      $('download').download = 'REVARO-AI-' + id.slice(4) + '.webp';
    }
    $('promptFields').replaceChildren();
    for (const [, k] of template.matchAll(/\[([^\]]+)\]/g)) {
      if (fields.has(k)) continue;
      const label = document.createElement('label');
      const el = document.createElement('input');
      el.type = 'text';
      el.autocomplete = 'off';
      el.maxLength = 4000;
      el.placeholder =
        {
          тема: 'Например, первый сайт с ИИ',
          'для кого ролик': 'Начинающие дизайнеры',
          проект: 'Название и краткое описание',
          аудитория: 'Для кого это',
          цель: 'Что должен сделать посетитель',
          описание: 'Какую задачу повторяешь',
          шаги: 'В каком порядке',
          путь: 'Папка проекта',
          интервал: 'Например, 15 минут',
          сек: 'Длительность в секундах',
        }[k] || 'Твой вариант';
      if (typeof old?.[k] === 'string') el.value = old[k];
      label.append(k, el);
      el.oninput = persist;
      fields.set(k, el);
      $('promptFields').append(label);
    }
    $('fieldHint').textContent = fields.size
      ? 'Поля сохраняются на этом устройстве. В ссылке только шаблон.'
      : '';
    $('promptFields').hidden = !fields.size;
    fallback.hidden = true;
    link.textContent = 'Ссылка на промпт';
    render();
    setURL(id);
    window.revaroTrack?.('prompt_open', id);
    editor.showModal();
    editor.scrollTop = editor.querySelector('.editor-main').scrollTop = 0;
  }
  function show(card) {
    if (!card) return;
    open({
      id: card.dataset.prompt,
      title: card.querySelector('h3').textContent,
      template: card.querySelector('template').content.textContent,
    });
  }
  for (const card of cards) {
    const id = card.dataset.prompt;
    card.querySelector('.open').onclick = () => show(card);
    card.querySelector('.favorite').onclick = () => {
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      save(favorites, [...saved]);
      filter();
    };
  }
  for (const el of document.querySelectorAll('[data-example]')) {
    el.onclick = () => show(cards.find((c) => c.dataset.prompt === el.dataset.example));
  }
  copy.onclick = async () => {
    const current = active;
    try {
      await navigator.clipboard.writeText(preview.textContent);
      if (current !== active) return;
      copy.textContent = 'Скопировано';
      window.revaroTrack?.('prompt_copy', current.id);
    } catch {
      if (current !== active) return;
      const range = document.createRange();
      range.selectNodeContents(preview);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      copy.textContent = 'Выделено · скопируй вручную';
    }
  };
  link.onclick = async () => {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('prompt', active.id);
    url.hash = active.id.startsWith('lab-') ? 'lab' : 'prompts';
    try {
      await navigator.clipboard.writeText(url.href);
      link.textContent = 'Ссылка скопирована';
    } catch {
      fallback.value = url.href;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      link.textContent = 'Скопируй ссылку выше';
    }
  };
  filter();
  const initial =
    new URLSearchParams(location.search).get('prompt') ||
    (location.hash.startsWith('#prompt-') ? location.hash.slice(8) : '');
  const match = cards.find((c) => c.dataset.prompt === initial);
  if (match) {
    match.scrollIntoView({ behavior: 'instant', block: 'center' });
    show(match);
  }
  window.studioPrompt = { open, initial };
})();
