// "Add to home screen" bar. Hidden once My Space is opened from the home screen.
(function () {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
  const bar = document.getElementById('install'), btn = document.getElementById('installBtn'), tip = document.getElementById('installTip');
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let offer = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; bar.hidden = false; });
  addEventListener('appinstalled', () => { bar.hidden = true; });
  if (ios) bar.hidden = false;
  btn.addEventListener('click', async () => {
    if (offer) { offer.prompt(); await offer.userChoice; offer = null; bar.hidden = true; return; }
    tip.textContent = 'In Safari, tap Share, then "Add to Home Screen".'; btn.hidden = true;
  });
})();
