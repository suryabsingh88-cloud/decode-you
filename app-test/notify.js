// "Turn on notifications" bar, shown to a signed-in member until this device is subscribed.
(function () {
  const bar = document.getElementById('notify'), btn = document.getElementById('notifyBtn'), tip = document.getElementById('notifyTip');
  const store = window.store;
  if (!bar || !store || store.demo || !store.push || !('PushManager' in window) || !('Notification' in window)) return;
  const bytes = (k) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function check() {
    const reg = await navigator.serviceWorker.ready;
    const email = await store.email(), sub = await reg.pushManager.getSubscription();
    bar.hidden = !email || Notification.permission === 'denied' || !!sub;
    // The server may have dropped this device; put it back whenever the app is opened.
    if (email && sub && Notification.permission === 'granted') await store.save('push_subscriptions', { endpoint: sub.endpoint, sub: sub.toJSON() }, ['endpoint']);
  }
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      if ((await Notification.requestPermission()) !== 'granted') { bar.hidden = true; return; }
      const { key } = await store.push('key');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
      await store.save('push_subscriptions', { endpoint: sub.endpoint, sub: sub.toJSON() }, ['endpoint']);
      await store.push('test');
      tip.textContent = 'Done. A test notification is on its way.'; btn.hidden = true;
    } catch (e) { console.error(e); tip.textContent = 'That did not work. Please try again.'; btn.disabled = false; }
  });
  const owner = document.getElementById('sendLink');
  // Shown only if the server says this login may send.
  const mine = async () => { if (!owner) return; try { owner.hidden = !(await store.email()) || !(await store.push('count')).ok; } catch (e) { owner.hidden = true; } };
  addEventListener('myspace-auth', () => { check().catch((e) => console.error(e)); mine(); });
  mine();
  check().catch((e) => console.error(e));
})();
