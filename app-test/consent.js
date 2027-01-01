// Consent at first sign-in, changeable later from More. Shown to the owner only until launch (consent_state decides).
(function () {
  const store = window.store, frame = document.getElementById('app');
  if (!store || store.demo) return;
  const VERSION = '2027-01-draft';
  const a = (t, h) => '<a href="' + h + '" target="_blank" rel="noopener" style="color:#556B3E">' + t + '</a>';
  const box = document.createElement('div');
  box.id = 'consent'; box.hidden = true;
  box.style.cssText = 'position:fixed;inset:0;z-index:50;background:#F6F1E7;overflow:auto;padding:24px 18px calc(24px + env(safe-area-inset-bottom));font:15px/1.5 system-ui,sans-serif;color:#2D3A24';
  const row = (id, text) => '<label style="display:flex;gap:12px;align-items:flex-start;margin:14px 0"><input type="checkbox" id="' + id + '" style="width:22px;height:22px;flex:none;margin:0">' + '<span>' + text + '</span></label>';
  box.innerHTML = '<form style="max-width:420px;margin:auto"><h2 style="margin:0 0 6px">Before you start</h2>'
    + '<p>Stay Natural gives general wellbeing guidance. It is not medical advice and does not replace a doctor. In an emergency call your local emergency number (999 in the UK, 112 in India and Europe, 911 in the US and Canada, 000 in Australia).</p>'
    + row('cTerms', 'I am 18 or over and I agree to the ' + a('terms', 'https://www.staynatural.world/terms-and-conditions') + ' and ' + a('privacy policy', 'https://www.staynatural.world/privacy-policy') + '. <b>Needed to use the app.</b><br><small>18 or over because we keep health information, and some countries, including India, require a parent\'s consent for anyone younger.</small>')
    + row('cHealth', 'Keep what I share about my mood, sleep, digestion and health, including in Help chats, to guide me. Needed to save check-ins and scores.')
    + row('cOffers', 'Send me news and offers. Optional.')
    + '<p id="cMsg" role="status" style="color:#A03A22;min-height:1.2em"></p>'
    + '<button style="width:100%;min-height:48px;border:0;border-radius:999px;background:#556B3E;color:#fff;font-weight:700">Save and continue</button>'
    + '<button type="button" id="cClose" hidden style="width:100%;min-height:44px;margin-top:8px;border:0;background:none;color:#556B3E">Close</button></form>';
  document.body.appendChild(box);
  const $ = (id) => document.getElementById(id);
  let row0 = null;
  async function show(asked) {
    try {
      if (!(await store.email()) || !(await store.hasAccess())) { box.hidden = true; return; }
      const s = await store.rpc('consent_state');
      if (!s || !s.on) return;
      row0 = s.row;
      if (!asked && row0 && row0.version === VERSION) return;
      $('cTerms').checked = !!row0; $('cHealth').checked = !!(row0 && row0.health); $('cOffers').checked = !!(row0 && row0.offers);
      $('cClose').hidden = !row0; $('cMsg').textContent = ''; box.hidden = false;
    } catch (e) { console.error('consent', e); }
  }
  box.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!$('cTerms').checked) { $('cMsg').textContent = 'Please tick the first box to use the app.'; return; }
    try {
      const now = new Date().toISOString();
      await store.save('consents', { version: VERSION, agreed_at: (row0 && row0.agreed_at) || now, health: $('cHealth').checked, offers: $('cOffers').checked, updated_at: now }, []);
      box.hidden = true;
    } catch (x) { $('cMsg').textContent = 'That did not save. Please try again.'; }
  });
  $('cClose').addEventListener('click', () => { box.hidden = true; });
  // A check-in that cannot be saved without the health yes opens the screen instead of failing silently.
  const save = store.save.bind(store);
  store.save = async (name, data, keys) => {
    try { return await save(name, data, keys); }
    catch (x) { if (name === 'check_ins' || name === 'programme_scores') await show(true); throw x; }
  };
  addEventListener('message', (e) => { if (e.source === frame.contentWindow && e.data && e.data.type === 'consent') show(true); });
  addEventListener('myspace-auth', () => show());
  show();
})();
