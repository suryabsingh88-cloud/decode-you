// Answers the My Space screens' messages (the job the Wix page code does on the live site).
(function () {
  const cfg = window.MYSPACE_CONFIG;
  const store = window.store = cfg.supabaseUrl ? window.supabaseStore(cfg) : window.demoStore();
  const REPORTS = ['81c2dab7-a679-469a-98a7-f79adb7d6cc0', '59a83f94-284b-46dc-acd5-313b48dd282e'], YEAR = REPORTS[1];
  const $ = (id) => document.getElementById(id), frame = $('app');
  const send = (m) => frame.contentWindow.postMessage(m, '*');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const month = (ym) => new Date(ym + '-01T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });

  // Same choice as the live site: fits the time of day, Sunday lines only on Sundays.
  function dailyLine(lines, day, hour, email) {
    const tod = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening', sun = new Date(day + 'T12:00:00Z').getUTCDay() === 0;
    let pool = lines.filter((l) => { const w = String(l.when_of_day || '').toLowerCase(); return (!w || w === tod || w === 'any') && (!l.sunday_only || sun); });
    const only = pool.filter((l) => l.sunday_only); if (sun && only.length) pool = only;
    let h = 0; for (const c of email + day) h = (h * 31 + c.charCodeAt(0)) | 0;
    return pool.length ? pool[Math.abs(h) % pool.length].body : '';
  }
  // "Your Living Sky": only the signed-in member's own birth details come back (row level security).
  async function mySky() { try { const r = (await store.rows('birth_sky'))[0]; return r ? r.data : null; } catch (e) { return null; } }
  function closeSky() { const box = $('skyBox'); if (box) box.remove(); window.SKY_LOCK = null; }
  async function openSky() {
    const data = (await member()) && (await mySky()); if (!data) return;
    closeSky(); window.SKY_LOCK = data;
    const box = document.createElement('div'); box.id = 'skyBox';
    box.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#11160e;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
    const back = document.createElement('button'); back.type = 'button'; back.textContent = '\u2190 Back to My Space'; back.onclick = closeSky;
    back.style.cssText = 'align-self:flex-start;width:auto;margin:8px;padding:8px 14px;border:0;border-radius:8px;background:#FAF6EE;color:#2D3A24;font:600 14px system-ui,sans-serif';
    const view = document.createElement('iframe'); view.title = 'Your Living Sky'; view.src = 'sky.html'; view.allow = 'fullscreen'; view.style.cssText = 'flex:1;border:0;width:100%';
    box.append(back, view); document.body.appendChild(box);
  }
  addEventListener('myspace-auth', closeSky);
  // An app left open overnight asks again on return, so the new day's check-in is offered.
  let shownDay = '';
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shownDay && shownDay !== today()) load(); });
  async function memberSpace() {
    if (!(await store.email())) return { visitor: true };
    // A member who has just renewed is still "lapsed" here until Wix is asked again.
    if (!(await store.hasAccess())) {
      let failed = false;
      if (store.refresh) failed = (await store.refresh()) === false;
      if (!(await store.hasAccess())) {
        if (failed) return { access: 'none', unsure: true };
        const report = await store.rpc('my_report');
        return report ? { access: 'none', report } : { access: 'none' };
      }
    }
    const day = today(), ym = day.slice(0, 7), now = Date.now();
    shownDay = day;
    const nd = new Date(ym + '-01T12:00:00Z'); nd.setUTCMonth(nd.getUTCMonth() + 1); const nym = nd.toISOString().slice(0, 7);
    const [sessions, themes, mats, lines, guid, prof, checks, plans] = await Promise.all(['sunday_sessions', 'monthly_themes', 'practice_materials', 'daily_lines', 'client_guidance', 'client_profile', 'check_ins']
      .map((n) => store.rows(n)).concat(store.rpc('my_plans')));
    const nextS = sessions.filter((s) => Date.parse(s.session_date) >= now - 5400000).sort((a, b) => Date.parse(a.session_date) - Date.parse(b.session_date))[0];
    const past = sessions.filter((s) => Date.parse(s.session_date) < now - 5400000 && s.replay_link && s.session_date.slice(0, 7) === ym)
      .sort((a, b) => Date.parse(b.session_date) - Date.parse(a.session_date)).slice(0, 8).map((s) => ({ title: s.title || 'Sunday Reset', date: s.session_date, replay: s.replay_link, mins: s.minutes || 0 }));
    const t = themes.find((x) => x.month === ym), n = themes.find((x) => x.month === nym);
    const guidance = guid.map((g) => ({ type: g.kind, title: g.title || '', link: g.link || '', text: g.body || '', date: new Date(g.created_at || now).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), fresh: now - Date.parse(g.created_at || 0) < 7 * 86400000 }));
    const byDay = {}; checks.forEach((c) => { byDay[c.day] = c; });
    const week = []; for (let i = 6; i >= 0; i--) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - i); const r = byDay[d.toISOString().slice(0, 10)]; week.push(!!(r && r.practised)); }
    const best = plans.filter((p) => p.ends_at).sort((a, b) => Date.parse(b.ends_at) - Date.parse(a.ends_at))[0];
    return {
      access: 'member', course: await Promise.resolve().then(() => store.rpc('course_role')).catch(() => null), sky: !!(await mySky()), today: day, name: (prof[0] && prof[0].title) || 'Welcome', note: giftNote(plans) + ((prof[0] && prof[0].welcome_message) || ''),
      daily: dailyLine(lines, day, new Date().getHours(), String(await store.email() || '').toLowerCase()),
      sunday: nextS ? { next: nextS.session_date, link: nextS.join_link || '' } : null,
      theme: t ? { month: month(ym), title: t.title || '', text: t.body || '', practices: String(t.practices || '').split('\n').filter(Boolean).map((l) => { const p = l.split('|'); return [p[0].trim(), (p[1] || 'leaf').trim()]; }), question: t.question || '' } : null,
      nextTheme: n ? { month: month(nym), title: n.title || '', teaser: n.teaser || n.body || '', starts: '' } : null,
      sessions: past,
      materials: mats.filter((m) => m.month === ym).map((m) => ({ title: m.title || '', sub: String(m.kind || '').toLowerCase() + (m.note ? ' · ' + m.note : ''), icon: /audio/i.test(m.kind) ? 'head' : /video/i.test(m.kind) ? 'video' : 'doc', link: m.link || '' })),
      guidance, newGuidance: guidance.filter((g) => g.fresh).length,
      checkin: { done: checks.filter((c) => String(c.day).startsWith(ym) && c.practised).length, total: Number(day.slice(8)), week, today: !!byDay[day], answers: byDay[day] ? { practised: byDay[day].practised, sleep: byDay[day].sleep || '', digestion: byDay[day].digestion || '', feel: byDay[day].feel || 0, habit: typeof byDay[day].habit_done === 'boolean' ? byDay[day].habit_done : null, note: byDay[day].note || '' } : null },
      points: 0, plan: best ? { name: best.plan_name || '', end: best.ends_at, renew: best.plan_id === YEAR ? '/yearly-membership' : '/join' } : null,
      reportBought: plans.some((p) => REPORTS.includes(p.plan_id)), manualPending: false
    };
  }
  // Christmas gift note, as on the live site (until 1 January).
  function giftNote(plans) {
    if (Date.now() >= Date.parse('2027-01-01T00:00:00Z') || !plans.some((p) => p.plan_id === 'a31437f3-488f-4e09-b88b-b7fcd36e2e5f')) return '';
    return 'Your Christmas gift: the Winter Fire challenge and both books are open now. Your membership, with the Sunday Reset, Morning Reset and the Ageing in Reverse challenge, starts on 1 January. ';
  }
  async function load() {
    try { send({ type: 'memberSpace', ...(await memberSpace()) }); send({ type: 'benefits', benefits: (await Promise.resolve().then(async () => ((await store.email()) ? store.rpc('my_benefits') : [])).catch(() => [])) || [] }); }
    catch (e) { console.error(e); const email = await store.email().catch(() => null); send(email ? { type: 'memberSpace', access: 'none', unsure: true } : { type: 'memberSpace', visitor: true }); }
  }
  let chapters = null; // kept after the library opens, so a chapter does not download every book again
  async function library() {
    if (!(await store.hasAccess())) return { on: false };
    const [books, ch, prog] = await Promise.all([store.rows('books'), store.rows('book_chapters'), store.rows('reading_progress')]);
    chapters = ch;
    const progress = {}; prog.forEach((p) => { progress[p.book_id] = { ch: p.ch, pos: p.pos, pct: p.pct, at: Date.parse(p.updated_at || 0) || 0 }; });
    return { on: true, progress, books: books.sort((a, b) => a.sort_order - b.sort_order).map((b) => ({ id: b.book_id, title: b.title, subtitle: b.subtitle || '', author: b.author || '', description: b.description || '', cover: b.cover || '', buyLabel: b.buy_label || '', buyUrl: b.buy_url || '',
      chapters: ch.filter((c) => c.book_id === b.book_id).sort((a, b) => a.idx - b.idx).map((c) => ({ k: c.kicker || '', t: c.title || '', p: c.part || '', len: c.len })) })) };
  }
  // "Coming up" slides are copied from the Wix CMS. These three are for demo mode only.
  const img = (id) => 'https://static.wixstatic.com/media/' + id + '/v1/fill/w_800,h_450,al_c,q_80/banner.jpg';
  const SLIDES = [
    { label: 'Thursday 11 February', title: 'Decode You workshop', text: '7:00 PM UK, live on Zoom, 90 minutes.', image: img('309149_085833a6ef1b48ccb01d05d3508d08cb~mv2.jpg'), link: 'https://decode.staynatural.world/workshop', until: '2027-02-11T21:00:00Z' },
    { label: 'Starts in January', title: '6-Month 300-Hour Yoga Course', text: 'Six months, 300 hours.', image: img('309149_7418e958f1e4435bb9853f77b401c791~mv2.jpg'), link: 'https://decode.staynatural.world/300-hour-yoga/' },
    { label: 'Starts in March', title: '7-Month Vedic and Medical Astrology Course', text: 'Payment plan available.', image: img('309149_dd7f8e254a4c4b10bcfead903978ac2a~mv2.jpg'), link: '' }
  ];
  function slides(rows) {
    return rows.filter((r) => !r.hide_after || Date.parse(r.hide_after) > Date.now()).sort((a, b) => a.sort_order - b.sort_order)
      .map((r) => ({ label: r.label || '', title: r.title || '', text: r.body || '', image: r.image || '', link: !r.link_from || Date.parse(r.link_from) <= Date.now() ? r.link || '' : '' }));
  }
  // Programme tiles. The check-plan function copies joining and progress from Wix.
  const PROGRAMMES = [
    { key: 'fire', title: 'Winter Fire', url: '/challenge-page/30-day-winter-fire-challenge', opens: '' },
    { key: 'ageing', title: 'Ageing in Reverse', url: '/challenge-page/30-day-ageing-in-reverse-challenge', opens: '2026-12-31T09:00:00Z' }
  ];
  // "Your £100" card, same totals as the live site. Row level security returns only the member's own rows.
  function offers(rows) {
    const live = rows.filter((r) => Date.parse(r.expires) > Date.now()), items = [];
    const earned = live.filter((r) => r.role === 'referrer');
    if (earned.length) {
      const open = earned.filter((r) => !r.used), list = open.length ? open : earned, last = list[list.length - 1];
      items.push({ role: 'referrer', amount: list.reduce((t, r) => t + Number(r.amount || 0), 0), each: Number(last.amount || 0), plan: '', used: !open.length, choices: last.choices || [] });
    }
    const gift = live.find((r) => r.role === 'friend');
    if (gift) items.push({ role: 'friend', amount: Number(gift.amount), plan: gift.plan || '', used: false, choices: [] });
    return items;
  }
  async function member() { return !!(await store.email()) && (await store.hasAccess()); }
  // Programmes this member already has open inside the app, so no second sign-in or price on the website.
  const mine = {};
  const handlers = {
    hlReq: async () => { if (await member()) send({ type: 'hl', items: store.demo ? SLIDES : slides(await store.rows('highlights')) }); },
    progReq: async () => {
      if (!(await member())) return;
      if (store.refresh) await store.refresh();
      const rows = await store.rows('programme_progress');
      const today = Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date()));
      send({ type: 'progs', items: PROGRAMMES.map((p) => {
        const r = rows.find((x) => x.key === p.key), open = !p.opens || Date.now() >= Date.parse(p.opens), joined = !!(open && r && r.joined);
        if (open && r && (r.included || r.joined)) mine[p.url] = p.key; else delete mine[p.url];
        return { key: p.key, title: p.title, url: p.url, open, joined, included: !!(r && r.included), done: (r && r.done) || 0, finished: !!(r && r.finished),
          day: joined ? Math.min(30, Math.max(1, Math.round((today - Date.parse(r.start_day)) / 86400000) + 1)) : 0, unknown: open && !r };
      }) });
    },
    // Morning Reset premiere. The database decides what this member may see, by the same rules as the live site.
    mrReq: async () => { if (!(await member())) return; const r = store.demo ? null : await store.rpc('morning_reset_now'); send({ type: 'mr', ...(r || { state: 'asToday' }) }); },
    // Days left of a free month (gift plan only; a paid plan means no line).
    freeReq: async () => {
      if (!(await member())) return;
      const plans = await store.rpc('my_plans'), gift = 'a31437f3-488f-4e09-b88b-b7fcd36e2e5f';
      const ends = plans.every((p) => p.plan_id === gift) ? plans.map((p) => Date.parse(p.ends_at)).filter(Boolean) : [];
      send({ type: 'free', end: ends.length ? new Date(Math.max(...ends)).toISOString() : null, gift: false });
    },
    offerReq: async () => { if (await member()) send({ type: 'offers', items: offers(await store.rows('referral_offers')) }); },
    usage: async (m) => {
      const v = m.visit; if (!v || !v.sid || !(await member())) return;
      const clip = (n, max) => Math.max(0, Math.min(max, Number(n) || 0));
      await store.save('usage_log', { sid: String(v.sid).slice(0, 24), started_at: new Date(Date.now() - clip(v.ago, 86400) * 1000).toISOString(), last_seen_at: new Date().toISOString(),
        minutes: Math.round(clip(v.seconds, 43200) / 6) / 10, places: v.places || {}, timeline: (Array.isArray(v.log) ? v.log : []).slice(0, 200) }, ['sid']);
    },
    usageReq: async () => {
      if (new URLSearchParams(location.search).get('usage') !== '1' || !(await member())) return;
      const rows = (await store.rows('usage_log')).sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at));
      send({ type: 'usageData', ok: true, now: Date.now(), rows: rows.map((r) => ({ seen: Date.parse(r.last_seen_at), name: r.email, email: r.email, start: Date.parse(r.started_at), minutes: Number(r.minutes), places: JSON.stringify(r.places || {}), timeline: JSON.stringify(r.timeline || []) })) });
    },
    ready: load,
    recheck: load,
    skyOpen: openSky,
    login: () => openLogin(),
    logout: async () => { await store.logout(); chapters = null; frame.src = 'app.html'; dispatchEvent(new Event('myspace-auth')); },
    go: (m) => { const u = String(m.url || ''); const own = mine[u.replace('https://www.staynatural.world', '').split(/[?#]/)[0]]; if (own) { location.href = 'programme.html?p=' + own; return; } if (u[0] === '/' || u.startsWith('https://www.staynatural.world/')) { const to = new URL(u, 'https://www.staynatural.world').href; if (!to.startsWith('https://www.staynatural.world/')) return; const w = window.open(to, '_blank'); if (w) { w.opener = null; return; } const a = $('open'); a.href = to; a.textContent = 'Open on staynatural.world'; a.hidden = false; setTimeout(() => { a.hidden = true; }, 8000); } },
    checkin: async (m) => {
      try { const feel = Number(m.feel); if (!(feel >= 1 && feel <= 5)) throw new Error('feel');
        await store.save('check_ins', { day: today(), practised: !!m.practised, feel, sleep: String(m.sleep || '').slice(0, 12), digestion: String(m.digestion || '').slice(0, 12), habit_done: !!m.habit, note: String(m.note || '').replace(/[<>]/g, '').slice(0, 300) }, ['day']); await load();
      } catch (e) { console.error(e); send({ type: 'checkinFailed' }); }
    },
    manual: (m) => store.rpc('request_manual_check', { answer: m.answer }),
    bookReq: async () => send({ type: 'book', ...((await store.rpc('my_book_card')) || { show: false }) }),
    claimBook: async () => { const r = (await store.rpc('claim_book_code')) || { ok: false }; send({ type: 'bookCode', ...r }); if (r.reason === 'none' && !store.demo) handlers.go({ url: '/my-space' }); },
    libReq: async () => send({ type: 'lib', ...(await library()) }),
    libChapter: async (m) => { const c = (chapters || await store.rows('book_chapters')).find((c) => c.book_id === m.book && c.idx === Number(m.idx)); send({ type: 'libChapterData', book: m.book, idx: m.idx, ok: !!c, html: c ? c.html : '' }); },
    libSave: (m) => store.save('reading_progress', { book_id: String(m.book), ch: Number(m.ch) || 0, pos: Math.min(1, Math.max(0, Number(m.pos) || 0)), pct: Math.min(100, Math.max(0, Number(m.pct) || 0)), updated_at: new Date().toISOString() }, ['book_id']),
    mslibReq: async () => send({ type: 'mslib', items: (await store.rows('library_items')).sort((a, b) => a.section_order - b.section_order || a.sort_order - b.sort_order).map((i) => [i.section, i.title, i.two_lines, i.status, i.kind || 'none', i.content || {}]) })
  };
  addEventListener('message', (e) => {
    const m = e.data; if (e.source !== frame.contentWindow || !m || !Object.hasOwn(handlers, m.type)) return;
    Promise.resolve(handlers[m.type](m)).catch((err) => console.error(m.type, err));
  });

  const say = (s) => { $('msg').textContent = s; };
  $('login').addEventListener('submit', async (ev) => {
    ev.preventDefault(); say('');
    const email = $('email').value.trim().toLowerCase();
    try {
      if ($('codeRow').hidden) {
        const ask = window.MYSPACE_CONFIG.approve && !store.demo ? await newRequest() : null;
        const r = await store.requestCode(email, ask && new URL('approve.html?r=' + ask.hash, location.href).href); if (!r.ok) return say(r.message);
        if (r.link) return say('Check your email and tap the sign-in link.');
        pending(email, ask);
        codeStep();
      } else {
        const r = await store.verify(email, $('code').value.trim()); if (!r.ok) return say(r.message);
        signedIn();
      }
    } catch (e) { console.error(e); say('Something went wrong. Please try again.'); }
  });
  // Phones often reload the page while you read the email, so remember that a code is waiting (under an hour).
  function pending(email, ask) {
    try {
      if (email === null) return localStorage.removeItem('snCode');
      if (email) return localStorage.setItem('snCode', JSON.stringify({ email, at: Date.now(), ...ask }));
      const p = waiting();
      return p ? p.email : '';
    } catch (e) { return ''; }
  }
  function waiting() {
    try { const p = JSON.parse(localStorage.getItem('snCode')); return p && Date.now() - p.at < 55 * 60000 ? p : null; } catch (e) { return null; }
  }
  async function newRequest() {
    const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
    const secret = hex(crypto.getRandomValues(new Uint8Array(32)));
    return { secret, hash: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))) };
  }
  function signedIn() { clearTimeout(poll); pending(null); closeLogin(); frame.src = 'app.html'; dispatchEvent(new Event('myspace-auth')); }
  // While the email is open, watch for the tap on "Approve" (for up to 15 minutes).
  let poll = 0;
  async function watch() {
    clearTimeout(poll);
    const p = waiting(); if (!p || !p.secret || $('login').hidden || Date.now() - p.at > 15 * 60000) return;
    try {
      const t = await store.claim(p.secret);
      if (t && await store.verifyLink(t)) return signedIn();
    } catch (e) { console.error(e); }
    poll = setTimeout(watch, 2500);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') watch(); });
  function codeStep() {
    $('codeRow').hidden = false; $('again').hidden = false; $('email').readOnly = true; $('code').focus(); $('go').textContent = 'Sign in';
    const p = waiting();
    say(store.demo ? 'Demo: the code is 123456.' : p && p.hash ? 'Open the newest email and tap Approve. Your number is ' + (10 + (parseInt(p.hash.slice(0, 6), 16) % 90)) + '. Or type the code.' : 'Code sent. It can take a minute. Use the newest email only.');
    watch();
  }
  function openLogin() {
    $('login').hidden = false;
    const email = pending();
    if (email) { $('email').value = email; codeStep(); } else $('email').focus();
  }
  function closeLogin() { clearTimeout(poll); $('login').hidden = true; $('login').reset(); $('codeRow').hidden = true; $('email').readOnly = false; $('go').textContent = 'Email me a code'; $('again').hidden = true; say(''); }
  window.snLogin = openLogin;
  $('cancel').addEventListener('click', () => { closeLogin(); load(); });
  // Sign in as soon as the whole code is typed or pasted.
  $('code').addEventListener('input', () => { if (!store.demo && /^\d{8}$/.test($('code').value.trim())) $('login').requestSubmit(); });
  $('again').addEventListener('click', () => { const email = $('email').value; pending(null); closeLogin(); openLogin(); $('email').value = email; });
  if (pending()) store.email().then((e) => { if (e) pending(null); else openLogin(); }).catch((e) => console.error(e));
  if (store.demo) $('demo').hidden = false;
  frame.src = 'app.html';
})();
