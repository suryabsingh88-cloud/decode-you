// Stay Natural Learning, stage 1. No course text lives here: it all comes from the database after
// sign-in (course_get, learn_get), and the database decides who may see what.
(function () {
// Keep a handle on the client the shared store makes, so the companion can call its server function.
var SB = null;
if (window.supabase) { var make = window.supabase.createClient; window.supabase.createClient = function () { SB = make.apply(this, arguments); return SB; }; }
var S = window.supabaseStore(window.MYSPACE_CONFIG);
// The study companion is a server function; it needs the same sign-in as everything else.
S.tutor = S.tutor || function (text, week, preview) { return SB.functions.invoke('tutor', { body: { text: text, week: week, preview: preview } }).then(function (r) { if (r.error) throw r.error; return r.data; }); };
var C = null, X = null, K = [], EMAIL = null, PREVIEW = false, TAB = 'today', PICK = null, QUIZ = null, CARD = 0, FLIP = false, OPEN = null, FIND = '', FIRST = true, CHAT = [], ASKING = false, OPENED = {}, R = null, CHECKER = false, DEMO = false;
var app = document.getElementById('app');

function el(t, a, k) { var e = document.createElement(t); a = a || {}; for (var n in a) { var v = a[n]; if (n === 'text') e.textContent = v; else if (n === 'cls') e.className = v; else if (n.indexOf('on') === 0) e[n] = v; else if (v !== null && v !== undefined && v !== false) e.setAttribute(n, v === true ? '' : v); } (k || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
function card(k, cls) { return el('section', { cls: 'card ' + (cls || '') }, k); }
function eb(t) { return el('div', { cls: 'eb', text: t }); }
function h2(t) { return el('h2', { text: t }); }
function m(t) { return el('p', { cls: 'm', text: t }); }
function btn(t, fn, cls) { return el('button', { type: 'button', cls: 'btn ' + (cls || ''), onclick: fn }, [t]); }
function toast(t) { var d = el('div', { cls: 'toast', role: 'status', text: t }); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200); }
function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function https(u) { return /^https:\/\//.test(u || ''); }
var OFF = 'This part switches on once the new database tables are approved.';

function load() {
  return S.rpc('course_get', { preview: PREVIEW }).then(function (c) {
    C = c; if (!c) return draw();
    if (FIRST) { FIRST = false; TAB = c.staff ? 'teach' : 'today'; }
    return Promise.all([
      S.rpc('learn_get', { preview: PREVIEW }).then(function (x) { X = x; }, function (e) { console.warn(e); X = null; }),
      S.rpc('learn_content', { week: null, preview: PREVIEW }).then(function (k) { K = k || []; }, function (e) { console.warn(e); K = []; }),
      S.rpc('learn_record', { preview: PREVIEW }).then(function (r) { R = r; }, function (e) { console.warn(e); R = null; }),
      // The posture checker opens only for a sign-in that holds its key; the database decides, not this page.
      S.rows('sky_key').then(function (r) { CHECKER = r.some(function (x) { return x.id === 'posture'; }); }, function () { CHECKER = false; })
    ]).then(draw);
  });
}
// A write, then fresh data.
function save(name, args, b, said) {
  if (b) b.disabled = true;
  return S.rpc(name, args).then(function (r) { if (said) toast(said); return load().then(function () { return r; }); })
    .catch(function (e) { console.error(e); if (b) b.disabled = false; toast('Not saved. Please try again.'); throw e; });
}
function week(n) { return C.weeks.filter(function (w) { return w.n === n; })[0]; }
function shownWeek() { var w = week(PICK || C.week); return w && w.open ? w : C.weeks.filter(function (x) { return x.open; }).pop(); }
function parts(n) { return K.filter(function (k) { return k.n === n; }); }
// A little formatting for lesson text, built node by node (never as HTML): headings, lists, paragraphs.
// "Step 3: Name: Horse rider. Breath: In." came from a table row: show the row name, then one line for each column.
function row(text) {
  var li = el('li'), lead = text.match(/^([^:"“”]{1,48}):\s+(.+)$/);
  if (!lead) { li.textContent = text; return li; }
  li.appendChild(el('b', { text: lead[1] + ': ' }));
  var rest = lead[2], label = /(^|[.?!"”] )([A-Z][A-Za-z ()]{1,24}(?:\.\.\.)?): /g, cuts = [], m;
  if (!/^[A-Z][A-Za-z ()]{1,24}(\.\.\.)?: /.test(rest)) { li.appendChild(document.createTextNode(rest)); return li; }
  while ((m = label.exec(rest))) { cuts.push([m.index + m[1].length, m[2]]); label.lastIndex--; }
  cuts.forEach(function (c, i) {
    var from = c[0] + c[1].length + 2, to = i + 1 < cuts.length ? cuts[i + 1][0] : rest.length;
    li.appendChild(el('span', { cls: 'col' }, [el('i', { text: c[1] + ': ' }), rest.slice(from, to).trim()]));
  });
  return li;
}
function rich(text) {
  text = String(text).replace(/^### Lesson to read\s+/, '');
  var box = el('div', { cls: 'rich' }), list = null;
  String(text).split('\n').forEach(function (line) {
    var li = line.match(/^(- |\d+\. )(.*)$/);
    if (li) {
      var tag = li[1] === '- ' ? 'UL' : 'OL';
      if (!list || list.tagName !== tag) { list = el(tag.toLowerCase()); box.appendChild(list); }
      list.appendChild(row(li[2])); return;
    }
    list = null;
    if (!line.trim()) return;
    box.appendChild(line.indexOf('### ') === 0 ? el('h3', { text: line.slice(4) }) : el('p', { text: line }));
  });
  return box;
}
function lessonCards(w) {
  var all = parts(w.n); if (!all.length) return [];
  var fold = function (k, i) {
    var id = w.n + ':' + k.part, d = el('details', {}, [el('summary', {}, [k.title]), k.teacher ? rich(k.body) : checks(w.n, rich(k.body))]);
    d.open = OPENED[id] !== undefined ? OPENED[id] : i === 0 && !k.teacher;
    d.ontoggle = function () { OPENED[id] = d.open; };
    return d;
  };
  var mine = all.filter(function (k) { return !k.teacher; }), yours = all.filter(function (k) { return k.teacher; });
  var lesson = mine.length ? card([el('h1', { cls: 'printhead', text: 'Week ' + w.n + ': ' + w.title }), eb('Your lesson')].concat(mine.map(fold), [btn('Save as PDF', function () {
    lesson.classList.add('printme'); lesson.querySelectorAll('details').forEach(function (d) { d.open = true; });
    window.print(); lesson.classList.remove('printme');
  }, 'small')])) : null;
  return [lesson,
    yours.length ? card([eb('Teacher only'), m('Students never see these.')].concat(yours.map(fold))) : null];
}
function go(tab, n) { TAB = tab; if (n) { PICK = n; try { localStorage.setItem('learnWeek', n); } catch (e) {} } QUIZ = null; draw(); window.scrollTo(0, 0); }
function days() { var s = {}; ((R && R.days) || (X && X.days) || []).concat(((C && C.daily) || []).map(function (d) { return d.day; })).forEach(function (d) { s[d] = 1; }); return s; }

/* ---- Small, honest rewards: a petal for each practice day; rest days are fine ---- */
function petals() {
  var s = days(), now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - (now.getDay() + 6) % 7);
  var count = 0, row = el('div', { cls: 'week' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (l, i) {
    var d = new Date(mon); d.setDate(mon.getDate() + i); var on = s[iso(d)]; if (on) count++;
    return el('div', { cls: 'petal' + (on ? ' on' : '') + (iso(d) === iso(now) ? ' today' : '') }, [el('i'), l]);
  }));
  var line = count === 0 ? 'A new week. One short practice opens your first petal.' : count < 4 ? (4 - count) + (4 - count === 1 ? ' more day' : ' more days') + ' to reach your four this week. Rest days are part of it.' : 'Four or more days this week. That is a real habit growing.';
  return [eb('This week · ' + count + (count === 1 ? ' day' : ' days') + ' of practice'), row, m(line)];
}
function nextClass() { return ((X && X.classes) || []).filter(function (c) { return new Date(c.starts_at).getTime() + c.minutes * 60000 > Date.now(); })[0]; }
function when(t) { return new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); }

/* ---- Today ---- */
function today() {
  var w = shownWeek(), cw = week(C.week), nc = nextClass(), s = days(), did = s[iso(new Date())];
  var out = [el('h1', { text: 'Namaste' + (C.name ? ', ' + C.name.split(' ')[0] : '') }), el('p', { cls: 'sub', text: 'One small step today.' })];
  var next = !w ? null : !w.done ? ['Week ' + w.n + ' · ' + w.title, w.practice || w.theory, 'Open this week', function () { go('course', w.n); }]
    : X && X.cards.length ? ['Revision', X.cards.length + ' cards are ready to remember.', 'Revise now', function () { go('me'); }]
    : ['Practise', 'This week is done. Keep your breath practice going.', 'Start breathing', breath];
  if (next) out.push(card([eb('Your next step'), h2(next[0]), m(next[1]), btn(next[2], next[3], 'go')], 'hero'));
  out.push(card(petals().concat([X ? btn(did ? '✓ Practice noted today' : 'I practised today', function (e) {
    (R ? save('learn_day', { on_day: iso(new Date()), done: !did }, e.currentTarget, did ? 'Removed.' : 'A petal opened. Well done for showing up.') : save('learn_practised', { on_day: !did }, e.currentTarget)).catch(function () {});
  }, did ? 'on' : '') : null, btn('Breath Coach · in 4, out 8', breath)])));
  if (R) out.push(journalCard());
  if (X) out.push(card([eb('Next live class'), nc ? h2(nc.title) : m('No live class is on the timetable yet.'), nc ? m(when(nc.starts_at) + ' · ' + nc.minutes + ' minutes') : null,
    nc && https(nc.join_url) ? el('a', { cls: 'btn go', href: nc.join_url, target: '_blank', rel: 'noopener', text: 'Join class' }) : null, btn('Timetable and recordings', function () { go('live'); })]));
  if (cw && cw.open) out.push(card([eb('Teach one thing'), h2('Real-person mission'), m(cw.teaching || 'Show one thing you learned this week to a relative or friend, if they agree. Then note what they found hard.'), btn('Write what happened', function () { go('course', cw.n); })]));
  if (X && !X.health) out.push(card([eb('Before you practise'), h2('Health form'), m('Tell your teacher about injuries or conditions.'), btn('Fill it in', function () { go('me'); })]));
  return out;
}
function breath() {
  var box = el('div', { cls: 'over' }, [el('iframe', { title: 'Breath Coach', src: '../app-test/breath.html', allow: 'fullscreen; screen-wake-lock' })]);
  document.body.appendChild(box);
}
window.lnBreathClose = function () { var b = document.querySelector('.over'); if (b) b.remove(); load(); };
window.lnBreathLog = function (rounds, out, feel) { return S.rpc('course_log_breath', { rounds: rounds, out_count: out, feel: feel }).catch(function (e) { console.error(e); }); };

/* ---- Course: the living path, then the week ---- */
function path() {
  var h = 60 * C.weeks.length + 20, d = '', nodes = '';
  var at = function (i) { return [180 + 120 * Math.sin(i * 0.8), h - 40 - i * 60]; };
  C.weeks.forEach(function (w, i) {
    var p = at(i); d += (i ? ' L' : 'M') + p[0].toFixed(0) + ' ' + p[1];
    var fill = w.done ? '#6F6F2A' : w.open ? '#D9962F' : '#FFFBF2', side = p[0] > 180 ? -1 : 1;
    nodes += '<g data-n="' + w.n + '"' + (w.open ? ' tabindex="0" role="button" aria-label="Week ' + w.n + '"' : '') + '>'
      + (w.done ? [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="' + p[0] + '" cy="' + (p[1] - 22) + '" rx="7" ry="12" fill="#D9962F" opacity=".8" transform="rotate(' + a + ' ' + p[0] + ' ' + p[1] + ')"/>'; }).join('') : '')
      + '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (w.n === C.week ? 24 : 18) + '" fill="' + fill + '" stroke="' + (w.n === C.week ? '#A94309' : '#E7D3A3') + '" stroke-width="' + (w.n === C.week ? 4 : 2) + '"/>'
      + '<text x="' + p[0] + '" y="' + (p[1] + 5) + '" text-anchor="middle" font-size="14" font-weight="600" fill="' + (w.open || w.done ? '#fff' : '#6A5A3A') + '">' + w.n + '</text>'
      + '<text x="' + (p[0] + side * 34) + '" y="' + (p[1] + 5) + '" text-anchor="' + (side < 0 ? 'end' : 'start') + '" font-size="13" fill="#2A1E0A"></text></g>';
  });
  var box = el('div'); box.innerHTML = '<svg class="path" viewBox="0 0 360 ' + h + '"><path d="' + d + '" fill="none" stroke="#E7D3A3" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/>' + nodes + '</svg>';
  box.querySelectorAll('g[data-n]').forEach(function (g) {
    var w = week(+g.getAttribute('data-n')); g.querySelectorAll('text')[1].textContent = w.title;
    var open = function () { if (w.open) go('course', w.n); else toast('Week ' + w.n + ' opens later.'); };
    g.onclick = open; g.onkeydown = function (e) { if (e.key === 'Enter') open(); };
  });
  return box;
}
function video(u) {
  if (!https(u)) return null;
  var v = u.match(/^https:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d+)(?:\/|\?h=)?([0-9a-f]+)?/);
  if (v) return el('iframe', { cls: 'vid', title: 'Lesson video', src: 'https://player.vimeo.com/video/' + v[1] + (v[2] ? '?h=' + v[2] : ''), allow: 'fullscreen; picture-in-picture' });
  return el('a', { cls: 'btn', href: u, target: '_blank', rel: 'noopener', text: 'Watch the lesson' });
}
function course() {
  var done = C.weeks.filter(function (w) { return w.done; }).length, w = shownWeek();
  var out = [el('h1', { text: 'My course' }), el('p', { cls: 'sub', text: done + ' of 26 weeks done' }), el('div', { cls: 'bar' }, [el('i', { style: 'width:' + done / 0.26 + '%' })])];
  if (!w) return out.concat([card([m('Your first week has not opened yet.')])]);
  var head = [eb('Week ' + w.n + ' · ' + w.month), h2(w.title)];
  [['Philosophy class', w.theory], ['Practice class', w.practice], ['Audio', w.audio], ['Your teaching', w.teaching]].forEach(function (p) {
    if (p[1]) head.push(el('div', { cls: 'part' }, [el('small', { text: p[0] }), el('div', { text: p[1] })]));
  });
  head.push(video(w.video_url), https(w.audio_url) ? el('audio', { controls: true, controlslist: 'nodownload', preload: 'none', src: w.audio_url }) : null,
    w.lesson || !parts(w.n).length ? el('div', { cls: 'part' }, [el('small', { text: 'Lesson notes' }), el('div', { cls: w.lesson ? 'pre' : 'm', text: w.lesson || 'The lesson is still being written.' })]) : null,
    btn(w.done ? '✓ Week done. Tap to undo' : 'Mark this week done', function (e) { save('course_done', { week: w.n, done: !w.done }, e.currentTarget, w.done ? '' : 'Week ' + w.n + ' is in flower.').catch(function () {}); }, w.done ? 'on' : 'go'));
  out.push(card(head));
  out = out.concat(lessonCards(w));
  if (X) out.push(companion(w.n), quiz(w), task(w), ask(w.n));
  else out.push(card([eb('Quiz, task and questions'), m(OFF)]));
  out.push(card([eb('Your path'), m('Each finished week flowers. Tap a week to open it.'), path()]));
  return out;
}
function quiz(w) {
  // No wrong choices are ever shown: think first, then see the answer and say honestly whether you knew it.
  var qs = X.quiz.filter(function (q) { return q.n === w.n; }), res = X.results[w.n];
  if (!qs.length) return card([eb('Weekly quiz'), m('No quiz for this week yet.')]);
  if (!QUIZ || QUIZ.n !== w.n) return card([eb('Weekly quiz'), h2(qs.length + ' quick questions'), res ? m('Last time you knew ' + res.score + ' of ' + res.total + '.') : m('No marks to fear. It helps you remember.'),
    btn(res ? 'Try again' : 'Start quiz', function () { QUIZ = { n: w.n, picks: {}, shown: {}, done: false }; draw(); }, 'go')]);
  var k = [eb('Weekly quiz'), h2(QUIZ.done ? 'You knew ' + QUIZ.score + ' of ' + qs.length : 'Answer in your mind first')];
  qs.forEach(function (q) {
    var mine = QUIZ.picks[q.id];
    k.push(el('div', { cls: 'part' }, [el('h3', { text: q.q })].concat(!QUIZ.shown[q.id]
      ? [btn('Show answer', function () { QUIZ.shown[q.id] = true; draw(); }, 'small')]
      : [el('p', { cls: 'answer', text: q.options[0] }), el('div', { cls: 'row' }, [['Not yet', -1], ['I knew it', 0]].map(function (p) {
        var b = btn(p[0], function () { QUIZ.picks[q.id] = p[1]; draw(); }, 'small' + (mine === p[1] ? ' on' : ''));
        b.setAttribute('aria-pressed', String(mine === p[1])); b.disabled = QUIZ.done; return b;
      }))])));
  });
  k.push(QUIZ.done ? m('These are now revision cards. They come back just before you would forget.') : btn('Save my quiz', function (e) {
    if (Object.keys(QUIZ.picks).length < qs.length) return toast('Finish every question first.');
    var q = QUIZ; save('learn_quiz', { week: w.n, picks: q.picks }, e.currentTarget).then(function (d) { q.done = true; q.score = d.score; draw(); }).catch(function () {});
  }, 'go'));
  return card(k);
}
function task(w) {
  var t = el('textarea', { rows: 4, 'aria-label': 'My weekly task', placeholder: 'What did you practise or teach? What was hard?' }); t.value = X.tasks[w.n] || '';
  var j = parts(w.n).filter(function (k) { return k.part === 'journal'; })[0];
  return card([eb('Journal and weekly task'), j ? el('h3', { text: j.body }) : null, m('Your teacher can read this.'), t, btn(X.tasks[w.n] ? 'Update' : 'Send to my teacher', function (e) {
    if (!t.value.trim()) return toast('Write a line first.');
    save('learn_task', { week: w.n, answer: t.value.trim() }, e.currentTarget, 'Sent to your teacher.').catch(function () {});
  }, 'go')]);
}
function companion(n) {
  var t = el('textarea', { rows: 2, maxlength: 600, 'aria-label': 'Ask the study companion', placeholder: 'For example: what are the five koshas about?' });
  var send = btn(ASKING ? 'Thinking…' : 'Ask the companion', function () {
    var q = t.value.trim(); if (q.length < 2) return toast('Write your question first.');
    ASKING = true; CHAT.push({ q: q, a: '' }); var turn = CHAT[CHAT.length - 1]; draw();
    S.tutor(q, n, PREVIEW).then(function (r) { turn.a = r.reply; return r.passed ? load() : null; })
      .catch(function (e) { console.error(e); turn.a = 'I could not answer just now. Please try again, or use "Ask my teacher" below.'; })
      .then(function () { ASKING = false; draw(); });
  }, 'go');
  send.disabled = ASKING;
  return card([eb('Study companion · AI'), m('It is an AI. It answers from your course and sends health or hard questions to your teacher.')]
    .concat(CHAT.slice(-4).map(function (c) { return el('div', { cls: 'part' }, [el('h3', { text: c.q }), el('p', { cls: c.a ? 'pre' : 'm', 'aria-live': 'polite', text: c.a || 'Thinking…' })]); }), [t, send]));
}
function ask(n) {
  var t = el('textarea', { rows: 3, 'aria-label': 'Your question', placeholder: 'Ask your teacher' });
  var mine = X.questions.filter(function (q) { return q.week === n; });
  return card([eb('Ask my teacher'), t, btn('Send to my teacher', function (e) { if (t.value.trim().length < 2) return toast('Write your question first.'); save('learn_ask', { week: n, question: t.value.trim() }, e.currentTarget, 'Question sent.').catch(function () {}); })]
    .concat(mine.map(function (q) { return el('div', { cls: 'part' }, [el('h3', { text: q.question }), el('div', { cls: q.answer ? 'pre' : 'm', text: q.answer || 'Waiting for your teacher.' })]); })));
}

/* ---- Live ---- */
function live() {
  var out = [el('h1', { text: 'Live classes' }), el('p', { cls: 'sub', text: 'Times are shown in your own time zone.' })];
  if (!X) return out.concat([card([m(OFF)])]);
  var now = Date.now(), end = function (c) { return new Date(c.starts_at).getTime() + c.minutes * 60000; };
  var up = X.classes.filter(function (c) { return end(c) > now; }), past = X.classes.filter(function (c) { return end(c) <= now; }).reverse();
  var row = function (c, isPast) {
    var u = isPast ? c.recording_url : c.join_url;
    return el('div', { cls: 'part' }, [el('h3', { text: c.title }), m(when(c.starts_at) + ' · ' + c.minutes + ' min' + (c.group_name ? ' · ' + c.group_name : '')),
      https(u) ? el('a', { cls: 'btn small' + (isPast ? '' : ' go'), href: u, target: '_blank', rel: 'noopener', text: isPast ? 'Watch recording' : 'Join' }) : m(isPast ? 'Recording not added yet.' : 'Join link not added yet.'),
      isStaff() ? btn('Edit', function () { OPEN = c.id; go('teach'); }, 'small') : null]);
  };
  out.push(card([eb('Coming up')].concat(up.length ? up.map(function (c) { return row(c); }) : [m('No live class is on the timetable yet.')])));
  out.push(card([eb('Recordings')].concat(past.length ? past.map(function (c) { return row(c, true); }) : [m('Recordings appear here after each class.')])));
  return out;
}

/* ---- Library ---- */
function library() {
  var list = el('div', { cls: 'list' });
  var fill = function () {
    list.innerHTML = '';
    var f = FIND.toLowerCase(), hits = C.weeks.filter(function (w) { return !f || [w.title, w.theory, w.practice, w.audio, w.books, w.lesson].concat(parts(w.n).map(function (k) { return k.title + ' ' + k.body; })).join(' ').toLowerCase().indexOf(f) >= 0; });
    hits.forEach(function (w) {
      var media = [https(w.video_url) ? 'video' : '', https(w.audio_url) ? 'audio' : '', parts(w.n).length ? 'full lesson' : w.lesson ? 'notes' : ''].filter(Boolean).join(', ');
      list.appendChild(el('button', { type: 'button', cls: 'item' + (w.done ? ' done' : ''), disabled: !w.open, onclick: function () { go('course', w.n); } }, [el('i', { text: w.n }), el('span', {}, [w.title, el('small', { text: !w.open ? 'Opens later' : media || w.audio || 'Materials coming' })])]));
    });
    if (!hits.length) list.appendChild(m('Nothing found.'));
  };
  var q = el('input', { type: 'search', 'aria-label': 'Search lessons', placeholder: 'Search lessons, poses, themes', oninput: function () { FIND = q.value; fill(); } }); q.value = FIND; fill();
  return [el('h1', { text: 'Library' }), el('p', { cls: 'sub', text: 'Every lesson and material in one place.' }), card([q, list]), card([eb('Books'), m('The course books are still being prepared.')])];
}

/* ---- Me ---- */
function me() {
  var done = C.weeks.filter(function (w) { return w.done; }).length, s = Object.keys(days()).length;
  var res = X ? Object.keys(X.results).reduce(function (a, k) { a.s += X.results[k].score; a.t += X.results[k].total; return a; }, { s: 0, t: 0 }) : null;
  var out = [el('h1', { text: 'Me' }), card([eb('Measured progress'), el('div', { cls: 'list' }, [['Weeks completed', done + ' of 26'], ['Practice days, last 10 weeks', String(s)], ['Quiz recall', res && res.t ? Math.round(100 * res.s / res.t) + '%' : 'Not taken yet']]
    .map(function (r) { return el('div', { cls: 'item' }, [el('span', { text: r[0] }), el('b', { text: r[1] })]); }))])];
  if (!X) return out.concat([card([m(OFF)])]);
  var c = X.cards[CARD % Math.max(1, X.cards.length)];
  out.push(card([eb('Revision cards'), c ? el('h2', { text: c.q }) : m('Nothing to revise today. Take a quiz and cards will come back when it is time.'),
    c && FLIP ? el('p', { text: c.a }) : null, c && FLIP && c.why ? m(c.why) : null,
    c ? (FLIP ? el('div', { cls: 'row' }, [['I forgot', false], ['I knew it', true]].map(function (p) { return btn(p[0], function (e) { FLIP = false; save('learn_card', { card: c.id, knew: p[1] }, e.currentTarget).catch(function () {}); }, p[1] ? 'on' : ''); }))
      : btn('Show answer', function () { FLIP = true; draw(); }, 'go')) : null]));
  if (R) out.splice(2, 0, recordCard());
  out.push(healthForm());
  return out;
}
function healthForm() {
  var h = X.health || {}, f = {};
  var field = function (k, label) { f[k] = el('textarea', { rows: 2 }); f[k].value = (k === 'conditions' ? other : h[k]) || ''; return el('label', {}, [label, f[k]]); };
  var ok = el('input', { type: 'checkbox' }); ok.checked = !!X.health;
  // The same questions as the health form in Week 1 of the course.
  var ASK = ['Heart trouble, high or low blood pressure, or chest pain', 'Surgery in the last year, or an artificial hip, knee or shoulder', 'Back, neck, hip or knee problems, or very loose joints that slip out', 'Weak bones (osteoporosis), or a bone broken from a small fall', 'Pregnant, or gave birth recently', 'Epilepsy, fainting or dizziness', 'Asthma or breathing trouble, or ever had a collapsed lung', 'Glaucoma, a retina problem or other eye trouble', 'Diabetes, with insulin or tablets', 'Ever had a blood clot, or takes blood thinners', 'Being treated for any other physical or mental health condition, or taking medicine'];
  var ticked = (h.conditions || '').split('\n'), ticks = ASK.map(function (q) { var c = el('input', { type: 'checkbox' }); c.checked = ticked.indexOf('Yes: ' + q) >= 0; return c; });
  var other = ticked.filter(function (l) { return l.indexOf('Yes: ') !== 0; }).join('\n');
  var d = el('details', {}, [el('summary', {}, ['Health form', el('span', { text: X.health ? 'Saved' : 'Not filled in' })]),
    m('Tick anything that is true for you. If you tick one, tell your teacher before you practise, and ask your doctor if you are unsure.')].concat(ASK.map(function (q, i) { return el('label', { cls: 'check' }, [ticks[i], q]); }), [field('conditions', 'Anything else about your health'), field('injuries', 'Injuries or pain'), field('medicines', 'Medicines'), field('pregnancy', 'Pregnancy or recent birth or surgery'), field('emergency', 'Emergency contact name and number'),
    el('label', { cls: 'check' }, [ok, 'I agree that Stay Natural keeps these details so my course teacher can guide me safely. I can delete them here at any time. This is not medical advice.']),
    btn('Save health form', function (e) {
      if (!ok.checked) return toast('Tick the box to agree first.');
      var v = { consent: true }; Object.keys(f).forEach(function (k) { v[k] = f[k].value.trim(); });
      v.conditions = ASK.filter(function (q, i) { return ticks[i].checked; }).map(function (q) { return 'Yes: ' + q; }).concat(v.conditions ? [v.conditions] : []).join('\n');
      save('learn_health', { f: v }, e.currentTarget, 'Saved. Only your teacher can see it.').catch(function () {});
    }, 'go'),
    X.health ? btn('Delete my health details', function (e) { save('learn_health', { f: null }, e.currentTarget, 'Deleted.').catch(function () {}); }) : null]));
  return card([d]);
}

/* ---- Check my posture: opens the checker at the lesson's posture ----
   Only postures whose lesson version matches the checker's. The course's 12-step Sun Salutation is not the
   checker's nine-step one, so weeks 3 and 4 link to single positions. */
var CHECKS = [
  [1, 'Details for each position', [['tada', 'Mountain (Tadasana)']]],
  [3, 'Sun Salutation, steps 1 to 6', [['up', 'Step 1, arms up'], ['fold', 'Step 2, forward fold'], ['plank', 'Step 4, straight line'], ['child', 'Step 5, moon']]],
  [4, 'Sun Salutation, steps 7 to 12', [['updog', 'Step 7, chest up'], ['dog', 'Step 8, hips high'], ['child', 'Step 9, moon']]],
  [5, '1. Ardhakati', [['side', 'Side bend']]], [5, '2. Ardha Chakrasana', [['back', 'Back bend']]], [5, '3. Padahastasana', [['fold', 'Forward bend']]],
  [6, '1. Trikonasana', [['tri', 'Triangle']]],
  [7, '1. Vajrasana', [['vajra', 'Thunderbolt']]], [7, '2. Shashankasana', [['child', 'Moon']]], [7, '3. Paschimottanasana', [['pasch', 'Stretch of the back']]], [7, '4. Ushtrasana', [['camel', 'Camel']]],
  [9, '1. Bhujangasana', [['cobra', 'Cobra']]], [9, '2. Shalabhasana', [['locust', 'Locust']]],
  [11, '1. From bridge to wheel', [['bridge', 'Step A, bridge']]],
  [12, '1. Five ways to sit', [['seat', 'Seat, from the side'], ['seatf', 'Seat, from the front'], ['vajra', 'Thunderbolt']]],
  [12, '2. Hand mudras', [['gyan', 'Chin'], ['chinmaya', 'Chinmaya'], ['vishnu', 'Nasika']]],
  [18, 'Six standing postures', [['side', 'Side bend'], ['back', 'Back bend'], ['fold', 'Forward bend'], ['tri', 'Triangle']]],
  [19, 'Sitting postures', [['vajra', 'Thunderbolt'], ['child', 'Moon'], ['camel', 'Camel'], ['pasch', 'Stretch of the back']]],
  [19, 'Face-down postures', [['cobra', 'Cobra'], ['locust', 'Locust']]]];
function checks(n, box) {
  if (!CHECKER) return box;
  CHECKS.filter(function (c) { return c[0] === n; }).forEach(function (c) {
    var h = [].filter.call(box.querySelectorAll('h3'), function (x) { return x.textContent.indexOf(c[1]) === 0; })[0]; if (!h) return;
    var end = h.nextElementSibling; while (end && end.tagName !== 'H3') end = end.nextElementSibling;
    box.insertBefore(el('div', { cls: 'check-row noprint' }, [el('small', { text: 'Check my posture' }), el('div', { cls: 'row' }, c[2].map(function (p) {
      return btn(p[1], function () { posture(p[0]); }, 'small'); }))]), end);
  });
  return box;
}
function posture(id) {
  var said = el('span', { role: 'status', text: 'Opening the checker…' }), keep = btn('Save result', null, 'small go'), frame = el('iframe', { title: 'Posture checker', src: '../app-test/posture.html', allow: 'camera; fullscreen; screen-wake-lock' });
  var box = el('div', { cls: 'over split' }, [el('div', { cls: 'overbar' }, [btn('Close', close, 'small'), said, keep]), frame]), timer, tries = 0, example = false, last = null, saved = false;
  keep.hidden = true;
  function close() { clearInterval(timer); box.remove(); if (saved) load(); }
  keep.onclick = function () {
    keep.disabled = true;
    S.rpc('learn_posture', { pose: last.pose, pose_name: last.name, good: last.good, note: last.note }).then(function () { saved = true; keep.hidden = true; said.textContent = 'Saved to your practice record.'; })
      .catch(function (e) { console.error(e); keep.disabled = false; said.textContent = 'Not saved. Please try again.'; });
  };
  // Only a clear result of the person's own posture can be saved, and only when they press Save. No picture is kept.
  function read(d) {
    var title = d.getElementById('rt').textContent, n = title.match(/^(\d+) of (\d+) /), good = n ? n[1] === n[2] : title === 'Looks good from here';
    last = null; keep.hidden = true;
    if (d.getElementById('rep').hidden || example || !(n ? +n[1] : good || title === 'One thing to change')) { said.textContent = ''; return; }
    var line = d.querySelector('#cards .say');
    last = { pose: d.querySelector('.pose[aria-pressed=true]').dataset.p, name: d.getElementById('pn').textContent, good: good, note: n ? title : good || !line ? '' : line.textContent };
    said.textContent = ''; keep.hidden = false; keep.disabled = false;
  }
  timer = setInterval(function () {
    var w = frame.contentWindow, d = w && w.document; if (!d) return;
    if (w.__t && d.getElementById('rt')) {
      clearInterval(timer); w.__t.choose(id); said.textContent = '';
      d.getElementById('prac').scrollIntoView();
      d.addEventListener('click', function (e) {
        var a = e.target.closest('a[href="./"]'); if (a) { e.preventDefault(); return close(); }
        var b = e.target.closest('button'); if (!b) return;
        if (b.id === 'right' || b.id === 'wrong') example = true; else if (b.id === 'live' || b.id === 'pick') example = false;
        if (/^(right|wrong|live|pick)$/.test(b.id) || b.dataset.p) { last = null; keep.hidden = true; said.textContent = ''; }
      }, true);
      new w.MutationObserver(function () { read(d); }).observe(d.getElementById('cards'), { childList: true });
    } else if (++tries > 240) { clearInterval(timer); said.textContent = 'The checker did not open. Close and try again.'; }
  }, 250);
  document.body.appendChild(box);
}

/* ---- Practice record: days, journal, posture progress ---- */
function ago(k) { var d = new Date(); d.setDate(d.getDate() - k); return iso(d); }
function nice(day) { return new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); }
function streak(list) {
  var s = {}, now = 0, best = 0, run = 0, k = 0; list.forEach(function (d) { s[d] = 1; });
  for (k = s[ago(0)] ? 0 : 1; s[ago(k)]; k++) now++;
  for (k = 120; k >= 0; k--) { run = s[ago(k)] ? run + 1 : 0; best = Math.max(best, run); }
  return { now: now, best: best, month: list.filter(function (d) { return d > ago(28); }).length };
}
function inRow(n) { return n + (n === 1 ? ' day' : ' days'); }
function dots(list) {
  var s = {}, box = el('div', { cls: 'dots', role: 'img', 'aria-label': streak(list).month + ' practice days in the last 28' }); list.forEach(function (d) { s[d] = 1; });
  for (var k = 27; k >= 0; k--) box.appendChild(el('i', { cls: s[ago(k)] ? 'on' : '' }));
  return box;
}
function stats(rows) { return el('div', { cls: 'list' }, rows.map(function (r) { return el('div', { cls: 'item' }, [el('span', { text: r[0] }), el('b', { text: r[1] })]); })); }
// One line for each posture: how many checks, and the latest result.
function postures(list) {
  var by = {}, order = []; list.forEach(function (p) { if (!by[p.pose]) { by[p.pose] = []; order.push(p.pose); } by[p.pose].push(p); });
  return order.map(function (id) {
    var a = by[id], z = a[a.length - 1], good = a.filter(function (p) { return p.good; }).length;
    return el('div', { cls: 'part' }, [el('h3', { text: z.name }), el('div', { cls: 'marks', role: 'img', 'aria-label': good + ' of ' + a.length + ' looked good' }, a.slice(-10).map(function (p) { return el('i', { cls: p.good ? 'on' : '' }); })),
      m(good + ' of ' + a.length + (a.length === 1 ? ' check' : ' checks') + ' looked good · last ' + nice(iso(new Date(z.at)))), z.good ? null : m('Work on: ' + z.note)]);
  });
}
function pages(list) { return list.map(function (j) { return el('div', { cls: 'part' }, [el('small', { text: nice(j.day) + (j.shared ? ' · shared with teacher' : ' · only you') }), el('p', { cls: 'pre', text: j.body })]); }); }
function journalCard() {
  var day = iso(new Date()), had = R.journal.filter(function (j) { return j.day === day; })[0];
  var t = el('textarea', { rows: 3, maxlength: 4000, 'aria-label': 'Today in my journal', placeholder: 'How did your body, breath and mind feel?' }), c = el('input', { type: 'checkbox' });
  t.value = had ? had.body : ''; c.checked = !!had && had.shared;
  return card([eb('My journal · today'), t, el('label', { cls: 'check' }, [c, 'Share this page with my teacher']), btn(had ? 'Update' : 'Save', function (e) {
    if (!t.value.trim() && !had) return toast('Write a line first.');
    save('learn_journal', { on_day: day, words: t.value.trim(), share: c.checked }, e.currentTarget, !t.value.trim() ? 'Cleared.' : c.checked ? 'Saved. Your teacher can read it.' : 'Saved. Only you see it in the app.').catch(function () {});
  })]);
}
function recordCard() {
  var s = streak(R.days);
  return card([eb('My practice record'), stats([['Days in a row', inRow(s.now)], ['Longest run', inRow(s.best)], ['Last 28 days', inRow(s.month)]]), dots(R.days), m('Rest days are part of it. Your teacher sees your practice days and the posture results you save.'),
    el('details', {}, [el('summary', {}, ['Posture progress', el('span', { text: String(R.posture.length) })])].concat(R.posture.length ? postures(R.posture) : [m('Nothing saved yet.')])),
    el('details', {}, [el('summary', {}, ['Journal', el('span', { text: String(R.journal.length) })])].concat(R.journal.length ? pages(R.journal) : [m('Your pages appear here.')]))]);
}
// Made-up people, kept in this page only, so the teacher can see how the view works before anyone joins.
function examples() {
  var some = function (f) { var a = []; for (var k = 40; k >= 0; k--) if (f(k)) a.push(ago(k)); return a; }, p = function (k, pose, name, good, note) { return { at: new Date(Date.now() - k * 864e5).toISOString(), pose: pose, name: name, good: good, note: note || '' }; };
  return [
    { name: 'Example A', week: 6, done: 5, days: some(function (k) { return k % 7 !== 3 || k < 6; }), score: 44, total: 50, journal: [{ day: ago(1), body: 'Triangle felt easier on the left side today.', shared: true }], posture: [p(9, 'tri', 'Triangle', false, 'Keep both arms in one line'), p(5, 'tri', 'Triangle', false, 'Keep both arms in one line'), p(1, 'tri', 'Triangle', true), p(3, 'side', 'Standing side bend', true)] },
    { name: 'Example B', week: 6, done: 3, days: some(function (k) { return k % 3 === 0 && k > 0; }), score: 21, total: 30, journal: [], posture: [p(4, 'fold', 'Forward fold', false, 'Straighten your legs a little, if easy')] },
    { name: 'Example C', week: 6, done: 2, days: some(function (k) { return k > 11 && k % 2; }), score: 9, total: 20, journal: [], posture: [] }];
}
function progressCard() {
  var real = R.students || [], list = DEMO ? examples() : real;
  return card([eb(DEMO ? 'Student progress · made-up people' : 'Student progress')].concat(list.length ? list.map(function (s) {
    var k = streak(s.days), last = s.days[s.days.length - 1], quiet = !last || last < ago(7);
    return el('details', {}, [el('summary', {}, [s.name, el('span', { cls: quiet ? 'quiet' : '', text: quiet ? 'Quiet for a week' : inRow(k.now) + ' in a row' })]),
      stats([['Week', s.week + ' · ' + s.done + ' done'], ['Last 28 days', inRow(k.month)], ['Longest run', inRow(k.best)], ['Quiz recall', s.total ? Math.round(100 * s.score / s.total) + '%' : 'Not taken yet'], ['Last practice', last ? nice(last) : 'None yet']]), dots(s.days),
      el('div', { cls: 'eb', text: 'Posture progress' })].concat(s.posture.length ? postures(s.posture) : [m('No posture results saved yet.')], [el('div', { cls: 'eb', text: 'Shared journal' })], s.journal.length ? pages(s.journal) : [m('No shared pages.')]));
  }) : [m('No students added yet.')], [btn(DEMO ? 'Hide the made-up people' : 'Show with made-up people', function () { DEMO = !DEMO; draw(); }, 'small')]));
}

/* ---- Teacher ---- */
function isStaff() { return !!C.staff; }
function teach() {
  var out = [el('h1', { text: 'Teacher' }), el('p', { cls: 'sub', text: 'Who needs you this week.' }), btn('See the app as a student', function () { PREVIEW = true; TAB = 'today'; PICK = null; load(); }, 'go')];
  var rows = (C.students || []).map(function (s) {
    var quiet = !s.last || (Date.now() - new Date(s.last)) > 7 * 864e5, flag = s.feel === 'strained' || s.feel === 'stopped';
    return el('div', { cls: 'part' }, [el('h3', { text: s.name || s.email }), m('Week ' + s.week + ' · ' + s.done + ' done · daily page ' + s.practised + ' of 7 days'),
      el('p', { cls: 'eb', text: flag ? 'Breathing felt hard. Check in.' : quiet ? 'Quiet for a week. Send a kind note.' : 'Practising' })]);
  });
  out.push(card([eb('Students · ' + rows.length)].concat(rows.length ? rows : [m('No students added yet.')])));
  if (R) out.push(progressCard());
  if (C.role === 'teacher') {
    var p = {}, inp = function (k, label, type) { p[k] = el('input', { type: type || 'text' }); return el('label', {}, [label, p[k]]); };
    out.push(card([el('details', {}, [el('summary', {}, ['Add or change a student']), inp('person', 'Email', 'email'), inp('full_name', 'Name'), inp('grp', 'Batch or group'), inp('start_on', 'Start date (empty = today)', 'date'),
      btn('Save student', function (e) { save('course_save_person', { person: p.person.value, full_name: p.full_name.value, grp: p.grp.value, start_on: p.start_on.value || null }, e.currentTarget, 'Student saved.').catch(function () {}); }, 'go')])]));
  }
  if (!X) return out.concat([card([m(OFF)])]);
  var waiting = X.questions.filter(function (q) { return !q.answer; });
  out.push(card([eb('Questions waiting · ' + waiting.length)].concat(waiting.length ? waiting.map(function (q) {
    var a = el('textarea', { rows: 3, 'aria-label': 'Answer' });
    return el('div', { cls: 'part' }, [el('h3', { text: q.question }), m((q.who || '') + (q.week ? ' · week ' + q.week : '')), a, btn('Send answer', function (e) { if (a.value.trim()) save('learn_answer', { qid: q.id, answer: a.value.trim() }, e.currentTarget, 'Answer sent.').catch(function () {}); }, 'small')]);
  }) : [m('Nothing waiting.')])));
  var work = X.work || [], hs = X.healthAll || [];
  out.push(card([eb('Weekly tasks and health notes'), el('details', {}, [el('summary', {}, ['Tasks sent', el('span', { text: String(work.length) })])].concat(work.map(function (t) { return el('div', { cls: 'part' }, [el('h3', { text: t.who + ' · week ' + t.week }), el('p', { cls: 'pre', text: t.answer })]); }))),
    el('details', {}, [el('summary', {}, ['Health forms', el('span', { text: String(hs.length) })])].concat(hs.map(function (h) { return el('div', { cls: 'part' }, [el('h3', { text: h.name || 'Student' }), el('p', { cls: 'pre', text: [['Conditions', h.conditions], ['Injuries', h.injuries], ['Medicines', h.medicines], ['Pregnancy or surgery', h.pregnancy], ['Emergency', h.emergency]].filter(function (r) { return r[1]; }).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') || 'Nothing to report.' })]); })))]));
  var edit = X.classes.filter(function (c) { return c.id === OPEN; })[0] || {}, f = {};
  var field = function (k, label, type, val) { f[k] = el('input', { type: type || 'text' }); f[k].value = val || ''; return el('label', {}, [label, f[k]]); };
  var local = edit.starts_at ? new Date(new Date(edit.starts_at) - new Date(edit.starts_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  out.push(card([eb(edit.id ? 'Change live class' : 'Add a live class'), field('title', 'Title', 'text', edit.title), field('starts', 'Starts (your own time)', 'datetime-local', local), field('minutes', 'Minutes', 'number', edit.minutes || 60),
    field('grp', 'Batch (empty = everyone)', 'text', edit.group_name), field('join_url', 'Join link (https)', 'url', edit.join_url), field('recording_url', 'Recording link (https)', 'url', edit.recording_url),
    btn('Save class', function (e) {
      if (!f.title.value.trim() || !f.starts.value) return toast('Add a title and a start time.');
      OPEN = null; save('learn_save_class', { starts_at: new Date(f.starts.value).toISOString(), minutes: +f.minutes.value || 60, title: f.title.value, grp: f.grp.value, join_url: f.join_url.value.trim(), recording_url: f.recording_url.value.trim(), cid: edit.id || null }, e.currentTarget, 'Class saved.').catch(function () {});
    }, 'go'), edit.id ? btn('Delete this class', function (e) { if (e.currentTarget.textContent !== 'Tap again to delete') { e.currentTarget.textContent = 'Tap again to delete'; return; } OPEN = null; save('learn_delete_class', { cid: edit.id }, e.currentTarget, 'Deleted.').catch(function () {}); }) : null]));
  out.push(card([eb('Lessons and week opening'), m('Edit lesson words, video links and which weeks are open in the Learning tab of the test app.'), el('a', { cls: 'btn', href: '../app-test/', text: 'Open the test app' })]));
  return out;
}

/* ---- Frame ---- */
var ICON = { today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', course: '<path d="M5 20c0-5 14-4 14-9s-9-3-9-7"/><circle cx="10" cy="4" r="1.6"/><circle cx="5" cy="20" r="1.6"/>', live: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', library: '<path d="M4 4h6v16H4zM14 4h6v16h-6z"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>', teach: '<path d="M4 19V9M10 19V5M16 19v-7M3 21h18"/>' };
var NAMES = { teach: 'Teacher', today: 'Today', course: 'Course', live: 'Live', library: 'Library', me: 'Me' };
var VIEWS = { teach: teach, today: today, course: course, live: live, library: library, me: me };
function message(title, text, extra) { app.innerHTML = ''; app.appendChild(el('div', { cls: 'wrap' }, [el('h1', { text: title }), card([m(text)].concat(extra || []))])); }
function draw() {
  if (!C) return message('Not enrolled yet', 'This email is not on a course. Signed in as ' + EMAIL + '.', [btn('Use another email', function () { S.logout().then(start); })]);
  var tabs = (isStaff() ? ['teach'] : []).concat(['today', 'course', 'live', 'library', 'me']);
  if (tabs.indexOf(TAB) < 0) TAB = tabs[0];
  var y = window.scrollY, wrap = el('main', { cls: 'wrap' }, [el('header', {}, [el('b', { text: 'Stay Natural Learning' }), PREVIEW ? btn('Teacher view', function () { PREVIEW = false; TAB = 'teach'; load(); }, 'small') : null])].concat(VIEWS[TAB]()));
  app.innerHTML = ''; app.appendChild(wrap);
  app.appendChild(el('nav', {}, tabs.map(function (t) {
    var b = el('button', { type: 'button', 'aria-current': t === TAB ? 'page' : null, onclick: function () { FLIP = false; go(t); } });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t] + '</svg>'; b.appendChild(document.createTextNode(NAMES[t])); return b;
  })));
  window.scrollTo(0, y);
}
function signIn() {
  var email = el('input', { type: 'email', autocomplete: 'email' }), code = el('input', { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 8 });
  var codeRow = el('label', { hidden: true }, ['Code from the email', code]), said = m('');
  var go_ = btn('Email me a code', function () {
    var a = email.value.trim().toLowerCase(); if (!a) return;
    go_.disabled = true;
    (codeRow.hidden ? S.requestCode(a).then(function (r) { if (r.ok) { codeRow.hidden = false; go_.textContent = 'Sign in'; } said.textContent = r.ok ? 'Check your email for the code.' : r.message; })
      : S.verify(a, code.value.trim()).then(function (r) { if (r.ok) start(); else said.textContent = r.message; }))
      .catch(function () { said.textContent = 'That did not work. Please try again.'; }).then(function () { go_.disabled = false; });
  }, 'go');
  message('Stay Natural Learning', 'Sign in with the email you use for the Stay Natural app.', [el('label', {}, ['Email', email]), codeRow, go_, said]);
}
function start() {
  PREVIEW = false; FIRST = true;
  S.email().then(function (e) {
    EMAIL = e; if (!e) return signIn();
    try { PICK = +localStorage.getItem('learnWeek') || null; } catch (x) {}
    return load();
  }).catch(function (e) { console.error(e); message('Something went wrong', 'Your course did not load.', [btn('Try again', start)]); });
}
start();
})();
