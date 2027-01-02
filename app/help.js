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
  let email = null, seen = 0, last = '', said = [], lastBot = '', sent = false, lost = 0, repeats = 0;

  const info = () => ({ ua: navigator.userAgent.slice(0, 250), installed: installed(), permission: pushable() ? Notification.permission : 'unsupported', faceId: get('sn-passkey') || '' });
  const call = async (action, extra) => (store.demo || !store.help ? { ok: false } : store.help(action, extra));
  // Kept with the member's own login, so the team sees what was already tried.
  function record(sender, body) {
    said.push((sender === 'member' ? 'Me: ' : 'Help: ') + body);
    return email ? call('log', { sender, body, info: info() }).catch((e) => console.error(e)) : Promise.resolve();
  }
  function bubble(who, text, pic, sound) {
    const d = document.createElement('div'); d.className = 'hm ' + who; d.textContent = text;
    if (sound) { const a = document.createElement('audio'); a.controls = true; a.preload = 'none'; a.src = sound; d.prepend(a); }
    if (pic) { const i = document.createElement('img'); i.alt = 'Your screenshot'; i.addEventListener('load', () => { log.scrollTop = log.scrollHeight; }); i.src = pic; d.prepend(i); }
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  // The chosen screenshot is made smaller on the phone before it is sent.
  let shot = '';
  function drop() { shot = ''; $('helpShot').value = ''; $('helpPreview').hidden = true; $('helpThumb').removeAttribute('src'); box.placeholder = 'Type here'; }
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
    if (match(text) === 'crisis') return RUN.crisis();
    if (r && r.ok && lastBot.startsWith('Your screenshot has reached')) return answer('Got that screenshot as well. The team has it too.');
    if (r && r.ok) return answer('Your screenshot has reached the Stay Natural team. The reply will appear here' + (pushable() && Notification.permission === 'granted' ? ', and your phone will tell you.' : '. Please open Help again later.'));
    shot = image; $('helpThumb').src = image; $('helpPreview').hidden = false; box.value = text;
    answer('The screenshot did not send. Please tap Send to try again.');
  }
  // Fixed words for self-harm or danger. Never AI, and said in full every time.
  const CRISIS = 'I am an AI helper, not a person or a clinician, and I cannot help with this safely. Please talk to someone now. In danger, call your local emergency number: 999 in the UK, 112 in India, Ireland and Europe, 911 in the US and Canada, 000 in Australia. To talk, free at any hour: Samaritans 116 123 (UK and Ireland), Tele-MANAS 14416 (India), call or text 988 (US and Canada), Lifeline 13 11 14 (Australia).';
  // The same line is never given twice running.
  const AGAIN = ['That is the same as above. Tell me what is different, or say "send it to the team".', 'Still the same here. Say "send it to the team" and a person will look.'];
  const answer = (line) => { const text = line === lastBot && line !== CRISIS ? AGAIN[repeats++ % 2] : line; lastBot = line; bubble('bot', text); record('assistant', text); speak(text); };
  function choices(list) {
    const row = document.createElement('div'); row.className = 'hc';
    list.forEach(([label, run]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.run = run;
      b.addEventListener('click', () => { row.remove(); bubble('me', label); record('member', label); Promise.resolve(run()).catch(fail); });
      row.appendChild(b);
    });
    log.appendChild(row); log.scrollTop = log.scrollHeight;
  }
  const fail = (e) => { console.error(e); answer('That check did not work. You can send this to the team.'); choices([['Send to the team', toTeam]]); };
  const solved = () => answer('Good. Ask me anything else.');
  const still = () => choices([['It works now', solved], ['Still not working', toTeam]]);

  async function toTeam() {
    if (email && sent) return answer('The team already has this. Anything more you write here reaches them too.');
    if (email) {
      const r = await call('team', { info: info() }).catch(() => null);
      if (r && r.ok) sent = true;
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
  // Anything that is a question goes to the AI, which knows the app, this member's record and the chat so far.
  const UNSURE = /(can ?not|can['\u2019]t|not able to|unable to) confirm|confirm nahi|jaankari nahi|\u092a\u0941\u0937\u094d\u091f\u093f \u0928\u0939\u0940\u0902/i;
  async function smart(text, fallback) {
    let r = null;
    if (email) {
      const wait = document.createElement('div'); wait.className = 'hm bot'; wait.textContent = '\u2026'; log.appendChild(wait); log.scrollTop = log.scrollHeight;
      r = await call('ai', { text }).catch(() => null); wait.remove();
    }
    if (!r || !r.reply) return fallback();
    lost = 0; answer(r.reply);
    // When the AI is not sure, a person takes it without the member having to ask.
    if (UNSURE.test(r.reply)) return toTeam();
    choices([['That helped', solved], ['Send to the team', toTeam]]);
  }
  const RUN = {
    crisis: async () => { answer(CRISIS); await toTeam(); },
    money: async () => { answer('Payments, refunds, cancelling, extra time and your data are handled by a person. I have not changed anything.'); await toTeam(); if (email && /plan|access|locked|open/i.test(last)) choices([['Check my plan', plan]]); },
    person: toTeam, notify: notifications, signin, plan, left, install, stuck,
    health: async () => { answer('I cannot give health advice here. A person will read this.'); await toTeam(); },
    hello: (text) => {
      const thanks = /^thank/i.test(String(text || '').trim()), line = thanks ? 'You are welcome. Ask me anything else.' : 'Hello. Tell me what is happening, in your own words.';
      return String(text || '').trim().split(/\s+/).length <= 3 ? answer(line) : smart(text, () => answer(line));
    },
    unknown: (text) => smart(text, () => {
      if (sent) return answer(lost++ % 2 ? 'Noted. That is with the team as well.' : 'I have added that for the team.');
      // Twice in a row without understanding: a person takes it, without asking again.
      if (lost++) { answer('I still cannot work that out, so I am passing it to the team.'); return toTeam(); }
      answer('I do not know that one yet. Is it about notifications, signing in, your plan or sessions? Or shall I send it to the team?');
      choices([['Send to the team', toTeam], ['Show what you can do', RUN.about]]);
    }),
    shot: () => answer('Tap the camera button below, choose your screenshot, add a few words and tap Send.'),
    send: toTeam,
    nosend: () => answer('All right, I will not send it. What else can I check for you?'),
    bot: () => { answer('I am an automatic helper, not a person. Say "send it to the team" and a person will answer.'); },
    about: () => {
      answer('I can check and fix notifications, signing in, your plan or content, days and sessions left, and adding the app to your Home Screen. You can also send a screenshot or talk to me. For anything else, say "send it to the team".');
      menu();
    },
    booking: (text) => smart(text, () => { answer('To book, close Help and look for "My benefits" on the home screen, then tap "Book now". If it is not there, I can check your plan.'); choices([['Check my plan', plan], ['Send to the team', toTeam]]); }),
    programme: (text) => smart(text, () => { answer('The 30-day programmes are on the home screen of the app. If one is missing or will not open, I can check your plan.'); choices([['Check my plan', plan], ['Send to the team', toTeam]]); })
  };
  // A typed or spoken "yes", "no" or button name does what that button does.
  function pick(text) {
    const row = [...log.querySelectorAll('.hc')].pop(); if (!row) return null;
    const plain = (s) => s.toLowerCase().replace(/[^a-z ]/g, '').trim(), t = plain(text), b = [...row.children];
    const hit = b.find((x) => plain(x.textContent) === t);
    if (hit) return hit.run;
    // "yes" answers a question with one or two buttons; a longer menu needs the name.
    if (b.length <= 2 && /^(yes|yeah|yep|yes please|ok|okay|sure|please do|go ahead|send)( (please|do|it))?$/.test(t)) return b[0].run;
    if (b.length <= 2 && /^(no|nope|not yet|no thanks)$/.test(t)) return b.length === 2 && plain(b[1].textContent) !== 'show what you can do' ? b[1].run : RUN.nosend;
    return null;
  }
  async function ask(text) {
    const chosen = pick(text), what = match(text);
    log.querySelectorAll('.hc').forEach((n) => n.remove());
    bubble('me', text); last = text;
    if (what !== 'unknown') lost = 0;
    if (chosen && what !== 'crisis') { record('member', text); lost = 0; return chosen(); }
    const r = await record('member', text);
    // A person is already talking with this member: leave the answer to them.
    if (r && r.live && what !== 'crisis') return;
    await RUN[what](text);
  }
  // ---- Voice. Where the phone can turn speech into words, you talk and the helper answers aloud.
  // The iPhone Home Screen app cannot (its recogniser hangs), so there a short recording is sent instead.
  const Listen = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  let voice = false, ear = null, tape = null, deaf = false;
  const canListen = () => !!Listen() && !deaf && !(ios && installed());
  const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  // The wave above the box shows what voice is doing: waiting for you, hearing you, recording or answering.
  const ICON = { mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>', stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/></svg>' };
  function wave(state, words) {
    const w = $('helpWave');
    w.hidden = !state; w.dataset.state = state || '';
    $('helpState').textContent = words || '';
    if (state !== 'recording') w.querySelectorAll('i').forEach((i) => { i.style.height = ''; });
  }
  const mic = (on) => {
    const b = $('helpMic'); b.innerHTML = on ? ICON.stop : ICON.mic; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Stop' : 'Talk');
    const now = $('helpWave').dataset.state;
    if (!on && now && now !== 'speaking') wave('');
  };
  // While recording, the bars follow the real sound of your voice.
  function meter(stream) {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return () => {};
    try {
      const ctx = new Ctx(), an = ctx.createAnalyser(); an.fftSize = 64; ctx.createMediaStreamSource(stream).connect(an);
      if (ctx.resume) ctx.resume();
      const data = new Uint8Array(an.frequencyBinCount), bars = $('helpWave').querySelectorAll('i');
      let frame = 0, live = true;
      (function draw() {
        if (!live) return;
        an.getByteFrequencyData(data);
        bars.forEach((bar, i) => { bar.style.height = Math.max(4, Math.round(data[Math.abs(i - (bars.length >> 1)) % data.length] / 255 * 34)) + 'px'; });
        frame = requestAnimationFrame(draw);
      })();
      return () => { live = false; cancelAnimationFrame(frame); ctx.close(); };
    } catch (e) { console.error(e); return () => {}; }
  }
  function speak(text) {
    if (!voice || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(String(text)); u.lang = 'en-GB';
    u.onstart = () => wave('speaking', 'Answering you\u2026');
    u.onend = u.onerror = () => { if ($('helpWave').dataset.state === 'speaking' && !speechSynthesis.pending) wave(''); };
    speechSynthesis.speak(u);
  }
  // What has been said so far in this turn; it goes after a short silence, not at the first pause.
  let heard = '', hush = 0;
  function flush() {
    clearTimeout(hush);
    const text = heard.trim().slice(0, 600); heard = '';
    if (ear) { const e = ear; ear = null; e.abort(); }
    mic(false);
    if (text && !panel.hidden) ask(text).then(() => setTimeout(nextTurn, 300)).catch(fail);
  }
  function quiet() {
    voice = false; clearTimeout(hush); heard = '';
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (ear) { const e = ear; ear = null; e.abort(); }
    if (tape) tape.stop(false);
    mic(false); wave('');
  }
  // Listen again once the helper has finished talking, so it is a conversation.
  function nextTurn() {
    if (!voice || !canListen() || panel.hidden) return;
    if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) return void setTimeout(nextTurn, 400);
    listen();
  }
  function listen() {
    if (ear) return;
    const R = Listen(), e = new R(); ear = e; e.lang = navigator.language || 'en-GB'; e.interimResults = true;
    let words = '';
    // Some phones start and then never answer at all.
    let dog = setTimeout(() => { if (ear === e && heard) return flush(); if (ear === e) { ear = null; deaf = true; e.abort(); quiet(); answer('Voice is not answering on this phone. Tap the microphone again to leave a voice message, or use the microphone on your keyboard.'); } }, 12000);
    e.onresult = (ev) => {
      clearTimeout(hush);
      const res = ev.results[0]; if (res.isFinal !== false) words = res[0].transcript.trim();
      wave('hearing', (heard + ' ' + res[0].transcript).trim());
    };
    e.onspeechstart = () => { if (ear === e) { clearTimeout(hush); wave('hearing', heard.trim() || 'I can hear you\u2026'); } };
    e.onerror = (ev) => {
      if (ev.error !== 'not-allowed' && ev.error !== 'service-not-allowed') return;
      voice = false; answer('The microphone is not allowed for Stay Natural. Allow it in your phone settings, or use the microphone on your keyboard.');
    };
    e.onend = () => {
      clearTimeout(dog); if (ear !== e) return; ear = null;
      if (panel.hidden || !voice) { heard = ''; return mic(false); }
      if (words) {
        // Keep listening: send only once nothing more is said for a few seconds.
        heard += ' ' + words; clearTimeout(hush); hush = setTimeout(flush, 3000);
        return listen();
      }
      // A pause: keep the microphone open until the three seconds are up.
      if (heard) return listen();
      mic(false);
    };
    mic(true); wave(heard ? 'hearing' : 'listening', heard.trim() || 'Listening\u2026 speak now'); e.start();
  }
  async function startTape() {
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { voice = false; return answer('I could not use the microphone. Allow it in your phone settings, or use the microphone on your keyboard.'); }
    if (panel.hidden) return stream.getTracks().forEach((t) => t.stop());
    const r = new MediaRecorder(stream), parts = [];
    let keep = true, stopMeter = () => {};
    const end = setTimeout(() => r.state !== 'inactive' && r.stop(), 60000);
    r.ondataavailable = (ev) => parts.push(ev.data);
    r.onstop = () => {
      stopMeter(); clearTimeout(end); stream.getTracks().forEach((t) => t.stop()); tape = null; mic(false);
      if (keep) sendVoice(new Blob(parts, { type: r.mimeType || parts[0].type })).catch(fail);
    };
    tape = { stop(send) { keep = send; if (r.state !== 'inactive') r.stop(); } };
    r.start(); mic(true); wave('recording', 'Recording\u2026 speak, then tap the square to send'); stopMeter = meter(stream); bubble('bot', 'Recording. Speak now, then tap the square to send. One minute at most.');
  }
  async function sendVoice(blob) {
    const audio = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); });
    log.querySelectorAll('.hc').forEach((n) => n.remove());
    const mine = bubble('me', 'Voice message', '', URL.createObjectURL(blob));
    const r = await call('voice', { audio, info: info() }).catch((e) => { console.error(e); return null; });
    if (!r || !r.ok) { answer('The voice message did not send. Please try again, or type it.'); return choices([['Send to the team', toTeam]]); }
    if (!r.text) return answer('Your voice message has reached the Stay Natural team. The reply will appear here. For an answer right now, type, or use the microphone on your keyboard.');
    mine.append(r.text.length ? ' \u00b7 ' + r.text : ''); last = r.text; said.push('Me: ' + r.text);
    const chosen = pick(r.text), what = match(r.text);
    if (r.live && what !== 'crisis') return;
    if (chosen && what !== 'crisis') return chosen();
    await RUN[what](r.text);
  }
  async function talk() {
    if (tape) return tape.stop(true);
    if (ear) { if (!heard) return quiet(); voice = false; return flush(); }
    voice = true;
    // iPhones only speak if the first words start from a tap.
    if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    if (canListen()) { speechSynthesis.cancel(); return listen(); }
    if (email && canRecord()) return startTape();
    voice = false; answer((email ? 'This phone cannot record here. ' : 'Sign in to leave a voice message. Or ') + 'Tap the box and use the microphone on your keyboard to speak your problem.');
  }

  function menu() {
    choices([['Talk to me', talk], ['Send a screenshot', () => $('helpShot').click()], ['Notifications', notifications], ['Signing in', signin], ['My plan or content', plan], ['Days and sessions left', left], ['Add to Home Screen', install]]);
  }
  // Replies from the team arrive while Help is open.
  async function fetchTeam(render) {
    const r = await call('history');
    if (!r.ok) return [];
    const team = r.messages.filter((m) => m.sender === 'team' && m.id > seen);
    if (render) team.forEach((m) => { seen = m.id; sent = false; lost = 0; speak(m.body); bubble('team', m.body); set('sn-help-seen', String(m.id)); });
    return r.messages;
  }
  let timer = 0, started = null, reload = false;
  async function open() {
    panel.hidden = false; $('helpDot').hidden = true;
    const who = await store.email();
    if (started !== (who || '')) {
      started = who || ''; email = who; lastBot = ''; sent = false; lost = 0; drop(); log.textContent = ''; said = []; seen = 0;
      let old = []; if (email) old = await fetchTeam(false).catch(() => []);
      old.filter((m) => m.body !== 'Passed to the team.').slice(-20).forEach((m) => { bubble(m.sender === 'member' ? 'me' : m.sender === 'team' ? 'team' : 'bot', m.body, m.url, m.sound); if (m.sender === 'team') { seen = m.id; set('sn-help-seen', String(m.id)); } });
      bubble('bot', 'Hello. I am the automatic helper. I can check this phone and your account, and pass anything else to a person. What is happening?');
      menu();
    }
    clearInterval(timer);
    if (email) timer = setInterval(() => { if (!panel.hidden && document.visibilityState === 'visible') fetchTeam(true).catch((e) => console.error(e)); }, 5000);
  }
  function close() { panel.hidden = true; quiet(); clearInterval(timer); if (reload) { reload = false; $('app').src = 'app.html'; } }
  $('helpOpen').addEventListener('click', () => open().catch(fail));
  addEventListener('message', (e) => { const f = $('app'); if (f && e.source === f.contentWindow && e.data && e.data.type === 'snscroll') $('helpOpen').classList.toggle('away', !!e.data.away); });
  $('helpFromLogin').addEventListener('click', () => { $('cancel').click(); open().catch(fail); });
  $('helpClose').addEventListener('click', close);
  $('helpForm').addEventListener('submit', (e) => { e.preventDefault(); const t = box.value.trim().slice(0, 600); if (!t && !shot) return; quiet(); box.value = ''; (shot ? sendShot(t) : ask(t)).catch(fail); });
  $('helpAttach').addEventListener('click', () => $('helpShot').click());
  $('helpShot').addEventListener('change', () => picked($('helpShot').files[0]).catch(fail));
  $('helpDrop').addEventListener('click', drop);
  mic(false);
  $('helpMic').addEventListener('click', () => talk().catch(fail));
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
