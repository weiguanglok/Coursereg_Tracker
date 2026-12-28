'use strict';
const modal = $('#course-modal');
let chart, course, metric, semester, round;
function urlFor(c) {
  const url = new URL(location.href);
  url.hash = new URLSearchParams({ course: c.code, period: current.key }).toString();
  return url.href;
}
function openShared() {
  if (!current) return;
  const params = new URLSearchParams(location.hash.slice(1));
  const code = params.get('course');
  if (!Object.hasOwn(db, code)) {
    if (modal.open) modal.close();
    return;
  }
  const selected = periods.find((p) => p.key === params.get('period'));
  if (selected) {
    current = selected;
    period.value = selected.key;
    render();
  }
  openCourse(code);
}
window.addEventListener('hashchange', openShared);
function dataTable(headers, rows, caption, extra = '') {
  return `<div class="scroll" tabindex="0" role="region" aria-label="${caption}"><table class="data ${extra}"><thead><tr>${headers.map((s) => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${rows
    .map(
      (cells) =>
        `<tr><th scope="row">${cells[0]}</th>${cells
          .slice(1)
          .map((v) => `<td>${v}</td>`)
          .join('')}</tr>`,
    )
    .join('')}</tbody></table></div>`;
}
function heatmap(courses) {
  const columns = ['Course', ...periods.map((p) => `${ay(p.ay)}<br>S${p.semester} R${p.round}`)];
  const rows = courses.map((c) => [
    esc(c.code),
    ...periods.map((p) => {
      const h = c.history[p.key];
      if (!h) return '—';
      const v = h.vacancy ? h.demand / h.vacancy : null;
      const strength = v === null ? 0 : v > 3 ? 4 : v > 1 ? 3 : v >= 0.8 ? 2 : 1;
      return `<span class="heat level${strength}" title="${periodLabel(p)} · ${num(h.demand)} applications for ${num(h.vacancy)} seats">${ratio(h)}</span>`;
    }),
  ]);
  return `<h3>Competition heatmap</h3><p class="sub">Darker blues indicate higher competition. A dash means no record.</p>${dataTable(columns, rows, 'Competition by registration round', 'heatmap')}`;
}
function trend(c, p) {
  const h = c.history[p.key],
    last = previous(c, p);
  if (!h) return 'No record for this round. Use the history controls below to check other periods.';
  if (!last) return 'No record for the same round last year.';
  const diff = h.demand - last.demand,
    gap = h.vacancy - last.vacancy;
  const phrase = (n, noun) =>
    n === 0
      ? 'Same ' + noun + ' count'
      : num(Math.abs(n)) + (n > 0 ? ' more ' : ' fewer ') + noun + (Math.abs(n) === 1 ? '' : 's');
  return (
    phrase(diff, 'application') +
    (last.demand ? ' (' + signed(Math.round((diff * 100) / last.demand)) + '%)' : '') +
    ' and ' +
    phrase(gap, 'seat').toLowerCase() +
    ' vs ' +
    ay(last.ay) +
    '.'
  );
}
function openCourse(code) {
  course = db[code];
  const c = course,
    r = c.history[current.key];
  recent = [code, ...recent.filter((k) => k !== code)].slice(0, 24);
  save('recent', recent);
  metric = 'competition';
  semester = current.semester;
  round = current.round;
  if (!Object.values(c.history).some((h) => h.semester === semester)) semester = 3 - semester;
  const historyRows = periods
    .filter((p) => c.history[p.key])
    .reverse()
    .map((p) => {
      const h = c.history[p.key];
      return [
        `${ay(p.ay)} S${p.semester} R${p.round}`,
        num(h.vacancy),
        num(h.demand),
        ratio(h),
        num(h.alloc_main),
        num(h.alloc_reserve),
        num(h.unalloc_quota),
        num(h.unalloc_clash),
        num(h.unalloc_workload),
        num(h.unalloc_others),
      ];
    });
  const classes = r?.classes.map((k) => [
    esc(k.class),
    num(k.vac),
    num(k.dem),
    ratio({ vacancy: k.vac, demand: k.dem }),
    ...['main', 'res', 'quota', 'clash', 'wl', 'oth'].map((field) => num(k[field])),
  ]);
  const headers = [
    'Seats',
    'Applications',
    'Competition',
    'Main',
    'Reserve',
    'Quota',
    'Clashes',
    'Workload',
    'Other',
  ];
  $('#modal-code').textContent = code;
  const tags = [
    c.faculty,
    c.dept,
    c.credits && c.credits + ' units',
    c.su && 'S/U eligible',
    c.cscu && 'CS/CU',
  ].filter(Boolean);
  $('#details').innerHTML =
    `<h2 id="modal-title">${esc(c.title)}</h2><p class="sub tags">${tags.map(esc).join(' · ')}</p>
 <div class="actions">${actions(c, true)}<button id="share">${icon('link')}Copy link</button><a id="nusmods-link" target="_blank" rel="noopener" href="https://nusmods.com/courses/${encodeURIComponent(code)}">NUSMods ${icon('external')}</a></div>
 <div class="row"><h3>${periodLabel(current)}</h3><button data-open="guide" aria-label="Round guide">${icon('info')}</button></div>
 <p>NUSMods · ${ay(current.ay)} ${offeringBadge(c)}</p>
 <div class="summary"><div><span>Vacancies</span><strong id="ms-vacancy">${num(r?.vacancy)}</strong></div>
 <div><span>Applications</span><strong>${num(r?.demand)}</strong></div>
 <div><span>Competition</span><strong id="ms-ratio">${ratio(r)}</strong></div>
 <div><span>Quota rejections</span><strong class="${r?.unalloc_quota ? 'loss' : ''}">${num(r?.unalloc_quota)}</strong></div></div>
 <p class="insight">${r ? seatStatus(r) + '. ' : ''}${trend(c, current)}</p>
 <div class="row"><h3>Registration history</h3><button data-open="priority" class="text">Allocation guide</button></div>
 <div class="chart-tools"><select id="semester" aria-label="History semester">${[1, 2].map((s) => `<option value="${s}">Semester ${s}</option>`).join('')}<option value="all">Timeline</option></select>
 <div class="seg" role="group" aria-label="History round">${[1, 2, 3].map((n) => `<button class="round-pill-btn" data-round="${n}">Round ${n}</button>`).join('')}</div></div>
 <div class="tabs">${Object.entries({
   competition: 'Competition',
   demand: 'Demand vs vacancy',
   allocation: 'Allocation',
 })
   .map(([k, v]) => `<button data-metric="${k}">${v}</button>`)
   .join('')}</div>
 <div class="plot"><canvas id="historicalChart" role="img"></canvas></div><p class="sub" id="chart-note"></p>
 ${heatmap([c])}
 <h3>Classes · ${periodLabel(current)}</h3>${classes?.length ? dataTable(['Class', ...headers], classes, 'Class breakdown') : '<p>No classes recorded for this round.</p>'}
 <h3>All reported rounds</h3>${dataTable(['Period', ...headers], historyRows, 'Allocation history')}
 <p class="sub">Main and reserve are allocations. Quota, clashes, workload and other are reported reasons for non-allocation.</p>`;
  const sem = $('#semester');
  sem.value = semester;
  sem.onchange = () => {
    semester = sem.value === 'all' ? 'all' : Number(sem.value);
    drawChart();
  };
  $('#share').onclick = async () => {
    try {
      await navigator.clipboard.writeText(urlFor(c));
      toast('Course link copied');
    } catch {
      window.prompt('Copy the course link', urlFor(c));
    }
  };
  if (!modal.open) show('course-modal');
  history.replaceState(null, '', urlFor(c));
  drawChart();
  for (const area of $$('.scroll:has(.heatmap)')) area.scrollLeft = area.scrollWidth;
}
modal.addEventListener('close', () => {
  if (modal.open) return;
  chart?.destroy();
  chart = null;
  if (location.hash.startsWith('#course='))
    history.replaceState(null, '', location.pathname + location.search);
  if (scope === 'recent' || scope === 'saved') {
    const focused = course.code;
    render(false);
    const button =
      $('#results [data-code="' + CSS.escape(focused) + '"]') || $('#results [data-code]') || search;
    button.focus();
  }
});
modal.addEventListener('click', (e) => {
  const d = e.target.closest('button')?.dataset;
  if (d?.metric || d?.round) {
    if (d.metric) metric = d.metric;
    else round = Number(d.round);
    drawChart();
  }
});
reduced.onchange = () => {
  if (modal.open) drawChart();
};
function drawChart() {
  chart?.destroy();
  chart = null;
  const timeline = semester === 'all';
  $('.chart-tools .seg').hidden = timeline;
  $$('[data-metric]').forEach((b) => b.setAttribute('aria-pressed', metric === b.dataset.metric));
  $$('[data-round]').forEach((b) => b.setAttribute('aria-pressed', round === Number(b.dataset.round)));
  const points = periods.filter((p) =>
    timeline ? course.history[p.key] : p.semester === semester && p.round === round,
  );
  const rows = points.map((p) => course.history[p.key]);
  const labels = points.map((p) =>
    timeline ? ay(p.ay).slice(2, 4) + ' S' + p.semester + 'R' + p.round : ay(p.ay),
  );
  const canvas = $('#historicalChart'),
    note = $('#chart-note');
  const css = getComputedStyle(document.body),
    color = (name) => css.getPropertyValue('--' + name).trim();
  const blue = color('chart'),
    muted = color('muted'),
    rule = color('line');
  const series = (label, field, fill) => ({
    label,
    data: rows.map((r) => (r ? r[field] : null)),
    backgroundColor: fill,
    maxBarThickness: 48,
    borderRadius: 3,
  });
  let datasets;
  if (metric === 'competition') {
    datasets = [
      {
        label: 'Applications per seat',
        data: rows.map((h) => (h?.vacancy ? h.demand / h.vacancy : null)),
        borderColor: blue,
        backgroundColor: blue,
        borderWidth: 2,
        pointRadius: 4,
        tension: 0,
      },
      {
        label: 'Capacity (1×)',
        data: points.map(() => 1),
        borderColor: muted,
        borderDash: [5, 4],
        borderWidth: 1,
        pointRadius: 0,
      },
    ];
    note.textContent = '1× means one application per seat. Missing rounds and zero vacancies have no ratio.';
  } else if (metric === 'demand') {
    datasets = [series('Applications', 'demand', blue), series('Vacancies', 'vacancy', color('neutral'))];
    note.textContent = 'Applications and available seats for each report.';
  } else {
    datasets = [
      series('Main allocations', 'alloc_main', blue),
      series('Reserve allocations', 'alloc_reserve', color('neutral')),
      series('Unallocated', 'unallocated', color('alert')),
    ];
    datasets[2].data = rows.map((h) =>
      h ? h.unalloc_quota + h.unalloc_clash + h.unalloc_others + h.unalloc_workload : null,
    );
    note.textContent = 'See the tables for quota, clash, workload and other reasons.';
  }
  const available = datasets.some(
    (s, i) => !(metric === 'competition' && i === 1) && s.data.some((n) => n != null),
  );
  canvas.parentElement.hidden = !available || !window.Chart;
  if (!available) {
    note.textContent =
      'No ' +
      (metric === 'competition' ? 'ratios' : 'records') +
      ' for this selection. Try another round or Timeline.';
    return;
  }
  if (!window.Chart) {
    note.textContent = 'Chart unavailable. See the tables below.';
    return;
  }
  canvas.setAttribute(
    'aria-label',
    metric +
      ' · ' +
      (timeline ? 'all active rounds' : 'semester ' + semester + ', round ' + round) +
      '. Data in the table below.',
  );
  try {
    chart = new Chart(canvas, {
      type: metric === 'competition' ? 'line' : 'bar',
      data: { labels, datasets },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        color: muted,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 8, color: muted } },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                ctx.dataset.label +
                ' ' +
                (metric === 'competition' ? ctx.parsed.y.toFixed(2) + '×' : num(ctx.parsed.y)),
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: muted, maxRotation: 0, maxTicksLimit: mobile.matches ? 4 : 8 },
          },
          y: {
            beginAtZero: true,
            grid: { color: rule },
            ticks: {
              color: muted,
              maxTicksLimit: 6,
              precision: metric === 'competition' ? 2 : 0,
              callback: (v) => num(v) + (metric === 'competition' ? '×' : ''),
            },
          },
        },
      },
    });
    enter(canvas, 0.15, 0);
  } catch (error) {
    canvas.parentElement.hidden = true;
    note.textContent = 'Chart unavailable. See the tables below.';
  }
}
function renderComparison() {
  const courses = comparison.map((code) => db[code]);
  const fields = [
    ['Availability', offeringText],
    ['Vacancies', (c) => num(c.history[current.key]?.vacancy)],
    ['Applications', (c) => num(c.history[current.key]?.demand)],
    ['Competition', (c) => ratio(c.history[current.key])],
    ['Seat gap', (c) => seatStatus(c.history[current.key])],
    ['Demand YoY', (c) => signed(demandChange(c, c.history[current.key]))],
    ['Quota rejections', (c) => num(c.history[current.key]?.unalloc_quota)],
  ];
  const rows = fields.map(([name, fn]) => [name, ...courses.map(fn)]);
  const headers = [
    'Course',
    ...courses.map(
      (c) =>
        `<button data-pick="${esc(c.code)}" aria-label="Remove ${esc(c.code)}">${esc(c.code)}${icon('x')}</button>`,
    ),
  ];
  $('#comparison').innerHTML = `<p>${periodLabel(current)} · ${courses.length} of 4 selected</p>
 <form id="add-course"><input type="text" placeholder="Enter a course code" aria-label="Course code" list="codes" required autocomplete="off"><datalist id="codes"></datalist><button class="primary" ${courses.length >= 4 ? 'disabled' : ''}>Add course</button></form>
 <p id="compare-help" role="status">Use the + beside a course or add its code here.</p>
 ${
   courses.length
     ? dataTable(headers, rows, 'Selected round') +
       heatmap(courses) +
       '<h3>Applications by round</h3>' +
       dataTable(
         ['Period', ...courses.map((c) => esc(c.code))],
         periods
           .slice()
           .reverse()
           .map((p) => [
             ay(p.ay) + ' S' + p.semester + ' R' + p.round,
             ...courses.map((c) => num(c.history[p.key]?.demand)),
           ]),
         'Applications by round',
       )
     : ''
 }`;
  const input = $('#add-course input');
  input.oninput = () => {
    const q = input.value.toUpperCase().trim();
    $('#codes').replaceChildren(
      ...Object.keys(db)
        .filter((k) => k.startsWith(q) && !comparison.includes(k))
        .slice(0, 12)
        .map((code) => new Option(db[code].title, code)),
    );
  };
  $('#add-course').onsubmit = (e) => {
    e.preventDefault();
    const code = input.value.toUpperCase().trim();
    if (!Object.hasOwn(db, code) || comparison.includes(code))
      $('#compare-help').textContent = comparison.includes(code)
        ? 'Already selected.'
        : 'No matching course code.';
    else if (comparison.length < 4) {
      pick(code);
      $('#add-course input').focus();
    }
  };
  const area = $('#comparison .scroll:has(.heatmap)');
  if (area) requestAnimationFrame(() => (area.scrollLeft = area.scrollWidth));
}
