// The "Remind me" button, shown to a signed-in member.
(function () {
  const a = document.getElementById('remindOpen'), store = window.store;
  if (!a || !store || store.demo) return;
  const check = async () => { try { a.hidden = !(await store.email()) || !(await store.hasAccess()); } catch (e) { a.hidden = true; } };
  addEventListener('myspace-auth', check);
  check();
})();
