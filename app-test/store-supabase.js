// The real database. Access is decided by the table rules in schema.sql, not here.
window.supabaseStore = function (cfg) {
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);
  const ok = (r) => { if (r.error) throw r.error; return r.data; };
  return {
    async refresh() { const email = await this.email(); if (email) await sb.functions.invoke('check-plan', { body: { email } }); },
    async push(action, extra) { const r = await sb.functions.invoke('push', { body: { action, ...extra } }); if (r.error) throw r.error; return r.data; },
    async requestCode(email) {
      await sb.functions.invoke('check-plan', { body: { email } });
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.href.split('#')[0] } });
      return error ? { ok: false, message: error.message } : { ok: true, link: !cfg.emailCode };
    },
    async verify(email, token) { const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' }); return error ? { ok: false, message: 'That code is not right or has expired.' } : { ok: true }; },
    async email() { const { data } = await sb.auth.getSession(); return data.session ? data.session.user.email.toLowerCase() : null; },
    async logout() { await sb.auth.signOut(); },
    async hasAccess() { return ok(await sb.rpc('i_have_access')) === true; },
    async rows(name) { return ok(await sb.from(name).select('*').limit(1000)); },
    async save(name, row, keys) { ok(await sb.from(name).upsert({ ...row, email: await this.email() }, { onConflict: ['email', ...keys].join(',') })); },
    async rpc(name, args) { return ok(await sb.rpc(name, args)); }
  };
};
