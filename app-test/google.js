// "Continue with Google". Google proves the email; the members-only rules decide access.
(function () {
  const $ = (id) => document.getElementById(id);
  const store = window.store, clientId = (window.MYSPACE_CONFIG || {}).googleClientId;
  if (!store || store.demo || !store.googleIn || !clientId) return;
  let nonce = '';
  async function done(res) {
    $('msg').textContent = '';
    let r;
    try { r = await store.googleIn(res.credential, nonce); } catch (e) { console.error(e); r = { ok: false }; }
    if (!r.ok) { $('msg').textContent = /members/i.test(r.message || '') ? 'That Google account is not your member email. Try another, or use the email code.' : 'Google sign-in did not work. Use the email code instead.'; return; }
    try { localStorage.removeItem('snCode'); } catch (e) {}
    location.reload();
  }
  async function start() {
    const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
    nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
    const hashed = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
    window.google.accounts.id.initialize({ client_id: clientId, callback: done, nonce: hashed, use_fedcm_for_prompt: true });
    window.google.accounts.id.renderButton($('googleBtn'), { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(300, window.innerWidth - 80) });
  }
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true;
  s.onload = () => start().catch((e) => console.error(e));
  document.head.appendChild(s);
})();
