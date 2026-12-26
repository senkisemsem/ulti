// Az alkalmazásikonok elkészítése: node tools/ikon.js (Playwright kell hozzá)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const uri = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(root, f)).toString('base64');
const font = fs.readdirSync(path.join(root, 'betuk')).find(f => /^Vollkorn.*-latin\.woff2$/.test(f));
const page = (size, k, r) => `<style>@font-face{font-family:V;font-weight:700 900;src:url(${uri('betuk/' + font, 'font/woff2')})}body{margin:0;background:transparent}
#i{width:${size}px;height:${size}px;border-radius:${r * size}px;background:radial-gradient(circle at 50% 42%,#3350ad,#1a2a63 60%,#0d1638);position:relative;overflow:hidden;--u:${size * k / 100}px}
#c{position:absolute;left:50%;top:50%;width:calc(54*var(--u));height:calc(80*var(--u));margin:calc(-40*var(--u)) 0 0 calc(-27*var(--u));transform:rotate(-8deg);background:#fff;border-radius:calc(6*var(--u));box-shadow:0 calc(3*var(--u)) calc(8*var(--u)) #0009}
b{position:absolute;left:0;right:0;top:calc(4*var(--u));text-align:center;font:800 calc(25*var(--u))/1 V;color:#111b42}img{position:absolute;left:calc(7*var(--u));top:calc(32*var(--u));width:calc(40*var(--u))}</style><div id="i"><div id="c"><b>VII</b><img src="${uri('src/ikon-piros.png', 'image/png')}"></div></div>`;
(async () => {
  fs.mkdirSync(path.join(root, 'ikonok'), { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
  for (const [n, s, k, r] of [['192', 192, 1.02, .2], ['512', 512, 1.02, .2], ['maszk-512', 512, .8, 0]]) {
    await p.setContent(page(s, k, r)); await p.evaluate(() => document.fonts.load('800 40px V')); await p.waitForTimeout(150);
    await p.locator('#i').screenshot({ path: path.join(root, 'ikonok', n + '.png'), omitBackground: true });
  }
  await b.close();
})();
