// Demo data, in this browser's memory only. Every member, code and text is made up.
window.demoStore = function () {
  const YEAR = '59a83f94-284b-46dc-acd5-313b48dd282e', MONTH = '2f6bf29f-8fe0-4c5d-b247-babaa8847ceb', GIFT = 'a31437f3-488f-4e09-b88b-b7fcd36e2e5f';
  const DAY = 86400000, now = Date.now(), iso = (t) => new Date(t).toISOString(), ym = iso(now).slice(0, 7);
  const plans = { 'month@example.com': [[MONTH, 'Sample monthly', 20]], 'year@example.com': [[YEAR, 'Sample yearly', 200]], 'gift@example.com': [[GIFT, 'Christmas gift month', 30]], 'ended@example.com': [[MONTH, 'Sample monthly', -1]] };
  const keep = () => { try { return window.sessionStorage; } catch (e) { return null; } };
  let me = (keep() && keep().getItem('demo-member')) || null; const codes = [{ code: 'WF-SAMPLE01', by: null }, { code: 'WF-SAMPLE02', by: null }];
  const live = () => (plans[me] || []).filter((p) => p[2] > 0);
  const next = new Date(); next.setUTCDate(next.getUTCDate() + ((7 - next.getUTCDay()) % 7 || 7)); next.setUTCHours(8, 0, 0, 0);
  const para = (s) => '<p>' + s + '</p>';
  const lorem = para('Sample text, written only to fill the page. Nothing here comes from the real book.').repeat(14);
  const t = {
    sunday_sessions: [{ title: 'Sunday Reset', session_date: next.toISOString(), join_link: 'https://example.invalid/join' }],
    monthly_themes: [{ month: ym, title: 'Sample theme: steady warmth', body: 'Two short lines that say what this month is about.', practices: 'Warm water|leaf\nSlow breathing|breath', question: 'What helped you today?' }],
    practice_materials: [{ month: ym, title: 'Sample practice sheet', kind: 'PDF', link: 'https://example.invalid/sheet', note: '2 pages' }],
    daily_lines: [{ body: 'A sample line for your day.', when_of_day: 'any' }],
    client_guidance: [], client_profile: [], check_ins: [], usage_log: [], reading_progress: [], access_requests: [],
    books: [{ book_id: 'winter-fire', title: 'The Winter Fire (sample)', subtitle: 'Sample text only', author: 'Surya B Singh', sort_order: 1, cover: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='400'%3E%3Crect width='100%25' height='100%25' fill='%235a3a22'/%3E%3Ctext x='50%25' y='50%25' fill='%23f6f1e7' font-size='30' text-anchor='middle'%3EWinter Fire%3C/text%3E%3C/svg%3E" }],
    book_chapters: ['Before you begin', 'The first fire', 'Warm mornings'].map((n, i) => ({ book_id: 'winter-fire', idx: i, kicker: i ? 'Chapter ' + i : '', title: n, part: false, len: 1100, html: lorem })),
    library_items: [
      ['Video corner', 'Sample reel', 'A made-up clip', 'Watch', 'reel', { v: '' }],
    ['Ebooks', 'The Winter Fire (sample)', 'Sample pages only', 'Read', 'ebook', { k: 'html', html: '<!doctype html><body style="font:17px/1.6 Georgia,serif;padding:20px"><h1>Sample page</h1>' + lorem }],
      ['Journals', 'Sample journal', 'Four weeks', 'Write', 'journal', { k: 'j2', head: 'SAMPLE JOURNAL', name: 'Light and calm', sub: 'Four weeks', lead: 'Sample opening text.', weeks: [{ id: 'w1', lab: 'Week 1', title: 'Begin gently', pr: 'A sample practice.', q: [['Notice', 'What did you notice?']], days: 7 }] }],
      ['Newsletters', 'Sample newsletter', 'A short letter', 'Read', 'letter', { k: 'letter', body: ['Dear reader,', 'A sample letter.', 'With warmth'] }]
    ].map((x, i) => ({ section: x[0], title: x[1], two_lines: x[2], status: x[3], kind: x[4], content: x[5], section_order: i, sort_order: i }))
  };
  const access = () => !!me && (me === 'list@example.com' || live().length > 0);
  const own = ['client_guidance', 'client_profile', 'check_ins', 'reading_progress'];
  const card = () => { const y = live().some((p) => p[0] === YEAR || p[0] === GIFT); const c = codes.find((c) => c.by === me);
    return { show: !!me, yearly: y, gift: live().some((p) => p[0] === GIFT), code: y && c ? c.code : null }; };
  return {
    demo: true,
    async requestCode(email) { return plans[email] && plans[email][0][2] > 0 || email === 'list@example.com' ? { ok: true } : { ok: false, message: 'My Space is for members.' }; },
    async verify(email, code) { if (code !== '123456') return { ok: false, message: 'That code is not right.' }; me = email; if (keep()) keep().setItem('demo-member', me); return { ok: true }; },
    async email() { return me; },
    async logout() { me = null; if (keep()) keep().removeItem('demo-member'); },
    async hasAccess() { return access(); },
    async rows(name) { if (!access()) return []; return (t[name] || []).filter((r) => !own.includes(name) || r.email === me); },
    async save(name, row, keys) { if (!access()) throw new Error('no access'); row = { ...row, email: me }; const i = t[name].findIndex((r) => r.email === me && keys.every((k) => r[k] === row[k])); if (i < 0) t[name].push(row); else t[name][i] = row; },
    async rpc(name) {
      if (name === 'my_plans') return live().map((p) => ({ plan_id: p[0], plan_name: p[1], ends_at: iso(now + p[2] * DAY) }));
      if (name === 'my_book_card') return card();
      if (name === 'claim_book_code') { if (!card().yearly) return { ok: false, reason: 'plan' }; let c = codes.find((c) => c.by === me) || codes.find((c) => !c.by); if (!c) return { ok: false, reason: 'none' }; c.by = me; return { ok: true, code: c.code }; }
      return null;
    }
  };
};
