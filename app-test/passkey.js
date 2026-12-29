// Face ID / fingerprint sign-in (passkeys). Email code or Approve once, then this.
(function () {
  const $ = (id) => document.getElementById(id);
  const store = window.store;
  if (!store || store.demo || !store.passkeyIn || !window.PublicKeyCredential) return;
  const flag = (v) => { try { if (v) localStorage.setItem('sn-passkey', v); return localStorage.getItem('sn-passkey'); } catch (e) { return null; } };
  // Offered only on a phone where it was set up: elsewhere the phone may list someone else's saved passkey.
  $('passkeyIn').hidden = flag() !== 'yes';
  $('passkeyIn').addEventListener('click', async () => {
    $('msg').textContent = '';
    let ok = false;
    try { ok = await store.passkeyIn(); } catch (e) { console.error(e); }
    if (!ok) { $('msg').textContent = 'That did not work. Sign in by email first, then set up Face ID or fingerprint.'; return; }
    flag('yes');
    try { localStorage.removeItem('snCode'); } catch (e) {}
    location.reload();
  });
  async function offer() {
    const bar = $('passkeyBar');
    bar.hidden = !(await store.email()) || !!flag();
  }
  $('passkeyNo').addEventListener('click', () => { flag('no'); $('passkeyBar').hidden = true; });
  $('passkeyAdd').addEventListener('click', async () => {
    $('passkeyAdd').disabled = true;
    try {
      await store.passkeyAdd();
      flag('yes');
      $('passkeyTip').textContent = 'Done. Next time, tap "Sign in with Face ID or fingerprint".';
      $('passkeyAdd').hidden = true;
      setTimeout(() => { $('passkeyBar').hidden = true; }, 5000);
    } catch (e) {
      console.error(e);
      $('passkeyTip').textContent = 'Not set up. You can try again, or keep using email.';
      $('passkeyAdd').disabled = false;
    }
  });
  addEventListener('myspace-auth', () => offer().catch((e) => console.error(e)));
  offer().catch((e) => console.error(e));
})();
