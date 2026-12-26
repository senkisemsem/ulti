// A src/ fájljaiból összerakja a játékot (index.html) és az offline tárolót (sw.js).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, 'src', f), 'utf8'), out = (f, t) => fs.writeFileSync(path.join(root, f), t);
out('index.html', read('page.html')
  .replace('/*STYLE*/', () => read('style.css').trim())
  .replace('/*ENGINE*/', () => read('engine.js').trim()));
const files = ['index.html', 'manifest.webmanifest', ...['lapok', 'betuk', 'ikonok'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => /\.(webp|woff2|png)$/.test(f)).sort().map(f => d + '/' + f))];
const hash = crypto.createHash('sha256').update(read('sw.js'));
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(root, f)));
out('sw.js', read('sw.js').replace('/*VERSION*/', hash.digest('hex').slice(0, 12)).replace('/*FILES*/', ["'./'", ...files.map(f => `'${f}'`)].join(', ')));
