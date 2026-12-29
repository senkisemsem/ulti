// Minden játékhelyzetet lefényképez több képernyőméretben, és jelzi, ha valami kilóg: node tools/nezetek.js 800x360 1280x800
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), U = require('../src/engine.js');
const out = path.join(__dirname, '..', 'kepek'); fs.mkdirSync(out, { recursive: true });
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // ismételhető helyzetek
const auto = S => U.apply(S, { t: 'play', card: U.legal(S, S.turn)[0] });
const deal = (code, seat, f) => { for (let i = 0; ; i++) { if (i > 20000) throw new Error("nincs ilyen helyzet: " + code); let S = U.deal({ first: (seat + 2) % 3, scores: [-128, 96, 32], round: 4 }, {}); S = U.apply(S, { t: 'bid', code, drop: S.hands[seat].slice(0, 2) }); for (let i = 0; i < 3; i++) S = U.apply(S, { t: 'pass' }); const r = f(S); if (r) return r; } };
const first = S => { if (S.phase === 'trump') S = U.apply(S, { t: 'trump', suit: 2 }); for (let i = 0; i < 3; i++) S = auto(S); return S.phase === 'kontra' ? S : null; };
const all = S => U.apply(S, { t: 'kontra', items: U.kEligible(S, S.turn) }), none = S => { while (S.phase === 'kontra') S = U.apply(S, { t: 'kontra', items: [] }); return S; };
const states = {
  licit: (() => { let S = U.deal({ first: 0, scores: [-128, 96, 32], round: 4 }, {}); S = U.apply(S, { t: 'bid', code: '4UR', drop: S.hands[1].slice(0, 2) }); S = U.apply(S, { t: 'pass' }); return U.apply(S, { t: 'take' }); })(),
  talon: (() => { let S = U.deal({ first: 0, scores: [-128, 96, 32], round: 4 }, {}); S = U.apply(S, { t: 'bid', code: '4UR', drop: S.hands[1].slice(0, 2) }); return U.apply(S, { t: 'pass' }); })(),
  adu: deal('4UA', 0, S => S),
  kontra: deal('4UA', 2, S => { S = first(S); return S && S.turn === 0 ? S : null; }),
  rekontra: deal('N2', 0, S => { S = first(S); return S && all(all(S)); }),
  jatek: deal('4UAR', 0, S => { S = first(S); if (!S) return; S = none(all(S)); while (S.phase === 'play' && S.turn !== 0) S = auto(S); return S.phase === 'play' && S.trick.length === 2 ? S : null; }),
  teritett: deal('OR', 2, S => { S = first(S); if (!S) return; S = none(S); while (S.phase === 'play' && S.turn !== 0) S = auto(S); return S.phase === 'play' && S.trick.length ? S : null; }),
  vege: deal('UAR', 0, S => { S = first(S); if (!S) return; S = none(all(S)); while (S.phase !== 'end') S = auto(S); return S.result.items.length >= 4 ? S : null; }),
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(process.argv.slice(2).map(async size => {
    const [w, h] = size.split('x').map(Number), p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => { bad++; console.log(size, 'HIBA', e.message); });
    await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
    for (const [n, S] of Object.entries(states)) {
      await p.evaluate(S => { localStorage['ulti.v1'] = JSON.stringify({ S, hist: [], opt: { plain: false, confirm: false, fast: false } }); }, S);
      await p.reload(); await p.waitForTimeout(600);
      const m = await p.evaluate(() => {
        const r = [], W = innerWidth, H = innerHeight, mid = document.getElementById('mid'), box = e => e.getBoundingClientRect();
        if (mid.scrollHeight - mid.clientHeight > 1 && !mid.querySelector('.table')) r.push('görgetni kell ' + (mid.scrollHeight - mid.clientHeight));
        for (const e of document.querySelectorAll('button,.face,.plaque,.table .card,.say,.openhand span')) { const x = box(e); if (x.width && (x.left < -1 || x.top < -1 || x.right > W + 1 || x.bottom > H + 1)) r.push('kilóg ' + (e.id || e.className)); }
        const parts = ['header', '#opps', '#con', '#mid', '#me', '#hand'].map(q => [q, document.querySelector(q)]).filter(([, e]) => box(e).height && box(e).width);
        for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = box(parts[i][1]), c = box(parts[j][1]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 2 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2) r.push('átfed ' + parts[i][0] + parts[j][0]); }
        const plaque = document.querySelector('.plaque'); if (plaque) for (const c of document.querySelectorAll('.table .card')) { const a = box(plaque), x = box(c); if (Math.min(a.right, x.right) - Math.max(a.left, x.left) > 2 && Math.min(a.bottom, x.bottom) - Math.max(a.top, x.top) > 4) r.push('lap a táblán'); }
        const who = document.querySelector('.who'); if (plaque && who) { const a = box(plaque), x = box(who); if (Math.min(a.right, x.right) - Math.max(a.left, x.left) > 2 && Math.min(a.bottom, x.bottom) - Math.max(a.top, x.top) > 2) r.push('tábla a neveden'); }
        const k = document.querySelector('#hand .card'); return [r, k && box(k).width ? Math.round(box(k).width) : 0];
      });
      if (m[0].length) { bad++; console.log(size, n, [...new Set(m[0])].join('; ')); } else if (n === 'jatek') console.log(size, 'kézben lévő lap szélessége:', m[1]);
      await p.screenshot({ path: path.join(out, `${size}-${n}.png`) });
    }
  }));
  await b.close(); console.log(bad ? bad + ' gond' : 'minden kifér');
})();
