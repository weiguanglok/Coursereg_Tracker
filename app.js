'use strict';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const num = (n) => (n == null ? '—' : n.toLocaleString('en-US'));
const signed = (n) => (n == null ? '—' : (n > 0 ? '+' : '') + num(n));
const ay = (year) =>
  'AY' +
  year
    .split('/')
    .map((y) => y.slice(-2))
    .join('/');
const periodLabel = (p) => ay(p.ay) + ' · Sem ' + p.semester + ' · Round ' + p.round;
const ratio = (r) =>
  !r
    ? '—'
    : !r.vacancy
      ? 'No seats'
      : (r.demand / r.vacancy).toFixed(
          Math.abs(r.demand - r.vacancy) > 0 && Math.abs(r.demand - r.vacancy) / r.vacancy < 0.005 ? 3 : 2,
        ) + '×';
const termNames = ['', 'Sem 1', 'Sem 2', 'Special term I', 'Special term II'];
function matchesSemester(terms, choice) {
  if (!terms?.length) return false;
  if (choice === 'both') return terms.includes(1) && terms.includes(2);
  if (choice === 'sem1' || choice === 'sem2')
    return terms.length === 1 && choice === 'sem' + terms[0];
  return terms.includes(Number(choice));
}
function availability(c) {
  const terms = c.offerings?.[current.ay];
  if (!terms) return { label: 'Unconfirmed', tone: 'unknown' };
  if (!terms.length) return { label: 'Not offered', tone: 'negative' };
  const inRound = !!c.history[current.key];
  return {
    label: inRound ? 'Offered' : 'Outside round',
    tone: inRound ? 'positive' : 'outside',
    semesters: terms.map((n) => termNames[n]).join(', '),
  };
}
function offeringText(c) {
  const { label, semesters } = availability(c);
  return semesters ? label + ' · ' + semesters : label;
}
function offeringBadge(c) {
  return `<small class="offering ${availability(c).tone}">${offeringText(c)}</small>`;
}
const paths = {
  books: 'M4 4v16M8 4v16M4 7h4M4 17h4M12 4v16M16 5l4 14M16 16l5-1',
  bookmark: 'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  history: 'M3 4v5h5M3 9a9 9 0 1 1 0 6M12 7v5l3 2',
  compare: 'M8 3v18M5 6l3-3 3 3M16 21V3M13 18l3 3 3-3',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5v.4',
  external: 'M6 18L18 6M7 6h11v11',
  github:
    'M9 22v-4c-4 1-4-2-6-2m12 6v-4c0-1-.3-1.7-1-2 3-.4 6-1.4 6-6 0-1.4-.4-2.5-1.2-3.4.3-1 .3-2-.1-3.5-1.5.1-2.5.6-3.7 1.3a14 14 0 0 0-6 0C8 4 6.5 3 5 3c-.3 1.4-.3 2.5.1 3.5A5 5 0 0 0 4 10c0 4.6 3 5.6 6 6-.7.4-1 1-1 2',
  download: 'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  monitor: 'M3 4h18v13H3zM12 17v3M8 20h8',
  phone: 'M7 2h10q1 0 1 1v18q0 1-1 1H7q-1 0-1-1V3q0-1 1-1M11 19h2',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  sort: 'M3 6h12M3 11h9M3 16h6M18 5v15m-3-3 3 3 3-3',
  list: 'M4 5h16M4 12h16M4 19h16M8 5v14',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  x: 'M6 6l12 12M6 18 18 6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14m-6-6 6 6 6-6',
  link: 'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
  check: 'M4 12l5 5L20 6',
  plus: 'M12 5v14M5 12h14',
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
$$('[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));

const mobile = matchMedia('(max-width: 760px)');
const narrow = matchMedia('(max-width: 980px)');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let motion = false;
if (window.gsap)
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    motion = true;
    return () => {
      motion = false;
    };
  });
function enter(el, seconds = 0.18, distance = 10) {
  if (motion)
    gsap.fromTo(
      el,
      { autoAlpha: 0, y: distance, scale: el.id === 'compare' ? 0.98 : 1 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        ease: 'power1.out',
        duration: seconds,
        overwrite: 'auto',
        clearProps: 'transform,opacity,visibility',
      },
    );
}
function pulse(el) {
  if (motion && el)
    gsap.fromTo(el, { scale: 0.9 }, { scale: 1, duration: 0.12, overwrite: 'auto', clearProps: 'transform' });
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('cr-' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem('cr-' + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
let theme = document.documentElement.dataset.theme || 'system';
function applyTheme() {
  document.documentElement.dataset.theme =
    theme === 'system' ? (systemDark.matches ? 'dark' : 'light') : theme;
  $$('[data-theme-val]').forEach((el) => el.setAttribute('aria-pressed', el.dataset.themeVal === theme));
}
applyTheme();
systemDark.onchange = () => {
  applyTheme();
  if ($('#course-modal').open) drawChart();
};
let db = {},
  periods = [],
  current,
  scope = 'explore',
  page = 1,
  matched = [],
  filters = {},
  comparison = [],
  saved = [],
  recent = [];
const pageSize = 24;
const search = $('#search-input'),
  period = $('#period-select'),
  sort = $('#sort-select'),
  only = $('#oversubscribed-toggle');
const form = $('#filter-form'),
  results = $('#results'),
  tray = $('#tray');
let layoutChoice = read('layout', 'list');
const layout = () => (mobile.matches ? 'cards' : layoutChoice);
const titles = { explore: 'Course explorer', saved: 'Saved courses', recent: 'Recently viewed' };
const sortNames = {
  ratio_desc: 'Highest ratio',
  demand_desc: 'Most demand',
  vacancy_desc: 'Most seats',
  diff_desc: 'Largest gap',
  code_asc: 'Course A–Z',
  delta_desc: 'YoY change ↓',
  recent_desc: 'Newest first',
  ratio_asc: 'Lowest ratio',
  demand_asc: 'Least demand',
  vacancy_asc: 'Fewest seats',
  diff_asc: 'Most spare seats',
  code_desc: 'Course Z–A',
  delta_asc: 'YoY change ↑',
};
function setSort() {
  sort.replaceChildren();
  for (const [value, label] of Object.entries(sortNames))
    if (!value.startsWith('recent') || scope === 'recent') sort.add(new Option(label, value));
  sort.value = scope === 'recent' ? 'recent_desc' : 'ratio_desc';
}
function previous(course, p) {
  const [a, b] = p.ay.split('/');
  return course.history[`${a - 1}/${b - 1}_S${p.semester}_R${p.round}`];
}
function demandChange(c, r) {
  const prev = r && previous(c, r);
  return prev ? r.demand - prev.demand : null;
}
function rowFor(c) {
  const r = c.history[current.key];
  return {
    c,
    r,
    code: c.code,
    ratio: r?.vacancy ? r.demand / r.vacancy : null,
    demand: r?.demand,
    vacancy: r?.vacancy,
    diff: r?.diff,
    delta: demandChange(c, r),
  };
}
function sortRows() {
  const [key, order] = sort.value.split('_');
  if (key === 'recent') return;
  matched.sort((a, b) => {
    if (!a.r !== !b.r) return a.r ? -1 : 1;
    const x = a[key],
      y = b[key];
    if ((x == null) !== (y == null)) return x == null ? 1 : -1;
    if (x === y) return a.code.localeCompare(b.code);
    return (order === 'desc' ? -1 : 1) * (x > y ? 1 : -1);
  });
}
function render(reset = true) {
  if (!current) return;
  if (reset) {
    page = 1;
    // A sticky search can be edited several pages down the results.
    if ($('.toolbar').getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  }
  const q = search.value.trim().toUpperCase();
  const pool =
    scope === 'explore' ? Object.values(db) : (scope === 'saved' ? saved : recent).map((code) => db[code]);
  matched = [];
  let total = 0,
    demand = 0,
    vacancy = 0,
    over = 0;
  for (const c of pool) {
    const r = c.history[current.key];
    const oversubscribed = r && r.demand > r.vacancy;
    if (only.checked && !oversubscribed) continue;
    if (!r && !filters.archive && !q && scope === 'explore') continue;
    if (q && !c.code.includes(q) && !c.title.toUpperCase().includes(q)) continue;
    if (filters.faculty && filters.faculty !== c.faculty) continue;
    const terms = c.offerings?.[current.ay];
    if (filters.hideUnavailable && terms?.length === 0) continue;
    if (filters.semester && !matchesSemester(terms, filters.semester)) continue;
    if (filters.grading && (filters.grading === 'graded' ? c.cscu : !c[filters.grading])) continue;
    matched.push(rowFor(c));
    if (r) {
      total++;
      demand += r.demand;
      vacancy += r.vacancy;
      if (oversubscribed) over++;
    }
  }
  sortRows();
  if (q) {
    const i = matched.findIndex((x) => x.code === q);
    if (i > 0) matched.unshift(...matched.splice(i, 1));
  }
  $('#total').textContent = num(total);
  $('#demand').textContent = num(demand);
  $('#vacancy').textContent = num(vacancy);
  $('#over').innerHTML = num(over) + (total ? `<small>${((100 * over) / total).toFixed(1)}%</small>` : '');
  const leader = matched.reduce((best, item) => (item.ratio > (best?.ratio ?? 0) ? item : best), null);
  $('#peak').textContent = leader
    ? periodLabel(current) +
      ' · Highest competition in these results: ' +
      leader.code +
      ' with ' +
      num(leader.demand) +
      ' applications for ' +
      num(leader.vacancy) +
      (leader.vacancy === 1 ? ' seat' : ' seats') +
      ' (' +
      ratio(leader.r) +
      ').'
    : '';

  $('#clear').hidden = !search.value;
  $('kbd').hidden = !!search.value;
  const count = Object.values(filters).filter(Boolean).length;
  $('#filter-count').textContent = count || '';
  $('#reset').hidden = !count && !q && !only.checked;
  $('#export').disabled = !matched.length;
  $('#title').textContent = titles[scope];
  $$('[data-view]').forEach((b) =>
    b.setAttribute('aria-current', b.dataset.view === scope ? 'page' : 'false'),
  );
  $('#saved-count').textContent = saved.length || '';
  $('#results-count').textContent =
    num(matched.length) +
    ' ' +
    (matched.length === 1 ? 'course' : 'courses') +
    (matched.length > total
      ? ' · ' + num(matched.length - total) + ' outside round'
      : scope === 'explore' && !q && !count && !only.checked
        ? ' in this round · ' + num(Object.keys(db).length) + ' indexed'
        : '');
  renderPage();
}
function actions(c, full = false) {
  const id = esc(c.code),
    s = saved.includes(c.code),
    chosen = comparison.includes(c.code);
  return `<button data-save="${id}" aria-label="Save ${id}" title="${s ? 'Unsave' : 'Save'} ${id}" aria-pressed="${s}">${icon('bookmark')}${full ? (s ? 'Saved' : 'Save') : ''}</button>
 <button data-pick="${id}" title="Compare ${id}" aria-label="Compare ${id}" aria-pressed="${chosen}">${icon(chosen ? 'check' : 'plus')}${full ? 'Compare' : ''}</button>`;
}
function identity(c, card) {
  return `<button class="identity" data-code="${esc(c.code)}"><span class="code">${esc(c.code)}</span><span>${esc(c.title)}</span>${card ? `<small>${esc([c.faculty, c.credits && c.credits + ' units', c.su && 'S/U', c.cscu && 'CS/CU'].filter(Boolean).join(' · '))}</small>` : ''}${offeringBadge(c)}</button>`;
}
function seatStatus(r) {
  if (!r) return '—';
  if (!r.vacancy) return r.demand ? num(r.demand) + ' short' : 'No seats';
  return r.diff > 0
    ? num(r.diff) + ' short'
    : r.diff === 0
      ? 'At capacity'
      : r.demand / r.vacancy >= 0.8
        ? 'High demand'
        : 'Below capacity';
}
function renderPage() {
  const cards = layout() === 'cards';
  $$('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.layout === layout()));
  const pages = Math.ceil(matched.length / pageSize);
  page = Math.max(1, Math.min(page, pages));
  const start = (page - 1) * pageSize,
    rows = matched.slice(start, start + pageSize);
  $('.paging').hidden = pages < 2;
  $('#prev-page-btn').disabled = page === 1;
  $('#next-page-btn').disabled = page === pages;
  $('#page').textContent = `Page ${page} of ${pages}`;
  if (!rows.length) {
    const empty =
      scope === 'saved' && !saved.length
        ? 'Bookmark a course to keep it here.'
        : scope === 'recent' && !recent.length
          ? 'Open a course to start your history.'
          : 'Try a different course code or clear the filters.';
    results.innerHTML = `<div class="empty"><h2>No matching courses</h2><p>${empty}</p><button data-view="explore" class="outline">Browse all courses</button></div>`;
    return;
  }
  const peak = matched.reduce((m, row) => Math.max(m, row.ratio || 0), 0) || 1;
  const content = rows
    .map(({ c, r, ratio: value, delta }) => {
      const state = r?.diff > 0 ? 'negative' : r?.diff < 0 && value < 0.8 ? 'positive' : '';
      const change = `<span class="delta">${signed(delta)}</span>`;
      const badge = `<span class="badge ${state}">${seatStatus(r)}</span>`;
      const buttons = `<div class="actions">${actions(c)}</div>`;
      if (cards)
        return `<article>${buttons}${identity(c, true)}<div class="card-data"><div>Vacancies<b>${num(r?.vacancy)}</b></div><div>Applications<b>${num(r?.demand)}</b></div><div>Competition<b>${ratio(r)}</b></div></div><div class="card-foot">${badge}<span>Demand vs last year ${change}</span></div></article>`;
      return `<tr><td>${identity(c, false)}</td><td>${num(r?.vacancy)}</td><td>${num(r?.demand)}</td>
 <td><div class="ratio">${value != null ? `<span class="meter" title="Relative to the highest ratio in these results"><i style="width:${(100 * value) / peak}%"></i></span>` : ''}${ratio(r)}</div></td>
 <td class="secondary">${change}</td><td>${badge}</td><td>${buttons}</td></tr>`;
    })
    .join('');
  const columns = {
    code: 'Course',
    vacancy: 'Vacancies',
    demand: 'Applications',
    ratio: 'Competition',
    delta: 'Demand YoY',
    diff: 'Seat gap',
  };
  results.innerHTML = cards
    ? `<div class="cards">${content}</div>`
    : `<table aria-label="Matching courses"><thead><tr>${Object.entries(columns)
        .map(([key, name]) => {
          const active = sort.value.startsWith(key + '_'),
            ascending = sort.value.endsWith('asc');
          return `<th class="${key === 'delta' ? 'secondary' : ''}" aria-sort="${active ? (ascending ? 'ascending' : 'descending') : 'none'}"><button data-sort="${key}" title="${key === 'delta' ? 'Change in applications since the same round last year' : 'Sort by ' + name}">${name}${active ? icon(ascending ? 'up' : 'down') : ''}</button></th>`;
        })
        .join('')}<th aria-label="Save or compare"></th></tr></thead><tbody>${content}</tbody></table>`;
}

function toast(message) {
  const n = $('#notice');
  ($('#course-modal[open]') || document.body).append(n);
  n.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (n.textContent = ''), 2600);
}
function show(id) {
  const el = document.getElementById(id);
  if (id === 'compare') renderComparison();
  if (id === 'menu') el.append($('#sidebar'));
  if (id === 'filters') {
    form.reset();
    $('#filter-year').textContent = ay(current.ay);
    for (const [k, v] of Object.entries(filters)) {
      const field = form.elements.namedItem(k);
      if (field.type === 'checkbox') field.checked = !!v;
      else field.value = v;
    }
  }
  el.showModal();
  el.scrollTop = 0;
  enter(el, id === 'compare' ? 0.22 : id === 'course-modal' ? 0.2 : 0.18, id === 'filters' ? 12 : 8);
}
function resetFilters() {
  search.value = '';
  filters = {};
  only.checked = false;
  render();
}
function syncActions(code, kind) {
  $$('[data-save],.actions [data-pick]').forEach((b) => {
    const id = b.dataset.save || b.dataset.pick;
    if (id !== code) return;
    const pressed = (b.dataset.save ? saved : comparison).includes(id);
    b.setAttribute('aria-pressed', pressed);
    if (b.dataset.save) b.title = (pressed ? 'Unsave ' : 'Save ') + id;
    b.innerHTML =
      icon(b.dataset.save ? 'bookmark' : pressed ? 'check' : 'plus') +
      (b.closest('#details') ? (b.dataset.save ? (pressed ? 'Saved' : 'Save') : 'Compare') : '');
    if (kind in b.dataset) pulse(b);
  });
  $('#saved-count').textContent = saved.length || '';
}
function pick(code) {
  const has = comparison.includes(code);
  if (!has && comparison.length === 4) {
    toast('Compare up to four courses. Remove one first.');
    return;
  }
  if (has) comparison.splice(comparison.indexOf(code), 1);
  else comparison.push(code);
  syncActions(code, 'pick');
  const wasHidden = tray.hidden;
  tray.hidden = !comparison.length;
  $('#compare-count').textContent = comparison.length || '';
  tray.innerHTML = `<div class="chips">${comparison.map((id) => `<button data-pick="${esc(id)}" aria-label="Remove ${esc(id)}">${esc(id)}${icon('x')}</button>`).join('')}</div><button id="discard">Clear</button><button class="primary" data-open="compare">Compare (${comparison.length})</button>`;
  if (wasHidden && !tray.hidden) enter(tray, 0.22, 16);
  if ($('#compare').open) renderComparison();
}
function exportCSV() {
  const rows = [
    [
      'Course',
      'Title',
      'Faculty',
      'Department',
      'Period',
      'NUSMods availability',
      'Vacancies',
      'Applications',
      'Competition ratio',
      'Demand change YoY',
      'Main allocations',
      'Reserve allocations',
      'Quota rejections',
      'Clashes',
      'Workload',
      'Other',
    ],
  ];
  for (const { c, r, delta } of matched)
    rows.push([
      c.code,
      c.title,
      c.faculty,
      c.dept,
      current.key,
      offeringText(c),
      r?.vacancy,
      r?.demand,
      r?.vacancy ? (r.demand / r.vacancy).toFixed(4) : '',
      delta,
      r?.alloc_main,
      r?.alloc_reserve,
      r?.unalloc_quota,
      r?.unalloc_clash,
      r?.unalloc_workload,
      r?.unalloc_others,
    ]);
  const quote = (v) => {
    let text = String(v ?? '');
    if (typeof v === 'string' && /^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'coursereg-' + current.key.replace('/', '-') + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) {
    if (e.target.matches('dialog')) {
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        e.target.close();
    }
    const course = e.target.closest('#results tbody tr,article')?.querySelector('[data-code]');
    if (course) course.click();
    return;
  }
  const d = b.dataset;
  if ('close' in d) return b.closest('dialog').close();
  if (d.themeVal) {
    theme = d.themeVal;
    applyTheme();
    try {
      localStorage.setItem('coursereg_theme', theme);
    } catch {}
    pulse(b);
    return;
  }
  if (!current && ['filters', 'compare'].includes(d.open)) return;
  if (d.open) return show(d.open);
  if (!current) return;
  if (d.view) {
    $$('dialog[open]').forEach((el) => el.close());
    scope = d.view;
    setSort();
    resetFilters();
    window.scrollTo(0, 0);
    return;
  }
  if (d.code) return openCourse(d.code);
  if (d.pick) return pick(d.pick);
  if (d.save) {
    const id = d.save;
    if (saved.includes(id)) saved = saved.filter((s) => s !== id);
    else saved.unshift(id);
    if (!save('saved', saved)) toast('Storage blocked. Saved for this session only.');
    syncActions(id, 'save');
    if (scope === 'saved' && !modal.open) {
      render(false);
      ($('#results [data-save]') || search).focus({ preventScroll: true });
    }
    return;
  }
  if (d.sort) {
    const asc = sort.value === d.sort + '_desc' || (d.sort === 'code' && sort.value !== 'code_asc');
    sort.value = d.sort + (asc ? '_asc' : '_desc');
    render();
    results.querySelector('[data-sort="' + d.sort + '"]').focus({ preventScroll: true });
    return;
  }
  if (d.layout) {
    layoutChoice = d.layout;
    save('layout', d.layout);
    renderPage();
    pulse(b);
    return;
  }
  switch (b.id) {
    case 'clear':
      search.value = '';
      render();
      search.focus();
      break;
    case 'reset':
      resetFilters();
      break;
    case 'export':
      exportCSV();
      break;
    case 'discard':
      for (const id of [...comparison]) pick(id);
      break;
    case 'next-page-btn':
    case 'prev-page-btn':
      page += b.id === 'next-page-btn' ? 1 : -1;
      renderPage();
      $('.toolbar').scrollIntoView();
      results.querySelector('[data-code]')?.focus({ preventScroll: true });
      break;
  }
});
$('#menu').addEventListener('close', () => {
  if (!$('#menu').open) $('#rail').append($('#sidebar'));
});
narrow.onchange = () => {
  if (!narrow.matches) $('#menu').close();
};
mobile.onchange = () => {
  if (current) renderPage();
};
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !$('dialog[open]') && !event.target.matches('input,select,textarea')) {
    event.preventDefault();
    search.focus();
    search.select();
  }
});
form.onsubmit = (e) => {
  e.preventDefault();
  filters = Object.fromEntries(new FormData(form));
  $('#filters').close();
  render();
};
search.oninput = only.onchange = sort.onchange = () => render();
period.onchange = () => {
  current = periods.find((p) => p.key === period.value);
  render();
};
async function init() {
  try {
    const load = async (file) => {
      const res = await fetch('data/' + file + '.json');
      if (!res.ok) throw Error(file);
      return res.json();
    };
    const [meta, courses] = await Promise.all([load('metadata'), load('coursereg_data')]);
    if (!meta.periods.length || !Object.keys(courses).length) throw Error('No reports');
    db = courses;
    periods = meta.periods;
    $('#source').textContent =
      num(Object.keys(db).length) + ' indexed courses · Updated ' + meta.last_updated.slice(0, 10) + '.';
    if (meta.availability_checked)
      $('#source').textContent += ' NUSMods availability checked ' + meta.availability_checked + '.';
    current = periods.at(-1);
    period.replaceChildren(...[...periods].reverse().map((p) => new Option(periodLabel(p), p.key)));
    for (const faculty of meta.faculties) $('#faculty-select').add(new Option(faculty, faculty));
    const stored = (key) => {
      const list = read(key, []);
      return Array.isArray(list) ? list.filter((k) => Object.hasOwn(db, k)) : [];
    };
    saved = stored('saved');
    recent = stored('recent');
    setSort();
    render();
    openShared();
  } catch (err) {
    console.error(err);
    $('#results-count').textContent = 'Could not load course reports.';
    results.innerHTML = '<button class="outline" id="retry">Retry</button>';
    $('#retry').onclick = () => location.reload();
  }
}
let installPrompt;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  $('#install').hidden = false;
});
$('#install').onclick = async () => {
  await installPrompt.prompt();
  installPrompt = null;
  $('#install').hidden = true;
};
async function offline() {
  try {
    if (!('serviceWorker' in navigator)) throw Error();
    const worker = await navigator.serviceWorker.register('./sw.js');
    if (!worker.active) {
      const ready = navigator.serviceWorker.ready;
      let timer;
      try {
        await Promise.race([
          ready,
          new Promise((_, reject) => {
            timer = setTimeout(reject, 45000);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    $('#offline-state').textContent =
      'This tracker and its course reports are available offline on this device.';
  } catch {
    $('#offline-state').textContent =
      'Offline setup failed. Reopen online using HTTPS or localhost and allow site storage.';
  }
}
document.addEventListener('DOMContentLoaded', () => {
  init();
  offline();
});
