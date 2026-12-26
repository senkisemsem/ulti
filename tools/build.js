// A src/ három fájljából összerakja a játékot: index.html
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
fs.writeFileSync(path.join(root, 'index.html'), read('page.html')
  .replace('/*STYLE*/', () => read('style.css').trim())
  .replace('/*ENGINE*/', () => read('engine.js').trim()));
