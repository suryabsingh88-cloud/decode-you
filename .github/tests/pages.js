// Opens the pages and the app in a phone-sized browser. Run from the repo root: node .github/tests/pages.js
// Serves the files in this checkout, so it tests the change before anyone sees it. The app runs on made-up members.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const PAGES = ['', 'learn/', 'membership.html', 'membership-plans.html', 'workshop.html', '300-hour-yoga/', 'retreat/', 'philosophy/', 'living-sky/', 'my-space-tour/', 'new/', 'sunday-reset/', 'gift/'];

const server = http.createServer((q, s) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT)) { s.writeHead(403); return s.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) f += '.html';
  if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(s);
});

const bad = [];
const check = (ok, what) => { if (!ok) bad.push(what); };

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  // Only this machine and the one script library the app needs: no analytics, no live database.
  const open = async (demo) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: 'block' });
    await ctx.route('**/*', (r) => /^http:\/\/localhost|^https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase/.test(r.request().url()) ? r.continue() : r.abort());
    if (demo) await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.MYSPACE_CONFIG={};' }));
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + ' ' + r.url().slice(base.length)); });
    return { ctx, page, errors };
  };

  for (const p of PAGES) {
    const { ctx, page, errors } = await open(false);
    await page.goto(base + p, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(800);
    check((await page.evaluate(() => document.body.innerText.trim().length)) > 20, p + ': page is blank');
    errors.forEach((e) => check(false, p + ': ' + e));
    await ctx.close();
  }

  for (const dir of ['app/', 'app-test/']) {
    // A member signs in, sees Home, and can open the library and a chapter.
    const { ctx, page, errors } = await open(true);
    await page.goto(base + dir, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const got = await page.evaluate(async () => {
      const s = window.store, seen = {};
      seen.stranger = (await s.requestCode('nobody@example.com')).ok;
      seen.wrongCode = (await s.verify('year@example.com', '000000')).ok;
      seen.signIn = (await s.verify('year@example.com', '123456')).ok;
      window.addEventListener('message', (e) => { const d = e.data || {}; if (d.type) seen[d.type] = d; });
      return seen;
    });
    check(got.stranger === false, dir + ': a stranger was offered a code');
    check(got.wrongCode === false, dir + ': a wrong code was accepted');
    check(got.signIn === true, dir + ': a member could not sign in');
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const app = page.frameLocator('#app');
    const home = await app.locator('body').innerText().catch(() => '');
    check(/Sample theme|steady warmth|A sample line/i.test(home), dir + ': Home did not show the member\'s content');
    // The library opens and one chapter has its text.
    const frame = page.frames().find((f) => f.url().includes('app.html'));
    const lib = await frame.evaluate(() => new Promise((done) => {
      setTimeout(() => done({}), 8000);
      addEventListener('message', (e) => {
        const d = e.data || {};
        if (d.type === 'lib' && d.on && d.books.length) parent.postMessage({ type: 'libChapter', book: d.books[0].id, idx: 0 }, '*');
        if (d.type === 'libChapterData') done({ chapter: !!d.html });
      });
      parent.postMessage({ type: 'libReq' }, '*');
    }));
    check(lib.chapter === true, dir + ': a book chapter did not open');
    errors.forEach((e) => check(false, dir + ': ' + e));
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(bad.join('\n') || 'page and app checks passed');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
