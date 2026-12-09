/*
 * COSMOLIS MVP — интерфейс.
 * Хранение: localStorage, ключ "cosmolis.v1". Структура разделяет
 *   profile  — дата рождения и настройки (из неё вычисляется символика, сама символика не хранится);
 *   facts    — фактические данные пользователя (самооценки, цели, привычки, заметки).
 */
(function () {
  'use strict';
  var N = window.Numerology, C = window.Content;
  var KEY = 'cosmolis.v1';
  var view = document.getElementById('view');
  var tabsEl = document.getElementById('tabs');

  // ---------- состояние ----------
  function emptyState() {
    return { version: 1,
      profile: { birthDate: null, vedic: false, createdAt: null },
      facts: { balance: [], goals: [], habits: [], habitLog: {}, journal: {} } };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 1) return s; } catch (e) {}
    return emptyState();
  }
  var state = load();
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  // ---------- утилиты ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function addDays(isoStr, k) { var p = isoStr.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + k); return iso(d); }
  function fmt(isoStr) { var p = isoStr.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function uid() { return Math.random().toString(36).slice(2, 10); }
  var MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800);
  }
  function areaName(id) { var a = C.LIFE_AREAS.filter(function (x) { return x.id === id; })[0]; return a ? a.name : '—'; }
  function arche(n) { return C.ARCHETYPES[n] || C.ARCHETYPES[N.reduce(n)]; }
  function lifeScore(values) {
    var ids = C.LIFE_AREAS.map(function (a) { return a.id; });
    var sum = ids.reduce(function (s, id) { return s + (values[id] || 0); }, 0);
    return Math.round(sum / ids.length * 10);
  }

  // ---------- навигация ----------
  var TABS = [
    { id: 'blueprint', ico: '✦', name: 'Blueprint' },
    { id: 'balance', ico: '◎', name: 'Баланс' },
    { id: 'plan', ico: '✓', name: 'План' },
    { id: 'calendar', ico: '▦', name: 'Календарь' },
    { id: 'report', ico: '↗', name: 'Отчёт' },
    { id: 'settings', ico: '⚙', name: 'Данные' }
  ];
  var current = 'blueprint';
  var calCursor = null, calSelected = null;

  function go(id) { current = id; render(); window.scrollTo(0, 0); }

  function renderTabs() {
    if (!state.profile.birthDate) { tabsEl.hidden = true; return; }
    tabsEl.hidden = false;
    tabsEl.firstElementChild.innerHTML = TABS.map(function (t) {
      return '<button data-tab="' + t.id + '" class="' + (t.id === current ? 'on' : '') + '"><span class="ico">' + t.ico + '</span>' + t.name + '</button>';
    }).join('');
  }
  tabsEl.addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });

  function render() {
    renderTabs();
    view.onclick = null;
    if (!state.profile.birthDate) return renderOnboarding();
    ({ blueprint: renderBlueprint, balance: renderBalance, plan: renderPlan,
       calendar: renderCalendar, report: renderReport, settings: renderSettings })[current]();
  }

  // ---------- онбординг ----------
  function renderOnboarding() {
    view.innerHTML =
      '<section class="hero"><div class="orb"></div>' +
      '<h1>Ваш цифровой двойник начинается с одной даты</h1>' +
      '<p class="muted">Введите дату рождения — и получите бесплатный символический blueprint: архетип, циклы и темы для самоанализа.</p></section>' +
      '<div class="card"><label for="bd">Дата рождения</label>' +
      '<input type="date" id="bd" min="1900-01-01" max="' + today() + '">' +
      '<p class="small muted" style="margin:10px 0 14px">Дата хранится только в вашем браузере. Вы можете удалить её в любой момент.</p>' +
      '<button class="btn" id="start" style="width:100%">Создать мой blueprint</button>' +
      '<div class="disclaimer">' + esc(C.DISCLAIMER) + '</div></div>';
    document.getElementById('start').onclick = function () {
      var v = document.getElementById('bd').value;
      if (!N.parseDate(v) || v > today()) { toast('Введите корректную дату рождения'); return; }
      state.profile.birthDate = v; state.profile.createdAt = new Date().toISOString(); save();
      current = 'blueprint'; render();
    };
  }

  // ---------- blueprint ----------
  function renderBlueprint() {
    var p = N.profile(state.profile.birthDate);
    var a = arche(p.lifePath);
    var pm = p.psychomatrix;
    var cells = [1, 4, 7, 2, 5, 8, 3, 6, 9].map(function (n) {
      var cnt = pm.counts[n];
      return '<div class="cell"><div class="d">' + (cnt ? new Array(cnt + 1).join(String(n)) : '—') + '</div><div class="t">' + esc(C.PSYCHO_CELLS[n]) + '</div></div>';
    }).join('');
    var pins = p.pinnacles.map(function (x, i) {
      var ch = p.challenges[i];
      return '<div class="seg ' + (x.index === p.currentPinnacle ? 'now' : '') + '">' +
        '<div class="small muted">' + x.fromAge + (x.toAge === null ? '+' : '–' + x.toAge) + ' лет</div>' +
        '<div class="num" style="font-size:28px">' + x.number + '</div>' +
        '<div class="small">' + esc(arche(x.number).name) + '</div>' +
        '<div class="small muted">испытание ' + ch.number + '</div></div>';
    }).join('');
    var curCh = p.challenges[p.currentPinnacle - 1];

    view.innerHTML =
      '<h1>Ваш символический blueprint</h1>' +
      '<p class="muted">Дата рождения: ' + fmt(state.profile.birthDate) + ' · возраст ' + p.age + '</p>' +
      '<div class="disclaimer">' + esc(C.DISCLAIMER) + '</div>' +

      '<div class="card sym"><span class="badge sym">Символика</span>' +
      '<div class="spread"><div><div class="small muted">Число жизненного пути</div><h2 style="margin:0">' + esc(a.name) + '</h2></div><div class="num">' + p.lifePath + '</div></div>' +
      '<p style="margin:10px 0">' + esc(a.strengths) + '</p>' +
      '<div class="tags">' + a.keywords.map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') + '</div></div>' +

      '<div class="grid g4">' +
      stat(p.birthNumber, 'Число рождения') + stat(p.personalYear, 'Личный год ' + new Date().getFullYear()) +
      stat(p.personalMonth, 'Личный месяц') + stat(p.personalDay, 'Личный день') + '</div><br>' +

      '<div class="card sym"><span class="badge sym">Личный год</span><p>' + esc(C.PERSONAL_YEAR[p.personalYear]) + '</p></div>' +

      '<div class="card sym"><span class="badge sym">Темы для исследования</span>' +
      '<h3>Ценности</h3><div class="tags" style="margin-bottom:12px">' + a.values.map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') + '</div>' +
      '<h3>Зона роста</h3><p class="muted" style="margin-bottom:12px">' + esc(a.growth) + '</p>' +
      '<h3>Возможные направления развития</h3><ul style="margin:0 0 12px 18px">' + a.directions.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
      '<h3>Вопрос для размышления</h3><p>' + esc(a.question) + '</p></div>' +

      '<div class="card sym"><span class="badge sym">Жизненные циклы</span><h3>Пиннаклы и испытания</h3>' +
      '<div class="timeline">' + pins + '</div>' +
      '<p class="small muted" style="margin-top:10px">Сейчас: цикл ' + p.currentPinnacle + '. ' + esc(C.CHALLENGE[curCh.number]) + '</p></div>' +

      '<div class="card sym"><span class="badge sym">Психоматрица Пифагора</span>' +
      '<p class="small muted" style="margin-bottom:10px">Рабочие числа: ' + pm.workingNumbers.join(' · ') + ' (метод: ' + (pm.method === 'classic' ? 'классический' : 'для рождённых с 2000 г.') + ')</p>' +
      '<div class="matrix">' + cells + '</div></div>' +

      (state.profile.vedic ?
        '<div class="card sym"><span class="badge sym">Ведическая нумерология</span><div class="grid g2">' +
        stat(p.vedic.psychic, 'Число души (мулянк)') + stat(p.vedic.destiny, 'Число судьбы (бхагьянк)') + '</div></div>' : '') +

      '<div class="card fact"><span class="badge fact">Следующий шаг</span><p>Символика — это зеркало для размышлений. Теперь оцените свою реальную жизнь: это займёт 1 минуту.</p><br>' +
      '<button class="btn" id="toBalance">Заполнить колесо баланса</button></div>';
    document.getElementById('toBalance').onclick = function () { go('balance'); };
  }
  function stat(n, label) { return '<div class="stat"><div class="num" style="font-size:30px">' + n + '</div><div class="label">' + esc(label) + '</div></div>'; }

  // ---------- колесо баланса ----------
  function wheelSVG(cur, des) {
    var cx = 160, cy = 160, R = 110, n = C.LIFE_AREAS.length;
    function pt(i, v) { var ang = (Math.PI * 2 * i / n) - Math.PI / 2; var r = R * v / 10; return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)]; }
    var grid = [2, 4, 6, 8, 10].map(function (v) {
      return '<polygon points="' + C.LIFE_AREAS.map(function (_, i) { return pt(i, v).join(','); }).join(' ') + '" fill="none" stroke="#2b3068"/>';
    }).join('');
    var axes = C.LIFE_AREAS.map(function (a, i) {
      var e = pt(i, 10), l = pt(i, 12.6);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="#2b3068"/>' +
        '<text x="' + l[0] + '" y="' + l[1] + '" text-anchor="middle" dominant-baseline="middle">' + esc(a.name) + '</text>';
    }).join('');
    function poly(vals, color, op) {
      return '<polygon points="' + C.LIFE_AREAS.map(function (a, i) { return pt(i, vals[a.id] || 0).join(','); }).join(' ') +
        '" fill="' + color + '" fill-opacity="' + op + '" stroke="' + color + '" stroke-width="2"/>';
    }
    return '<svg viewBox="0 0 320 320" width="100%" style="max-width:420px;display:block;margin:0 auto" role="img" aria-label="Колесо баланса">' +
      grid + axes + (des ? poly(des, '#f5c76b', 0.12) : '') + poly(cur, '#4fd1c5', 0.3) + '</svg>';
  }

  function lastBalance() { var b = state.facts.balance; return b.length ? b[b.length - 1] : null; }

  function renderBalance() {
    var last = lastBalance();
    var draft = last ? JSON.parse(JSON.stringify({ current: last.current, desired: last.desired }))
      : { current: {}, desired: {} };
    C.LIFE_AREAS.forEach(function (a) {
      if (draft.current[a.id] == null) draft.current[a.id] = 5;
      if (draft.desired[a.id] == null) draft.desired[a.id] = 8;
    });
    var first = state.facts.balance[0];

    function sliders() {
      return C.LIFE_AREAS.map(function (a) {
        return '<div class="slider"><div class="spread"><span>' + esc(a.name) + '</span><span><span style="color:var(--teal)" id="v-c-' + a.id + '">' + draft.current[a.id] + '</span> → <span style="color:var(--gold)" id="v-d-' + a.id + '">' + draft.desired[a.id] + '</span></span></div>' +
          '<input type="range" min="0" max="10" step="1" value="' + draft.current[a.id] + '" data-k="current" data-id="' + a.id + '" aria-label="' + esc(a.name) + ' сейчас">' +
          '<input type="range" class="desired" min="0" max="10" step="1" value="' + draft.desired[a.id] + '" data-k="desired" data-id="' + a.id + '" aria-label="' + esc(a.name) + ' желаемое"></div>';
      }).join('');
    }
    var hist = state.facts.balance.slice().reverse().map(function (s) {
      return '<div class="item"><div class="grow">' + fmt(s.date) + '</div><div>сейчас <b>' + lifeScore(s.current) + '</b> · цель <b>' + lifeScore(s.desired) + '</b></div></div>';
    }).join('');

    view.innerHTML =
      '<h1>Колесо баланса</h1><p class="muted">Ваша самооценка удовлетворённости в 8 сферах: от 0 до 10. Это фактические данные — они не вычисляются из даты рождения.</p><br>' +
      '<div class="card fact"><span class="badge fact">Факты · самооценка</span>' +
      '<div id="wheel"></div><div class="legend"><span><i style="background:#4fd1c5"></i>Сейчас</span><span><i style="background:#f5c76b"></i>Желаемое</span></div>' +
      '<div class="grid g3" style="margin-top:14px">' +
      '<div class="stat"><div class="num" id="sc" style="font-size:30px">0</div><div class="label">Life Score сейчас</div></div>' +
      '<div class="stat"><div class="num" id="sd" style="font-size:30px">0</div><div class="label">Желаемый Life Score</div></div>' +
      '<div class="stat"><div class="num" style="font-size:30px">' + (first ? lifeScore(first.current) : '—') + '</div><div class="label">Исходный (первый замер)</div></div>' +
      '</div></div>' +
      '<div class="card fact">' + sliders() +
      '<button class="btn" id="saveBal" style="width:100%">Сохранить замер на ' + fmt(today()) + '</button></div>' +
      (hist ? '<div class="card fact"><h3>История замеров</h3><div class="list">' + hist + '</div></div>' : '');

    function refresh() {
      document.getElementById('wheel').innerHTML = wheelSVG(draft.current, draft.desired);
      document.getElementById('sc').textContent = lifeScore(draft.current);
      document.getElementById('sd').textContent = lifeScore(draft.desired);
    }
    view.querySelectorAll('input[type=range]').forEach(function (inp) {
      inp.oninput = function () {
        draft[inp.dataset.k][inp.dataset.id] = +inp.value;
        document.getElementById('v-' + (inp.dataset.k === 'current' ? 'c' : 'd') + '-' + inp.dataset.id).textContent = inp.value;
        refresh();
      };
    });
    document.getElementById('saveBal').onclick = function () {
      var t = today(), list = state.facts.balance;
      var snap = { date: t, current: draft.current, desired: draft.desired };
      if (list.length && list[list.length - 1].date === t) list[list.length - 1] = snap; else list.push(snap);
      save(); toast('Замер сохранён'); renderBalance();
    };
    refresh();
  }

  // ---------- план: цели, привычки, действия ----------
  var ACTIONS = {
    health: ['20 минут прогулки без телефона', 'Лечь спать на 30 минут раньше'],
    career: ['Один час глубокой работы над главной задачей', 'Записать 3 навыка, которые хотите развить'],
    finance: ['Записать все траты за день', 'Определить одну сумму для накоплений в этом месяце'],
    love: ['Задать близкому человеку открытый вопрос и выслушать', 'Запланировать время вдвоём'],
    family: ['Позвонить родственнику просто так', 'Совместный ужин без гаджетов'],
    friends: ['Написать другу, с которым давно не общались', 'Предложить встречу на выходных'],
    growth: ['15 минут чтения по выбранной теме', 'Записать один вывод дня'],
    joy: ['Час на занятие, которое приносит радость', 'Сделать что-то впервые']
  };

  function gaps() {
    var last = lastBalance(); if (!last) return [];
    return C.LIFE_AREAS.map(function (a) { return { id: a.id, gap: (last.desired[a.id] || 0) - (last.current[a.id] || 0) }; })
      .filter(function (g) { return g.gap > 0; }).sort(function (x, y) { return y.gap - x.gap; }).slice(0, 3);
  }

  function streak(hid) {
    var s = 0, d = today();
    if ((state.facts.habitLog[d] || []).indexOf(hid) === -1) d = addDays(d, -1);
    while ((state.facts.habitLog[d] || []).indexOf(hid) !== -1) { s++; d = addDays(d, -1); }
    return s;
  }

  function renderPlan() {
    var t = today(), log = state.facts.habitLog[t] || [];
    var g = gaps();
    var areaOpts = C.LIFE_AREAS.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('');

    var suggestions = g.length ? g.map(function (x) {
      return '<div class="item"><div class="grow"><b>' + esc(areaName(x.id)) + '</b> <span class="small muted">разрыв ' + x.gap + '</span>' +
        ACTIONS[x.id].map(function (act) {
          return '<div class="row" style="margin-top:6px"><span class="grow small">' + esc(act) + '</span><button class="btn ghost sm" data-addhabit="' + esc(act) + '" data-area="' + x.id + '">+ привычка</button></div>';
        }).join('') + '</div></div>';
    }).join('') : '<p class="muted">Заполните колесо баланса, и здесь появятся действия для сфер с самым большим разрывом между «сейчас» и «хочу».</p>';

    var habits = state.facts.habits.map(function (h) {
      var on = log.indexOf(h.id) !== -1;
      return '<div class="item"><button class="check ' + (on ? 'on' : '') + '" data-toggle="' + h.id + '" aria-label="Отметить"></button>' +
        '<div class="grow"><div class="' + (on ? 'done' : '') + '">' + esc(h.title) + '</div><div class="small muted">' + esc(areaName(h.area)) + ' · серия ' + streak(h.id) + ' дн.</div></div>' +
        '<button class="btn ghost sm" data-delhabit="' + h.id + '">✕</button></div>';
    }).join('') || '<p class="muted">Привычек пока нет.</p>';

    var goals = state.facts.goals.map(function (gl) {
      return '<div class="item"><button class="check ' + (gl.done ? 'on' : '') + '" data-goal="' + gl.id + '" aria-label="Выполнено"></button>' +
        '<div class="grow"><div class="' + (gl.done ? 'done' : '') + '">' + esc(gl.title) + '</div><div class="small muted">' + esc(areaName(gl.area)) + (gl.target ? ' · до ' + fmt(gl.target) : '') + '</div></div>' +
        '<button class="btn ghost sm" data-delgoal="' + gl.id + '">✕</button></div>';
    }).join('') || '<p class="muted">Целей пока нет.</p>';

    view.innerHTML =
      '<h1>План эволюции</h1><p class="muted">Маленькие ежедневные действия, которые сокращают разрыв между текущей и желаемой жизнью.</p><br>' +
      '<div class="card fact"><span class="badge fact">Рекомендации</span><h3>Где разрыв больше всего</h3><div class="list">' + suggestions + '</div></div>' +
      '<div class="card fact"><span class="badge fact">Сегодня · ' + fmt(t) + '</span><h3>Привычки</h3><div class="list">' + habits + '</div>' +
      '<div class="row" style="margin-top:10px"><input type="text" id="hTitle" placeholder="Новая привычка" style="flex:2;min-width:160px"><select id="hArea" style="flex:1;min-width:120px">' + areaOpts + '</select><button class="btn sm" id="hAdd">Добавить</button></div></div>' +
      '<div class="card fact"><span class="badge fact">Цели и вехи</span><div class="list">' + goals + '</div>' +
      '<div class="row" style="margin-top:10px"><input type="text" id="gTitle" placeholder="Новая цель" style="flex:2;min-width:160px"><select id="gArea" style="flex:1;min-width:120px">' + areaOpts + '</select><input type="date" id="gDate" style="flex:1;min-width:140px"><button class="btn sm" id="gAdd">Добавить</button></div></div>';

    function addHabit(title, area) {
      if (!title.trim()) return;
      state.facts.habits.push({ id: uid(), title: title.trim(), area: area, createdAt: t }); save(); renderPlan();
    }
    document.getElementById('hAdd').onclick = function () { addHabit(document.getElementById('hTitle').value, document.getElementById('hArea').value); };
    document.getElementById('gAdd').onclick = function () {
      var title = document.getElementById('gTitle').value.trim(); if (!title) return;
      state.facts.goals.push({ id: uid(), title: title, area: document.getElementById('gArea').value, target: document.getElementById('gDate').value || null, done: false, createdAt: t, doneAt: null });
      save(); renderPlan();
    };
    view.onclick = function (e) {
      var el = e.target.closest('[data-toggle],[data-delhabit],[data-goal],[data-delgoal],[data-addhabit]'); if (!el) return;
      if (el.dataset.addhabit) { addHabit(el.dataset.addhabit, el.dataset.area); toast('Привычка добавлена'); return; }
      if (el.dataset.toggle) {
        var arr = state.facts.habitLog[t] = state.facts.habitLog[t] || [];
        var i = arr.indexOf(el.dataset.toggle); if (i === -1) arr.push(el.dataset.toggle); else arr.splice(i, 1);
      }
      if (el.dataset.delhabit) state.facts.habits = state.facts.habits.filter(function (h) { return h.id !== el.dataset.delhabit; });
      if (el.dataset.goal) state.facts.goals.forEach(function (gl) { if (gl.id === el.dataset.goal) { gl.done = !gl.done; gl.doneAt = gl.done ? t : null; } });
      if (el.dataset.delgoal) state.facts.goals = state.facts.goals.filter(function (gl) { return gl.id !== el.dataset.delgoal; });
      save(); renderPlan();
    };
  }

  // ---------- календарь ----------
  function renderCalendar() {
    view.onclick = null;
    var b = N.parseDate(state.profile.birthDate);
    var now = new Date();
    if (!calCursor) calCursor = { y: now.getFullYear(), m: now.getMonth() + 1 };
    if (!calSelected) calSelected = today();
    var y = calCursor.y, m = calCursor.m;
    var first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
    var offset = (first.getDay() + 6) % 7;
    var cells = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(function (h) { return '<div class="h">' + h + '</div>'; }).join('');
    for (var i = 0; i < offset; i++) cells += '<div class="d empty"></div>';
    for (var d = 1; d <= days; d++) {
      var id = y + '-' + pad(m) + '-' + pad(d);
      var cls = ['d']; if (id === today()) cls.push('today'); if (id === calSelected) cls.push('sel'); if (state.facts.journal[id]) cls.push('note');
      cells += '<div class="' + cls.join(' ') + '" data-day="' + id + '"><div class="n">' + d + '</div><div class="p">' + N.personalDay(b, y, m, d) + '</div></div>';
    }
    var sp = calSelected.split('-').map(Number);
    var pd = N.personalDay(b, sp[0], sp[1], sp[2]);
    var info = C.PERSONAL_DAY[pd];

    view.innerHTML =
      '<h1>Нумерологический календарь</h1><p class="muted">Число в клетке — символическая тема личного дня.</p><br>' +
      '<div class="card sym"><span class="badge sym">Символика</span>' +
      '<div class="spread" style="margin-bottom:10px"><button class="btn ghost sm" id="prev">←</button><div style="text-align:center"><b>' + MONTHS[m - 1] + ' ' + y + '</b><div class="small muted">личный месяц ' + N.personalMonth(b, y, m) + ' · личный год ' + N.personalYear(b, y) + '</div></div><button class="btn ghost sm" id="next">→</button></div>' +
      '<div class="cal">' + cells + '</div></div>' +
      '<div class="card sym"><span class="badge sym">' + fmt(calSelected) + ' · личный день ' + pd + '</span><h3>' + esc(info.theme) + '</h3><p>' + esc(info.prompt) + '</p></div>' +
      '<div class="card fact"><span class="badge fact">Факты · ваш дневник</span><label for="jr">Что на самом деле произошло в этот день, что вы чувствовали, какое решение приняли сами?</label>' +
      '<textarea id="jr">' + esc(state.facts.journal[calSelected] || '') + '</textarea><br><br><button class="btn sm" id="jsave">Сохранить запись</button>' +
      '<p class="small muted" style="margin-top:8px">Записи хранятся отдельно от символики. Сравнение с темами дня — только для вашей рефлексии, а не доказательство связи.</p></div>';

    document.getElementById('prev').onclick = function () { calCursor.m--; if (calCursor.m < 1) { calCursor.m = 12; calCursor.y--; } renderCalendar(); };
    document.getElementById('next').onclick = function () { calCursor.m++; if (calCursor.m > 12) { calCursor.m = 1; calCursor.y++; } renderCalendar(); };
    view.querySelectorAll('[data-day]').forEach(function (el) { el.onclick = function () { calSelected = el.dataset.day; renderCalendar(); }; });
    document.getElementById('jsave').onclick = function () {
      var v = document.getElementById('jr').value.trim();
      if (v) state.facts.journal[calSelected] = v; else delete state.facts.journal[calSelected];
      save(); toast('Сохранено'); renderCalendar();
    };
  }

  // ---------- отчёт ----------
  function renderReport() {
    view.onclick = null;
    var t = today(), days = [], i;
    for (i = 6; i >= 0; i--) days.push(addDays(t, -i));
    var H = state.facts.habits.length;
    var doneTotal = 0;
    var perDay = days.map(function (d) {
      var c = (state.facts.habitLog[d] || []).filter(function (id) { return state.facts.habits.some(function (h) { return h.id === id; }); }).length;
      doneTotal += c; return c;
    });
    var consistency = H ? Math.round(doneTotal / (H * 7) * 100) : 0;
    var goalsDone = state.facts.goals.filter(function (g) { return g.done; }).length;
    var goalsWeek = state.facts.goals.filter(function (g) { return g.done && g.doneAt && g.doneAt >= days[0]; }).length;
    var journalDays = days.filter(function (d) { return state.facts.journal[d]; }).length;
    var bal = state.facts.balance, first = bal[0], last = bal[bal.length - 1];
    var bars = days.map(function (d, k) {
      var pct = H ? Math.round(perDay[k] / H * 100) : 0;
      return '<div class="row small" style="margin-bottom:6px"><span style="width:60px" class="muted">' + fmt(d).slice(0, 5) + '</span><div class="bar" style="flex:1"><i style="width:' + pct + '%"></i></div><span style="width:40px;text-align:right">' + pct + '%</span></div>';
    }).join('');

    view.innerHTML =
      '<h1>Недельный отчёт</h1><p class="muted">' + fmt(days[0]) + ' — ' + fmt(t) + '. Только фактические данные: ваши отметки и самооценки.</p><br>' +
      '<div class="grid g4">' +
      stat(first ? lifeScore(first.current) : '—', 'Исходный Life Score') +
      stat(last ? lifeScore(last.current) : '—', 'Текущий Life Score') +
      stat(last ? lifeScore(last.desired) : '—', 'Желаемый Life Score') +
      stat(consistency + '%', 'Стабильность привычек') + '</div><br>' +
      '<div class="card fact"><span class="badge fact">Привычки по дням</span>' + (H ? bars : '<p class="muted">Добавьте привычки во вкладке «План».</p>') + '</div>' +
      '<div class="card fact"><span class="badge fact">Итоги</span><div class="list">' +
      '<div class="item"><div class="grow">Целей выполнено за неделю</div><b>' + goalsWeek + '</b></div>' +
      '<div class="item"><div class="grow">Целей выполнено всего</div><b>' + goalsDone + ' из ' + state.facts.goals.length + '</b></div>' +
      '<div class="item"><div class="grow">Дней с записью в дневнике</div><b>' + journalDays + ' из 7</b></div>' +
      '<div class="item"><div class="grow">Изменение Life Score с первого замера</div><b>' + (first && last ? signed(lifeScore(last.current) - lifeScore(first.current)) : '—') + '</b></div>' +
      '</div></div>' +
      '<div class="card"><h3>Вопрос недели</h3><p class="muted">Какое решение на этой неделе вы приняли сами, без подсказок — и что оно вам дало?</p></div>';
  }
  function signed(n) { return (n > 0 ? '+' : '') + n; }

  // ---------- данные и приватность ----------
  function renderSettings() {
    view.onclick = null;
    view.innerHTML =
      '<h1>Мои данные</h1><p class="muted">Вы полностью управляете своими данными. В MVP всё хранится только в этом браузере и никуда не отправляется.</p><br>' +
      '<div class="card"><h3>Профиль</h3><label for="bd2">Дата рождения</label><input type="date" id="bd2" value="' + esc(state.profile.birthDate) + '" max="' + today() + '"><br><br>' +
      '<label class="row" style="color:var(--text)"><input type="checkbox" id="ved" ' + (state.profile.vedic ? 'checked' : '') + ' style="width:auto"> Показывать ведическую нумерологию</label><br>' +
      '<button class="btn sm" id="saveP">Сохранить</button></div>' +
      '<div class="card"><h3>Экспорт</h3><p class="small muted" style="margin-bottom:10px">Скачать все свои данные в формате JSON.</p><button class="btn ghost sm" id="exp">Скачать JSON</button></div>' +
      '<div class="card"><h3>Удаление</h3><p class="small muted" style="margin-bottom:10px">Удалить дату рождения, замеры, цели, привычки и дневник без возможности восстановления.</p><button class="btn danger sm" id="del">Удалить все данные</button></div>' +
      '<div class="disclaimer">' + esc(C.DISCLAIMER) + '</div>';
    document.getElementById('saveP').onclick = function () {
      var v = document.getElementById('bd2').value;
      if (!N.parseDate(v) || v > today()) { toast('Некорректная дата'); return; }
      state.profile.birthDate = v; state.profile.vedic = document.getElementById('ved').checked; save(); toast('Сохранено');
    };
    document.getElementById('exp').onclick = function () {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cosmolis-data-' + today() + '.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
    document.getElementById('del').onclick = function () {
      if (!confirm('Удалить все данные COSMOLIS с этого устройства?')) return;
      localStorage.removeItem(KEY); state = emptyState(); current = 'blueprint'; calCursor = null; calSelected = null; render();
    };
  }

  render();
})();
