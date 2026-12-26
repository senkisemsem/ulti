// Ellenőrzi, hogy a játék telepíthető, és hálózat nélkül is elindul: node tools/offline.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]).replace(/^\/ulti\//, ''); f = path.join(root, f || 'index.html'); if (!q.url.startsWith('/ulti/') || !f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f)); });
srv.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${srv.address().port}/ulti/`, b = await chromium.launch(), x = await b.newContext({ viewport: { width: 392, height: 800 } }), p = await x.newPage(), bad = [];
  p.on('pageerror', e => bad.push(e.message)); p.on('requestfailed', r => bad.push('sikertelen: ' + r.url())); p.on('request', r => { if (!r.url().startsWith(url) && !/^(blob|data):/.test(r.url())) bad.push('külső kérés: ' + r.url()); });
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  const c = await x.newCDPSession(p); console.log('telepítési hibák:', JSON.stringify((await c.send('Page.getInstallabilityErrors')).installabilityErrors), 'manifest hibák:', JSON.stringify((await c.send('Page.getAppManifest')).errors));
  await p.waitForSelector('#hand .card'); const before = await p.evaluate(() => JSON.parse(localStorage['ulti.v1']).S.round);
  srv.closeAllConnections(); srv.close(); await x.setOffline(true); // nincs kiszolgáló, nincs hálózat
  await p.goto(url); await p.waitForSelector('#hand .card'); await p.waitForTimeout(700);
  console.log('offline:', JSON.stringify(await p.evaluate(async r => { await Promise.all([...document.images].map(i => i.decode())); return { lapok: document.querySelectorAll('#hand .card').length, képek: [...document.images].every(i => i.naturalWidth > 0), betűk: (await Promise.all([document.fonts.load('800 20px Vollkorn', 'aő'), document.fonts.load("700 16px 'Alegreya Sans'", 'aű')])).every(l => l.length === 2), állás: JSON.parse(localStorage['ulti.v1']).S.round === r }; }, before)));
  fs.mkdirSync(path.join(root, 'kepek'), { recursive: true }); await p.screenshot({ path: path.join(root, 'kepek', 'offline.png') });
  console.log('hibák:', bad); await b.close(); process.exit(bad.length ? 1 : 0);
});
