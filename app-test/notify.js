// "Turn on notifications" bar, shown to a signed-in member until this device is subscribed.
(function () {
  const bar = document.getElementById('notify'), btn = document.getElementById('notifyBtn'), tip = document.getElementById('notifyTip');
  const store = window.store;
  if (!bar || !store || store.demo || !store.push || !('PushManager' in window) || !('Notification' in window)) return;
  const bytes = (k) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  // Subscribes this device (no prompt once permission is granted) and records it against the login.
  async function register(reg, sub) {
    if (!sub) {
      const { key } = await store.push('key');
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    }
    await store.save('push_subscriptions', { endpoint: sub.endpoint, sub: sub.toJSON() }, ['endpoint']);
    try { localStorage.setItem('sn-push', '1'); } catch (e) {}
  }
  // Used by Help: register this phone again, replacing a registration the server no longer has.
  window.snPush = { async register() {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (sub && !(await store.rows('push_subscriptions')).some((r) => r.endpoint === sub.endpoint)) { await sub.unsubscribe(); sub = null; }
    await register(reg, sub);
    bar.hidden = true;
  } };
  const show = (text, button) => { tip.textContent = text; btn.hidden = !button; btn.disabled = false; bar.hidden = false; };
  // Runs on every open and every return to the app, so a lost registration repairs itself.
  const off = () => { try { return localStorage.getItem('sn-push-off') === '1'; } catch (e) { return false; } };
  async function repair() {
    const email = await store.email();
    if (!email) { bar.hidden = true; return; }
    // The member switched notifications off: do not register again or ask again.
    if (off()) { bar.hidden = true; return; }
    if (Notification.permission === 'denied') return show('Notifications are blocked. Allow them for Stay Natural in your phone settings.', false);
    if (Notification.permission !== 'granted') {
      let had = false; try { had = !!localStorage.getItem('sn-push'); } catch (e) {}
      return show(had ? 'Notifications were switched off on this phone.' : 'Get reminders from Stay Natural', true);
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // The server removes a device once the push service says it is gone. Such a subscription is dead: replace it.
    if (sub && !(await store.rows('push_subscriptions')).some((r) => r.endpoint === sub.endpoint)) { await sub.unsubscribe(); sub = null; }
    try { await register(reg, sub); bar.hidden = true; }
    catch (e) { console.error(e); show('Get reminders from Stay Natural', true); }
  }
  let busy = Promise.resolve();
  async function turnOff() {
    try {
      try { localStorage.setItem('sn-push-off', '1'); localStorage.removeItem('sn-push'); } catch (e) {}
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await store.remove('push_subscriptions', 'endpoint', sub.endpoint); await sub.unsubscribe(); }
      tip.textContent = 'Notifications are off on this phone.'; btn.hidden = false; btn.disabled = false; bar.hidden = false;
    } catch (e) { console.error(e); show('That did not work. You can also turn them off in your phone settings.', false); }
  }
  addEventListener('message', (e) => {
    const f = document.getElementById('app');
    if (e.source === f.contentWindow && e.data && e.data.type === 'pushoff') {
      if (!off()) { busy = busy.then(turnOff); return; }
      try { localStorage.removeItem('sn-push-off'); } catch (x) {}
      check();
    }
  });
  const check = () => (busy = busy.then(repair).catch((e) => console.error(e)));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try { localStorage.removeItem('sn-push-off'); } catch (e) {}
    try {
      const answer = await Notification.requestPermission();
      // Never vanish without a word: say what to do when the phone did not say yes.
      if (answer === 'denied') return show('Notifications are blocked. Allow them for Stay Natural in your phone settings.', false);
      if (answer !== 'granted') return show('Tap Turn on again, then choose Allow', true);
      const reg = await navigator.serviceWorker.ready;
      await register(reg, await reg.pushManager.getSubscription());
      await store.push('test');
      tip.textContent = 'Done. A test notification is on its way.'; btn.hidden = true;
    } catch (e) { console.error(e); tip.textContent = 'That did not work. Please try again.'; btn.disabled = false; }
  });
  const owner = document.getElementById('sendLink');
  // Shown only if the server says this login may send.
  const mine = async () => { if (!owner) return; try { owner.hidden = !(await store.email()) || !(await store.push('count')).ok; } catch (e) { owner.hidden = true; } };
  addEventListener('myspace-auth', () => { check(); mine(); });
  mine();
  check();
})();
