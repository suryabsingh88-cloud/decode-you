// In-app Help: an automatic assistant that checks this phone and account, fixes what it safely can,
// and passes the rest to the team. It never changes a plan, gives access or touches money.
(function () {
  const $ = (id) => document.getElementById(id);
  const store = window.store, match = window.snHelpMatch;
  const log = $('helpLog'), panel = $('help'), box = $('helpText');
  if (!store || !panel || !match) return;
  const MAIL = 'care@staynatural.world';
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pushable = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let email = null, seen = 0, last = '', said = [];

  const info = () => ({ ua: navigator.userAgent.slice(0, 250), installed: installed(), permission: pushable() ? Notification.permission : 'unsupported', faceId: get('sn-passkey') || '' });
  const call = async (action, extra) => (store.demo || !store.help ? { ok: false } : store.help(action, extra));
  // Kept with the member's own login, so the team sees what was already tried.
  function record(sender, body) {
    said.push((sender === 'member' ? 'Me: ' : 'Help: ') + body);
    return email ? call('log', { sender, body, info: info() }).catch((e) => console.error(e)) : Promise.resolve();
  }
  function bubble(who, text, pic) {
    const d = document.createElement('div'); d.className = 'hm ' + who; d.textContent = text;
    if (pic) { const i = document.createElement('img'); i.alt = 'Your screenshot'; i.addEventListener('load', () => { log.scrollTop = log.scrollHeight; }); i.src = pic; d.prepend(i); }
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  // The chosen screenshot is made smaller on the phone before it is sent.
  let shot = '';
  function drop() { shot = ''; $('helpShot').value = ''; $('helpPreview').hidden = true; $('helpThumb').removeAttribute('src'); box.placeholder = 'Your problem'; }
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      let side = 1600, out = '';
      do {
        const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', 0.8); side = Math.round(side * 0.75);
      } while (out.length > 1500000 && side > 400);
      return out;
    } finally { URL.revokeObjectURL(url); }
  }
  async function picked(file) {
    if (!file) return;
    try { shot = await shrink(file); }
    catch (e) { console.error(e); drop(); return answer('I could not open that picture. Please choose a screenshot or photo.'); }
    $('helpThumb').src = shot; $('helpPreview').hidden = false; box.placeholder = 'Add a few words, then Send';
  }
  async function sendShot(text) {
    const image = shot; drop();
    log.querySelectorAll('.hc').forEach((n) => n.remove());
    bubble('me', text || 'Screenshot', image);
    said.push('Me: ' + (text || 'Screenshot'));
    if (!email) {
      answer('You are not signed in, so I cannot send the picture from here. Please attach it to this email.');
      return toTeam();
    }
    const r = await call('shot', { image, text, info: info() }).catch((e) => { console.error(e); return null; });
    if (r && r.ok) return answer('Your screenshot has reached the Stay Natural team. The reply will appear here' + (pushable() && Notification.permission === 'granted' ? ', and your phone will tell you.' : '. Please open Help again later.'));
    shot = image; $('helpThumb').src = image; $('helpPreview').hidden = false; box.value = text;
    answer('The screenshot did not send. Please tap Send to try again.');
  }
  const answer = (text) => { bubble('bot', text); record('assistant', text); };
  function choices(list) {
    const row = document.createElement('div'); row.className = 'hc';
    list.forEach(([label, run]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', () => { row.remove(); bubble('me', label); record('member', label); Promise.resolve(run()).catch(fail); });
      row.appendChild(b);
    });
    log.appendChild(row); log.scrollTop = log.scrollHeight;
  }
  const fail = (e) => { console.error(e); answer('That check did not work. You can send this to the team.'); choices([['Send to the team', toTeam]]); };
  const solved = () => answer('Good. Ask me anything else.');
  const still = () => choices([['It works now', solved], ['Still not working', toTeam]]);

  async function toTeam() {
    if (email) {
      const r = await call('team', { info: info() }).catch(() => null);
      if (r && r.ok) return answer('Sent to the Stay Natural team, with what we tried and your phone type. The reply will appear here' + (pushable() && Notification.permission === 'granted' ? ', and your phone will tell you.' : '. Please open Help again later.'));
    }
    // Not signed in (or the message could not be saved): an ordinary email, ready written.
    bubble('bot', 'Please send this email to the team. It is already written for you.');
    const a = document.createElement('a'); a.className = 'hmail'; a.textContent = 'Email ' + MAIL;
    a.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Help with the Stay Natural app') + '&body=' + encodeURIComponent(said.slice(-8).join('\n') + '\n\nPhone: ' + info().ua + '\nOn Home Screen: ' + info().installed);
    log.appendChild(a); log.scrollTop = log.scrollHeight;
  }

  async function turnOn() {
    if ((await Notification.requestPermission()) !== 'granted') return blocked();
    await register();
  }
  function blocked() {
    answer('Your phone is blocking notifications, so only you can switch them on. ' + (ios ? 'Open Settings, tap Notifications, tap Stay Natural, and switch on Allow Notifications.' : 'Press and hold the Stay Natural icon, tap App info, then Notifications, and switch them on.') + ' Then come back here.');
    choices([['I have switched them on', notifications], ['Send to the team', toTeam]]);
  }
  async function register() {
    await window.snPush.register();
    const r = await store.push('test').catch(() => null);
    if (!r || !r.ok) { answer('I registered this phone again, but the test message could not be sent.'); return choices([['Send to the team', toTeam]]); }
    answer('I registered this phone and sent a test notification. Did it arrive?');
    choices([['Yes, it arrived', solved], ['No', () => { answer('Please check that Focus or Do Not Disturb is off, then look in your notification list.'); choices([['It is there now', solved], ['Send to the team', toTeam]]); }]]);
  }
  async function notifications() {
    if (ios && !installed()) { answer('On iPhone, notifications work only from the Home Screen icon. In Safari tap Share, then Add to Home Screen, and open Stay Natural from the new icon.'); return still(); }
    if (!pushable()) { answer('This browser cannot show notifications. Please open Stay Natural in Safari on iPhone, or Chrome on Android, and add it to your Home Screen.'); return still(); }
    if (!email) { answer('Please sign in first, so I can register this phone.'); return choices([['Open sign in', openSignIn]]); }
    if (Notification.permission === 'denied') return blocked();
    if (Notification.permission !== 'granted') { answer('Notifications are not switched on for this phone yet.'); return choices([['Turn them on', turnOn]]); }
    answer('Checking this phone…'); await register();
  }
  function openSignIn() { close(); window.snLogin(); }
  function signin() {
    if (email) {
      answer('You are signed in as ' + email + '. If your plan is under a different email, sign out inside the app and sign in with that one.');
      return choices([['Check my plan', plan], ['Send to the team', toTeam]]);
    }
    answer('To sign in: type the email you joined with and tap "Email me a code". Then open the newest email and tap Approve, or type the code. It can take a minute, so look in Junk too.');
    const list = [['Open sign in', openSignIn]];
    if (get('sn-passkey') === 'yes') list.push(['Face ID shows someone else', () => { set('sn-passkey', null); $('passkeyIn').hidden = true; answer('I have hidden the Face ID button on this phone. Sign in with your email, then you can set it up again with your own.'); choices([['Open sign in', openSignIn]]); }]);
    list.push(['No code arrives', () => { answer('Check the spelling of your email and your Junk folder, then tap "Send a new code". If you joined with another email, use that one.'); choices([['Open sign in', openSignIn], ['Send to the team', toTeam]]); }]);
    choices(list);
  }
  const date = (s) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  async function plan() {
    if (!email) return signin();
    answer('Checking your plan…');
    let fresh = true; if (store.refresh) await store.refresh().catch(() => { fresh = false; });
    if (!(await store.hasAccess())) { answer('I cannot find an active plan for ' + email + '. If you pay with a different email, sign in with that one. Otherwise the team can check.'); return choices([['Send to the team', toTeam]]); }
    const plans = (await store.rpc('my_plans')) || [];
    const names = plans.map((p) => (p.plan_name || 'Membership') + (p.ends_at ? ' (until ' + date(p.ends_at) + ')' : '')).join(', ');
    answer('Your access is active' + (names ? ': ' + names : '') + '.' + (fresh ? ' I have checked it again just now.' : '') + ' Close Help and the app will reload.');
    reload = true;
    still();
  }
  async function left() {
    if (!email) return signin();
    const [plans, benefits] = await Promise.all([store.rpc('my_plans'), Promise.resolve(store.rpc('my_benefits')).catch(() => [])]);
    const lines = (plans || []).filter((p) => p.ends_at).map((p) => (p.plan_name || 'Membership') + ' runs until ' + date(p.ends_at) + '.')
      .concat((benefits || []).map((b) => b.name + ': ' + b.left + ' of ' + b.total + ' left.'));
    answer(lines.length ? lines.join('\n') : 'I cannot see any end date or sessions on your account. The team can check.');
    choices([['Thank you', solved], ['That is not right', toTeam]]);
  }
  function install() {
    if (installed()) { answer('Stay Natural is already on your Home Screen. You are using it now.'); return; }
    answer(ios ? 'In Safari, tap the Share button, then "Add to Home Screen", then Add.' : 'In Chrome, tap the three dots, then "Add to Home screen" or "Install app".');
    still();
  }
  function stuck() {
    answer('Let me reload the app for you. If it stays stuck, close it fully and open it again.');
    choices([['Reload now', () => location.reload()], ['Send to the team', toTeam]]);
  }
  const RUN = {
    crisis: async () => { answer('I am only an automatic helper and cannot help with this safely. If you are in danger now, call 999 or your local emergency number. In the UK and Ireland you can call Samaritans free on 116 123, at any hour.'); await toTeam(); },
    money: async () => { answer('Payments, refunds, cancelling, extra time and your data are handled by a person. I have not changed anything.'); await toTeam(); if (email && /plan|access|locked|open/i.test(last)) choices([['Check my plan', plan]]); },
    person: toTeam, notify: notifications, signin, plan, left, install, stuck,
    health: async () => { answer('I cannot give health advice here. A person will read this.'); await toTeam(); },
    hello: () => answer('Hello. Tell me what is happening, in your own words.'),
    unknown: async (text) => {
      const r = email ? await call('ai', { text }).catch(() => null) : null;
      if (r && r.reply) { answer(r.reply); return choices([['That helped', solved], ['Send to the team', toTeam]]); }
      answer('I am not sure about this one. Shall I send it to the team?');
      choices([['Send to the team', toTeam]]);
    }
  };
  async function ask(text) {
    log.querySelectorAll('.hc').forEach((n) => n.remove());
    bubble('me', text); last = text;
    const r = await record('member', text), what = match(text);
    // A person is already talking with this member: leave the answer to them.
    if (r && r.live && what !== 'crisis') return;
    await RUN[what](text);
  }
  function menu() {
    choices([['Send a screenshot', () => $('helpShot').click()], ['Notifications', notifications], ['Signing in', signin], ['My plan or content', plan], ['Days and sessions left', left], ['Add to Home Screen', install]]);
  }
  // Replies from the team arrive while Help is open.
  async function fetchTeam(render) {
    const r = await call('history');
    if (!r.ok) return [];
    const team = r.messages.filter((m) => m.sender === 'team' && m.id > seen);
    if (render) team.forEach((m) => { seen = m.id; bubble('team', m.body); set('sn-help-seen', String(m.id)); });
    return r.messages;
  }
  let timer = 0, started = null, reload = false;
  async function open() {
    panel.hidden = false; $('helpDot').hidden = true;
    const who = await store.email();
    if (started !== (who || '')) {
      started = who || ''; email = who; drop(); log.textContent = ''; said = []; seen = 0;
      let old = []; if (email) old = await fetchTeam(false).catch(() => []);
      old.slice(-20).forEach((m) => { bubble(m.sender === 'member' ? 'me' : m.sender === 'team' ? 'team' : 'bot', m.body, m.url); if (m.sender === 'team') { seen = m.id; set('sn-help-seen', String(m.id)); } });
      bubble('bot', 'Hello. I am the automatic helper. I can check this phone and your account, and pass anything else to a person. What is happening?');
      menu();
    }
    clearInterval(timer);
    if (email) timer = setInterval(() => { if (!panel.hidden && document.visibilityState === 'visible') fetchTeam(true).catch((e) => console.error(e)); }, 5000);
  }
  function close() { panel.hidden = true; clearInterval(timer); if (reload) { reload = false; $('app').src = 'app.html'; } }
  $('helpOpen').addEventListener('click', () => open().catch(fail));
  $('helpFromLogin').addEventListener('click', () => { $('cancel').click(); open().catch(fail); });
  $('helpClose').addEventListener('click', close);
  $('helpForm').addEventListener('submit', (e) => { e.preventDefault(); const t = box.value.trim().slice(0, 600); if (!t && !shot) return; box.value = ''; (shot ? sendShot(t) : ask(t)).catch(fail); });
  $('helpAttach').addEventListener('click', () => $('helpShot').click());
  $('helpShot').addEventListener('change', () => picked($('helpShot').files[0]).catch(fail));
  $('helpDrop').addEventListener('click', drop);
  // A dot on the button when a team reply has not been read; a link for the owner when someone is waiting.
  async function badge() {
    if (!(await store.email())) return;
    const r = await call('history');
    if (r.ok) $('helpDot').hidden = !r.messages.some((m) => m.sender === 'team' && m.id > Number(get('sn-help-seen') || 0));
    const w = await call('waiting').catch(() => null);
    if (w && w.ok) { const a = $('inboxLink'); a.textContent = w.waiting ? 'Help messages waiting: ' + w.waiting : 'Help messages'; a.hidden = false; $('audLink').hidden = false; }
  }
  const check = () => badge().catch((e) => console.error(e));
  addEventListener('myspace-auth', () => { started = null; $('inboxLink').hidden = true; $('audLink').hidden = true; check(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  check();
  if (location.hash === '#help') open().catch(fail);
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'help') open().catch(fail); });
})();
