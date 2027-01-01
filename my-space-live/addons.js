/* Extras for My Space on staynatural.world (31 Dec 2026). The Wix page loads this file, so these
   can be changed or switched off here without opening the Wix editor. If it fails, My Space is unchanged. */
(function () {
  var M = window.MS; if (!M || window.MSX) return;
  var el = M.el, card = M.card, ico = M.ico;
  var me = document.currentScript, base = (me && me.src ? me.src : 'https://decode.staynatural.world/my-space-live/addons.js').replace(/[^\/]*$/, '');
  function link(href) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
  link(base + 'nature.css'); link(base + 'addons.css');
  var n = document.createElement('script'); n.src = base + 'nature.js'; document.head.appendChild(n);

  var mr = document.createElement('script'); mr.src = base + 'mr-countdown.js'; document.head.appendChild(mr);

  var ABOUT = {
    'gayatri-mantra': 'The mantra of light. Sit quietly and let your day begin clear and bright.',
    'guru-mantra': 'For Jupiter, the teacher. A warm, steady chant for learning and gratitude.',
    'rahu-mantra': 'For Rahu. A focused chant for when your mind keeps running ahead.',
    'saturn-mantra': 'For Saturn, the patient one. A slow chant to steady and ground yourself.',
    'om-namah-shivaya': 'A simple chant of stillness. Listen quietly, or chant softly along.',
    'morning-meditation-level-1': 'A gentle first step. Sit, breathe and meet your morning calmly.',
    'relaxing-meditation': 'Let the day go. Sit back or lie down, soften and get ready to rest.'
  };
  var SECS = { 'gayatri-mantra': 661, 'guru-mantra': 604, 'rahu-mantra': 586, 'saturn-mantra': 589, 'om-namah-shivaya': 652, 'morning-meditation-level-1': 1371, 'relaxing-meditation': 968 };
  function soundCard(r, i) {
    var slug = String(r.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var pic = el('div', { cls: 'mc-pic mc-' + (i % 4) }, [/meditation/i.test(r.title || '') ? ico('lotus', 54, 1.3) : el('span', { cls: 'mc-om', 'aria-hidden': 'true', text: '\u0950' }), el('span', { cls: 'mc-play' }, [ico('play', 16)])]);
    if (ABOUT[slug]) { var img = el('img', { src: base + 'mantra/' + slug + '.jpg', alt: '', loading: 'lazy' }); img.onerror = function () { img.remove(); }; pic.appendChild(img); }
    var len = el('div', { cls: 'mc-len', text: SECS[slug] ? Math.round(SECS[slug] / 60) + ' min' : 'Audio' });
    var src = M.mediaSrc(r.link);
    return el('a', { cls: 'mc', href: src ? '#' : r.link, target: '_blank', rel: 'noopener', onclick: function (e) { if (src) { e.preventDefault(); M.openMedia(r.link, r.title); } } },
      [pic, el('div', { cls: 'mc-t', text: /^guru mantra$/i.test(r.title || '') ? r.title + ' (Jupiter)' : r.title }), len,
        el('div', { cls: 'mc-d', text: r.text || ABOUT[slug] || 'Sit comfortably, press play and listen or chant along softly.' })]);
  }
  /* Mantras and meditations move out of the "For you" list into picture cards. */
  function guidance(v) {
    var sounds = ((M.S && M.S.guidance) || []).filter(function (g) { return g.type === 'audio'; });
    if (!sounds.length) return v;
    var list = v.filter(Boolean), at = -1;
    list.forEach(function (c, i) { var e = c.querySelector && c.querySelector('.eb'); if (e && e.textContent === 'Listen and watch') at = i; });
    if (at < 0) return v;
    var titles = sounds.map(function (s) { return s.title; }), old = list[at];
    Array.prototype.slice.call(old.querySelectorAll('.row')).forEach(function (row) {
      var t = row.querySelector('.t'), m = row.querySelector('.m');
      if (t && m && /^Audio/.test(m.textContent) && titles.indexOf(t.textContent) >= 0) row.remove();
    });
    var cards = card([el('div', { cls: 'eb', text: 'Listen' }), el('h2', { text: 'Mantras and meditations' }), el('div', { cls: 'mcs' }, sounds.map(soundCard))]);
    list.splice.apply(list, [at, 1, cards].concat(old.querySelector('.row') ? [old] : []));
    return list;
  }

  var pick = { what: 'Morning meditation', time: '07:00', days: '' };
  function field(label, input) { return el('label', { cls: 'ax-f' }, [el('span', { text: label }), input]); }
  function select(key, opts) {
    var s = el('select', {}, opts.map(function (o) { return el('option', { value: o[1], text: o[0] }); }));
    s.value = pick[key]; s.onchange = function () { pick[key] = s.value; }; return s;
  }
  function remindCard() {
    var time = el('input', { type: 'time', value: pick.time }); time.onchange = function () { pick.time = time.value || '07:00'; };
    var open = function (app) {
      var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
      window.open(base + 'remind.html#' + new URLSearchParams({ app: app, what: pick.what, time: pick.time, days: pick.days, tz: tz }), '_blank', 'noopener');
    };
    return card([el('div', { cls: 'eb', text: 'Remind me' }), el('h2', { text: 'Set a daily reminder' }),
      el('p', { cls: 'm', text: 'Choose what and when, then save it to your phone calendar. Your phone reminds you.' }),
      field('What', select('what', [['Morning meditation', 'Morning meditation'], ['Relaxing meditation', 'Relaxing meditation'], ['My mantra', 'My mantra'], ['Calm music before sleep', 'Calm music before sleep'], ['Daily check-in', 'My daily check-in']])),
      field('Time', time),
      field('How often', select('days', [['Every day', ''], ['Monday to Friday', 'MO,TU,WE,TH,FR'], ['Weekends', 'SA,SU'], ['Sundays only', 'SU']])),
      el('button', { cls: 'btn go', onclick: function () { open('google'); } }, ['Add to Google Calendar']),
      el('button', { cls: 'btn', onclick: function () { open('ics'); } }, ['Add to iPhone or other calendar'])]);
  }
  var HELP = [
    ['A mantra or video does not play', 'Turn the volume up and switch silent mode off. Then close My Space fully and open it again.'],
    ['Something new is not showing', 'Close the tab or app completely and open My Space again. Pull down to refresh if you can.'],
    ['I cannot log in', 'Use the same email address you joined or booked with. If it still does not open, message Surya with that email.'],
    ['My plan, payment or renewal', 'Message Surya on WhatsApp below, or write to care@staynatural.world. Nothing changes on your account until a person has checked it.'],
    ['A health question', 'My Space cannot answer health questions. Message Surya. In an emergency call your local emergency number.']
  ];
  function helpCard() {
    return card([el('div', { cls: 'eb', text: 'Help' }), el('h2', { text: 'Stuck with something?' })].concat(HELP.map(function (h) {
      return el('details', { cls: 'how' }, [el('summary', { text: h[0] }), el('p', { cls: 'm', text: h[1] })]);
    })));
  }
  window.MSX = {
    guidance: guidance,
    more: function (v) { var out = v.slice(), note = out.pop(); return out.concat([remindCard(), helpCard(), M.waCard(), note]); }
  };
  if (M.S) M.render();
})();
