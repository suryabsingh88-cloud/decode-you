/* Morning Reset: after a session there is always a countdown to the next 8 AM UK (Monday to Saturday).
   Who may rewatch is decided by the server (Yearly members, until midnight UK). Used by live My Space
   and the test app. Empty this file to undo. */
(function () {
  if (window.MRX) return; window.MRX = 1;
  var MR = null, AT = 0, n = 0;
  function el(t, cls, text) { var e = document.createElement(t); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function uk(t) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(t)).forEach(function (x) { p[x.type] = +x.value; });
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  function next(now) {
    var today = new Date(uk(now));
    for (var d = 0; d < 4; d++) {
      var g = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + d, 8);
      var t = g - (uk(g) - g);
      if (t > now && new Date(g).getUTCDay() !== 0) return t;
    }
  }
  function left(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function when(t) {
    var f = function (z) { return new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(t)).toUpperCase(); };
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long' }).format(new Date(t)) + ' ' + f('Europe/London') + ' UK, ' + f('Asia/Kolkata') + ' India';
  }
  function mode() {
    if (!MR) return '';
    if (MR.state === 'again') return 'replay';
    if (MR.state === 'ended' || MR.state === 'rest') return 'wait';
    if (MR.state === 'soon') return 'wait';
    return '';
  }
  function close() { var p = document.getElementById('pv'); if (p) p.remove(); }
  function watch() {
    var m = /vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/i.exec(MR.src || ''); if (!m) return;
    close();
    var p = el('div', 'pv'), h = el('div', 'pvh'), b = el('div', 'pvb'), x = el('button', 'pvx', '\u00d7'), f = el('iframe');
    p.id = 'pv'; p.setAttribute('data-mrx', '1'); x.setAttribute('aria-label', 'Close player'); x.onclick = close;
    f.src = 'https://player.vimeo.com/video/' + m[1] + '?dnt=1&title=0&byline=0&portrait=0&autoplay=1&playsinline=1' + (m[2] ? '&h=' + m[2] : '');
    f.title = 'Morning Reset'; f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    h.appendChild(el('span', '', 'Morning Reset')); h.appendChild(x); b.appendChild(f); p.appendChild(h); p.appendChild(b); document.body.appendChild(p);
  }
  function draw() {
    var c = document.getElementById('mrc'), k = mode();
    if (!c) return;
    if (k) build(c, k);
    /* the day's own title, such as "Mantra Class", replaces the standard heading */
    var h2 = c.querySelector('h2'), name = (MR && MR.title && MR.title !== 'Morning Reset') ? MR.title : 'Morning Reset with Surya';
    if (h2 && h2.textContent !== name) h2.textContent = name;
  }
  function build(c, k) {
    var key = k + ':' + n, t = next(Date.now());
    if (c.getAttribute('data-mrx') !== key) {
      c.setAttribute('data-mrx', key); c.textContent = '';
      c.appendChild(el('div', 'eb', 'Morning Reset'));
      c.appendChild(el('h2', '', 'Morning Reset with Surya'));
      if (k === 'replay') {
        c.appendChild(el('p', 'm', 'This morning\u2019s session is yours to watch until midnight UK time. It is part of your yearly plan.'));
        var w = el('button', 'btn go', 'Watch this morning\u2019s session'); w.onclick = watch; c.appendChild(w);
      }
      var box = el('div'); box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 12px;border-radius:16px;background:linear-gradient(135deg,#2D3A24,#6B785A);color:#FBF9F4;text-align:center';
      box.appendChild(el('span', '', 'Next Morning Reset starts in'));
      var b = el('b', 'mrx-t'); b.style.cssText = 'font:600 clamp(44px,14vw,72px)/1 "Cormorant Garamond",Georgia,serif;font-variant-numeric:lining-nums tabular-nums';
      box.appendChild(b); box.appendChild(el('span', 'mrx-w')); c.appendChild(box);
    }
    var a = c.querySelector('.mrx-t'), z = c.querySelector('.mrx-w'), av = left(t - Date.now()), zv = when(t);
    if (a.textContent !== av) a.textContent = av;
    if (z.textContent !== zv) z.textContent = zv;
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || e.data.type !== 'mr') return;
    MR = e.data; AT = Date.now(); n++; setTimeout(draw, 0);
  });
  setInterval(draw, 1000);
  /* after every listener has run, so a freshly drawn card is never judged by the old state */
  new MutationObserver(function () { setTimeout(draw, 0); }).observe(document.documentElement, { childList: true, subtree: true });
  window.parent.postMessage({ type: 'mrReq' }, '*');
})();
