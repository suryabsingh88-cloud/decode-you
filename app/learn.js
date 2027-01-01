// The Learning tab (yoga course). Loaded by app.html. No course text lives here: everything
// comes from the database after sign-in (course_get), and the database decides who may see what.
var LN = null, LNBUSY = false, LNERR = false, LNPREVIEW = false, LNPAGE = 'students', LNPICK = null, LNFOR = '', LNOPEN = null, LNROOT = null;
var LNKEYS = ['body', 'breath', 'mind', 'wisdom', 'joy'], LNNAMES = ['Body', 'Breath', 'Mind', 'Wisdom', 'Joy'];
var LNCOL = ['#C9743F', '#D99B26', '#8FA05A', '#6E9C97', '#E8C766'];
var LNMINE = { body: 0, breath: 0, mind: 0, wisdom: 0, joy: 0 };

// Same small helpers as app.html, whose own copies are private to it.
function el(t, a, k) { var e = document.createElement(t); a = a || {}; for (var n in a) { var v = a[n]; if (n === 'text') e.textContent = v; else if (n === 'cls') e.className = v; else if (n.indexOf('on') === 0) e[n] = v; else if (v !== null && v !== undefined && v !== false) e.setAttribute(n, v === true ? '' : v); } (k || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
function card(k) { return el('div', { cls: 'card' }, k); }

(function () {
  var c = document.createElement('style');
  c.textContent = [
    '.ln{display:flex;flex-direction:column;gap:16px}',
    '.ln h2{margin:0}.ln p{margin:0}',
    '.ln .bar2{height:10px;border-radius:9px;background:#E9DFCB;overflow:hidden}.ln .bar2 i{display:block;height:100%;background:#D99B26}',
    '.ln .seg{display:flex;gap:6px}.ln .seg button,.ln .pick button{flex:1;min-height:44px;border-radius:12px;border:1px solid #E1D7C5;background:#FFFDF8;color:inherit;font:inherit}',
    '.ln .seg button[aria-pressed=true],.ln .pick button[aria-pressed=true]{background:#556B3E;border-color:#556B3E;color:#fff}',
    '.ln .pick{display:flex;gap:6px;align-items:center}.ln .pick b{width:66px;flex:none;font-weight:600;font-size:14px}.ln .pick button{min-width:0;padding:0}',
    '.ln .part{border-top:1px solid #E1D7C5;padding-top:10px}.ln .part small{display:block;color:#A94B27;font-weight:600;font-size:13px}',
    '.ln .lesson{white-space:pre-wrap}',
    '.ln details{border-top:1px solid #E1D7C5;padding-top:6px}.ln summary{min-height:44px;display:flex;gap:8px;align-items:center;cursor:pointer}',
    '.ln summary b{font-weight:600}.ln summary span{margin-left:auto;font-size:13px;color:#61594B;text-align:right}',
    '.ln label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#61594B;margin:8px 0}',
    '.ln input,.ln textarea,.ln select{font:16px/1.4 inherit;width:100%;box-sizing:border-box;border:1px solid #cfc6af;border-radius:10px;padding:10px;background:#fff;color:#22281c}',
    '.ln audio{width:100%}.ln .flag{color:#A8460E;font-weight:600}',
    '.ln .wk{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;border-top:1px solid #E1D7C5;min-height:48px;color:inherit;font:inherit;padding:6px 0}',
    '.ln .wk i{font-style:normal;width:28px;flex:none;text-align:center}.ln .wk:disabled{opacity:.55}',
    '.lnmore{position:absolute;top:14px;right:14px;z-index:3;width:44px;height:44px;border-radius:50%;border:1px solid #E1D7C5;background:#FFFDF8;color:#2D3A24;display:grid;place-items:center}'
  ].join('');
  document.head.appendChild(c);
})();

function lnStore() { return window.parent.store; }
function lnBtn(text, fn, cls) { return el('button', { type: 'button', cls: 'btn ' + (cls || ''), onclick: fn }, [text]); }
function lnDraw() {
  if (!LNROOT) return;
  var y = window.scrollY; LNROOT.innerHTML = '';
  lnParts().forEach(function (n) { if (n) LNROOT.appendChild(n); });
  window.scrollTo(0, y);
}
function lnLoad() {
  LNBUSY = true; LNERR = false;
  return lnStore().rpc('course_get', { preview: LNPREVIEW }).then(function (d) {
    LN = d; LNBUSY = false;
    var t = d && d.daily.filter(function (x) { return x.day === new Date().toISOString().slice(0, 10); })[0];
    if (t) LNKEYS.forEach(function (k) { LNMINE[k] = t[k] || 0; });
    lnDraw();
  }).catch(function (e) { console.error(e); LNBUSY = false; LNERR = true; lnDraw(); });
}
// A write, then fresh data from the database.
function lnDo(name, args, button) {
  if (button) button.disabled = true;
  return lnStore().rpc(name, args).then(lnLoad).catch(function (e) {
    console.error(e); if (button) { button.disabled = false; button.textContent = 'Not saved. Try again'; }
  });
}
// app.html calls this on every redraw; the same element is handed back so typing is not lost.
function learnView() {
  if (!LNROOT) { LNROOT = el('div', { cls: 'ln' }); lnDraw(); }
  if (!LN && !LNBUSY && !LNERR) lnLoad();
  return [LNROOT];
}
function lnParts() {
  if (LNERR) return [card([el('p', { text: 'Your course did not load.' }), lnBtn('Try again', function () { lnLoad(); lnDraw(); })])];
  if (!LN) return [card([el('p', { cls: 'm', text: 'Opening your course…' })])];
  return LN.staff ? lnTeacher() : lnStudent();
}

/* ---- Student ---- */
function lnWeek(n) { return LN.weeks.filter(function (w) { return w.n === n; })[0]; }
function lnYogi() {
  var rings = [4, 3, 2, 1].map(function (i) { return '<ellipse cx="180" cy="122" rx="' + (62 + i * 26) + '" ry="' + (74 + i * 11) + '" fill="' + LNCOL[i] + '" opacity="' + (0.08 + LNMINE[LNKEYS[i]] * 0.13) + '"/>'; }).join('');
  var d = el('div', { style: 'border-radius:16px;background:radial-gradient(circle at 50% 45%,#F7E3B4,#F2EAD9 70%)' });
  d.innerHTML = '<svg viewBox="0 0 360 244" style="width:100%;height:auto;display:block" role="img" aria-label="Seated yogi with five layers">' + rings + '<g fill="' + (LNMINE.body ? LNCOL[0] : '#2D3A24') + '"><circle cx="180" cy="69" r="17"/><circle cx="180" cy="49" r="7"/><path d="M173 84h14v10c14 2 25 7 29 18l17 47c2 6-6 10-10 4l-20-37-2 34h-42l-2-34-20 37c-4 6-12 2-10-4l17-47c4-11 15-16 29-18z"/><path d="M180 156c34 0 74 14 76 26 1 10-34 13-76 8-42 5-77 2-76-8 2-12 42-26 76-26z"/></g></svg>';
  return d;
}
function lnWeekCard(w) {
  var k = [el('div', { cls: 'eb', text: 'Week ' + w.n + (w.n === LN.week ? ' · this week' : '') + ' · ' + w.month }), el('h2', { text: w.title })];
  [['Philosophy class', w.theory], ['Practice class', w.practice], ['Audio', w.audio], ['Your teaching', w.teaching]].forEach(function (p) {
    if (p[1]) k.push(el('div', { cls: 'part' }, [el('small', { text: p[0] }), el('div', { text: p[1] })]));
  });
  k.push(el('div', { cls: 'part' }, [el('small', { text: 'Lesson' }), el('div', { cls: w.lesson ? 'lesson' : 'm', text: w.lesson || 'The lesson words are still being written.' })]));
  if (/^https:\/\//.test(w.audio_url || '')) k.push(el('audio', { controls: true, controlslist: 'nodownload', preload: 'none', src: w.audio_url }));
  if (/^https:\/\//.test(w.video_url || '')) k.push(el('a', { cls: 'btn', href: w.video_url, target: '_blank', rel: 'noopener', text: 'Watch the lesson' }));
  k.push(lnBtn(w.done ? '✓ Done. Tap to undo' : 'Mark this week done', function (e) { lnDo('course_done', { week: w.n, done: !w.done }, e.currentTarget); }, w.done ? '' : 'go'));
  return card(k);
}
function lnStudent() {
  var done = LN.weeks.filter(function (w) { return w.done; }).length;
  var shown = lnWeek(LNPICK || LN.week); if (!shown || !shown.open) shown = LN.weeks.filter(function (w) { return w.open; }).pop();
  var today = card([el('div', { cls: 'eb', text: 'Living Yogi · today' }), el('h2', { text: 'Five layers, growing together' }), lnYogi()]
    .concat(LNKEYS.map(function (key, i) {
      return el('div', { cls: 'pick' }, [el('b', { text: LNNAMES[i] })].concat([1, 2, 3, 4, 5].map(function (v) {
        return el('button', { type: 'button', 'aria-label': LNNAMES[i] + ' ' + v + ' of 5', 'aria-pressed': String(LNMINE[key] === v), onclick: function () { LNMINE[key] = v; lnDraw(); } }, [String(v)]);
      })));
    }))
    .concat([el('p', { cls: 'm', text: '1 is hard today, 5 is very good.' }), lnBtn('Save today', function (e) {
      if (LNKEYS.some(function (k) { return !LNMINE[k]; })) { e.currentTarget.textContent = 'Tap a number on all five first'; return; }
      lnDo('course_log_day', { b: LNMINE.body, br: LNMINE.breath, m: LNMINE.mind, w: LNMINE.wisdom, j: LNMINE.joy }, e.currentTarget);
    }, 'go'), el('p', { cls: 'm', text: LN.daily.length + ' of the last 7 days filled in' })]));
  return [
    LN.role !== 'student' ? lnBtn('← Back to teacher view', function () { LNPREVIEW = false; LN = null; lnLoad(); lnDraw(); }) : null,
    card([el('div', { cls: 'eb', text: 'My course' }), el('h2', { text: 'Week ' + LN.week + ' of 26' }), el('div', { cls: 'bar2' }, [el('i', { style: 'width:' + (done / 0.26) + '%' })]), el('p', { cls: 'm', text: done + ' of 26 weeks done' })]),
    shown ? lnWeekCard(shown) : card([el('p', { text: 'Your first week has not opened yet.' })]),
    card([el('div', { cls: 'eb', text: 'Practice' }), el('h2', { text: 'Breath Coach' }), el('p', { cls: 'm', text: 'In for 4, out for 8. Ten rounds, no holding.' }), lnBtn('Start breathing', lnBreath, 'go')]),
    today,
    card([el('div', { cls: 'eb', text: 'All weeks' }), el('h2', { text: 'Your course map' })].concat(LN.weeks.map(function (w) {
      var b = el('button', { type: 'button', cls: 'wk', onclick: function () { LNPICK = w.n; lnDraw(); window.scrollTo(0, 0); } }, [el('i', { text: w.done ? '✓' : w.open ? String(w.n) : '🔒' }), el('span', { text: (w.open && !w.done ? '' : w.n + '. ') + w.title })]);
      b.disabled = !w.open; return b;
    })))
  ];
}

/* ---- Breath Coach, full screen with a way back ---- */
function lnBreath() {
  var box = el('div', { id: 'lnbreath', style: 'position:fixed;inset:0;z-index:90;background:#2D3A24' });
  box.appendChild(el('iframe', { title: 'Breath Coach', src: 'breath.html', allow: 'fullscreen; screen-wake-lock', style: 'border:0;width:100%;height:100%' }));
  document.body.appendChild(box);
}
window.lnBreathClose = function () { var b = document.getElementById('lnbreath'); if (b) b.remove(); lnLoad(); };
window.lnBreathLog = function (rounds, out, feel) { return lnStore().rpc('course_log_breath', { rounds: rounds, out_count: out, feel: feel }).catch(function (e) { console.error(e); }); };

/* ---- Teacher and helpers ---- */
function lnTeacher() {
  var seg = el('div', { cls: 'seg' }, [['students', 'Students'], ['map', 'Course map']].map(function (p) {
    return el('button', { type: 'button', 'aria-pressed': String(LNPAGE === p[0]), onclick: function () { LNPAGE = p[0]; lnDraw(); } }, [p[1]]);
  }));
  var preview = lnBtn('See what a new student sees', function () { LNPREVIEW = true; LNPICK = null; LN = null; lnLoad(); lnDraw(); });
  return [seg, preview].concat(LNPAGE === 'students' ? lnStudents() : lnMap());
}
function lnStudents() {
  var rows = LN.students.map(function (s) {
    var flag = s.feel === 'strained' || s.feel === 'stopped';
    return el('div', { cls: 'part' }, [el('b', { text: s.name || s.email }), el('div', { cls: 'm', text: (s.group ? s.group + ' · ' : '') + 'week ' + s.week + ' · ' + s.done + ' of 26 done · daily page ' + s.practised + ' of 7 days' }),
      el('div', { cls: flag ? 'flag' : 'm', text: flag ? (s.feel === 'strained' ? 'Breathing felt strained.' : 'Stopped breathing practice early.') + ' Check in.' : s.last ? 'Last active ' + s.last : 'No practice yet' })]);
  });
  var out = [card([el('div', { cls: 'eb', text: 'Student progress' }), el('h2', { text: LN.students.length + (LN.students.length === 1 ? ' student' : ' students') })].concat(rows))];
  if (LN.role === 'teacher') {
    var f = {}, inp = function (key, label, type) { f[key] = el('input', { type: type || 'text' }); return el('label', {}, [label, f[key]]); };
    out.push(card([el('details', {}, [el('summary', {}, [el('b', { text: 'Add or change a student' })]), inp('person', 'Email', 'email'), inp('full_name', 'Name'), inp('grp', 'Group (optional)'), inp('start_on', 'Start date (empty = today)', 'date'),
      lnBtn('Save student', function (e) { lnDo('course_save_person', { person: f.person.value, full_name: f.full_name.value, grp: f.grp.value, start_on: f.start_on.value || null }, e.currentTarget); }, 'go')])]));
  }
  out.push(card([el('div', { cls: 'eb', text: 'Coming next' }), el('p', { cls: 'm', text: 'Live-class questions, health notes and assessment marks are not built yet.' })]));
  return out;
}
function lnMap() {
  var groups = [];
  LN.students.forEach(function (s) { if (s.group && groups.indexOf(s.group) < 0) groups.push(s.group); });
  var who = el('select', { 'aria-label': 'Opening choice for', onchange: function (e) { LNFOR = e.currentTarget.value; lnDraw(); } },
    [['', 'Everyone']].concat(groups.map(function (g) { return ['g:' + g, 'Group: ' + g]; }), LN.students.map(function (s) { return [s.email, 'Student: ' + (s.name || s.email)]; }))
      .map(function (o) { var x = el('option', { value: o[0], text: o[1] }); if (o[0] === LNFOR) x.selected = true; return x; }));
  return [card([el('div', { cls: 'eb', text: 'Course map · draft' }), el('h2', { text: '26 weeks' }), el('label', {}, ['When weeks open, for', who]),
    el('p', { cls: 'm', text: '"By date" opens one new week every 7 days from the day each student starts.' })].concat(LN.weeks.map(function (w) {
    var rule = (LN.rules.filter(function (r) { return r.n === w.n && r.who === LNFOR; })[0] || {}).mode || '';
    var f = {}, field = function (key, label, area) { f[key] = el(area ? 'textarea' : 'input', area ? { rows: area } : { type: 'text' }); f[key].value = w[key] || ''; return el('label', {}, [label, f[key]]); };
    var sel = el('select', { onchange: function (e) { LNOPEN = w.n; lnDo('course_set_rule', { week: w.n, target: LNFOR, rule: e.currentTarget.value }); } },
      [['', 'By date'], ['open', 'Open now'], ['locked', 'Locked']].map(function (o) { var x = el('option', { value: o[0], text: o[1] }); if (o[0] === rule) x.selected = true; return x; }));
    var d = el('details', {}, [el('summary', {}, [el('b', { text: w.n + '. ' + w.title }), el('span', { text: rule === 'open' ? 'Open now' : rule === 'locked' ? 'Locked' : 'By date' })]),
      el('label', {}, ['This week opens', sel]), field('title', 'Title'), field('theory', 'Philosophy class', 3), field('practice', 'Practice class', 2), field('audio', 'Audio'), field('teaching', 'Teaching task', 2), field('lesson', 'Lesson words', 8), field('audio_url', 'Audio link (https)'), field('video_url', 'Video link (https)'),
      lnBtn('Save week ' + w.n, function (e) { var v = {}; Object.keys(f).forEach(function (k) { v[k] = f[k].value.trim(); }); LNOPEN = w.n; lnDo('course_save_week', { week: w.n, f: v }, e.currentTarget); }, 'go')]);
    if (LNOPEN === w.n) d.open = true;
    return d;
  })))];
}
