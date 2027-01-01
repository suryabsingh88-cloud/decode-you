// The real database. Access is decided by the table rules in schema.sql, not here.
window.supabaseStore = function (cfg) {
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { experimental: { passkey: true } } });
  const ok = (r) => { if (r.error) throw r.error; return r.data; };
  return {
    async refresh() { const email = await this.email(); if (email) return !(await sb.functions.invoke('check-plan', { body: { email } })).error; },
    async push(action, extra) { const r = await sb.functions.invoke('push', { body: { action, ...extra } }); if (r.error) throw r.error; return r.data; },
    async help(action, extra) { const r = await sb.functions.invoke('help', { body: { action, ...extra } }); if (r.error) throw r.error; return r.data; },
    async requestCode(email, back) {
      await sb.functions.invoke('check-plan', { body: { email } });
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back || location.href.split('#')[0] } });
      return error ? { ok: false, message: error.message } : { ok: true, link: !cfg.emailCode };
    },
    async verify(email, token) { const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' }); return error ? { ok: false, message: 'That code is not right or has expired.' } : { ok: true }; },
    // The waiting side of "Approve": null until the button in the email has been tapped.
    async claim(secret) { const r = await sb.functions.invoke('approve', { body: { action: 'claim', secret } }); return r.data ? r.data.t : null; },
    async verifyLink(token_hash) { const { error } = await sb.auth.verifyOtp({ token_hash, type: 'email' }); return !error; },
    // Face ID / fingerprint. Only for someone who has already signed in once by email.
    async passkeyIn() { const { error } = await sb.auth.signInWithPasskey(); return !error; },
    async passkeyAdd() { const { error } = await sb.auth.registerPasskey(); if (error) throw error; },
    // Google's signed ID token; the members-only rules still decide who gets in.
    async googleIn(token, nonce) {
      // A first-time member has no plan here yet, so look it up before the members-only sign-up rule runs.
      try { const p = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); await sb.functions.invoke('check-plan', { body: { email: String(p.email || '').toLowerCase() } }); } catch (e) {}
      const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token, nonce }); return error ? { ok: false, message: error.message } : { ok: true }; },
    async email() { const { data } = await sb.auth.getSession(); return data.session ? data.session.user.email.toLowerCase() : null; },
    async logout() { await sb.auth.signOut(); },
    async hasAccess() { return ok(await sb.rpc('i_have_access')) === true; },
    async rows(name) { return ok(await sb.from(name).select('*').limit(1000)); },
    async remove(name, column, value) { ok(await sb.from(name).delete().eq(column, value)); },
    async save(name, row, keys) { ok(await sb.from(name).upsert({ ...row, email: await this.email() }, { onConflict: ['email', ...keys].join(',') })); },
    async add(name, row) { ok(await sb.from(name).insert({ ...row, email: await this.email() })); },
    async remove(name, id) { ok(await sb.from(name).delete().eq('id', id)); },
    async rpc(name, args) { return ok(await sb.rpc(name, args)); }
  };
};
