'use strict';
(() => {
  // Expandable case architecture panels
  for (const card of document.querySelectorAll('#cases .case-card')) {
    const details = card.querySelector('details');
    if (!details) continue;
    details.addEventListener('toggle', () => {
      if (details.open) {
        window.revaroTrack?.('case_open', card.dataset.case || 'case');
      }
    });
  }

  // Interactive ROI / time-saving calculator
  const roi = document.getElementById('roiCalc');
  if (!roi) return;
  const hrsEl = document.getElementById('roiHours');
  const rateEl = document.getElementById('roiRate');
  const pctEl = document.getElementById('roiPct');
  const outHours = document.getElementById('roiOutHours');
  const outMonth = document.getElementById('roiOutMonth');
  const outYear = document.getElementById('roiOutYear');
  const cta = document.getElementById('roiCta');
  let tracked = false;

  const fmt = (n) => Math.round(n).toLocaleString('ru-RU');

  function calc() {
    const h = Number(hrsEl.value) || 0;
    const r = Number(rateEl.value) || 0;
    const p = Number(pctEl.value) || 0;
    hrsEl.previousElementSibling.textContent = `${h} ч/нед`;
    rateEl.previousElementSibling.textContent = `${fmt(r)} ₽/ч`;
    pctEl.previousElementSibling.textContent = `${p}%`;

    const savedMonthH = h * 4.33 * (p / 100);
    const savedMonthR = savedMonthH * r;
    const savedYearR = savedMonthR * 12;

    outHours.textContent = `${Math.round(savedMonthH)} ч`;
    outMonth.textContent = `${fmt(savedMonthR)} ₽`;
    outYear.textContent = `${fmt(savedYearR)} ₽`;

    const msg = `Привет! Посчитал на REVARO AI: сейчас уходит ${h} ч/нед на рутину (ставка ${fmt(r)} ₽/ч). При автоматизации ${p}% хочу освободить около ${fmt(savedMonthH)} ч/мес. Хочу разобрать, что можно автоматизировать.`;
    if (cta) cta.href = 'https://t.me/celowwww?text=' + encodeURIComponent(msg);
  }

  for (const el of [hrsEl, rateEl, pctEl]) {
    const paint = () => el.style.setProperty('--fill', ((el.value - el.min) * 100) / (el.max - el.min) + '%');
    paint();
    el.addEventListener('input', paint);
    el.addEventListener('input', () => {
      calc();
      if (!tracked) {
        tracked = true;
        window.revaroTrack?.('roi_calc', `${hrsEl.value}h:${rateEl.value}r`);
      }
    });
  }
  calc();
})();
