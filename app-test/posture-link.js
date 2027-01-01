// Shows a private link on the home screen, only when this sign-in can open it.
(function () {
  const a = document.getElementById('postureOpen'), store = window.store;
  if (!a || !store || store.demo) return;
  const check = async () => { try { a.hidden = !(await store.email()) || !(await store.rows('sky_key')).some((r) => r.id === 'posture'); } catch (e) { a.hidden = true; } };
  addEventListener('myspace-auth', check);
  check();
})();
