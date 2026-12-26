/* Ulti: szabályok és gépi játékos. Lap = szín*8 + rang.
   Színek: 0 piros, 1 zöld, 2 makk, 3 tök. Rangok: 0 VII, 1 VIII, 2 IX, 3 X, 4 alsó, 5 felső, 6 király, 7 ász.
   Ülések: 0 a játékos, 1 a jobb oldali gép (ő következik), 2 a bal oldali gép. */
const Ulti = (() => {
  const SUITS = ['piros', 'zöld', 'makk', 'tök'];
  const RANKS = ['VII', 'VIII', 'IX', 'X', 'Alsó', 'Felső', 'Király', 'Ász'];

  /* ---------- Licitek ---------- */
  // P parti, 4 40-100, 2 20-100, U ulti, A négy ász, D durchmars, O terített durchmars, R piros
  // B0 betli, B1 rebetli, B2 terített betli; N0 színtelen durchmars, N1 redurchmars, N2 terített színtelen
  const LADDER = [
    'P', 'PR', '4', 'A', 'U', 'B0', 'D N0', '4A', '4U', '4R 2', 'UA', 'AR', 'UR', '4D UD', 'B1',
    '4UA', '2A', '2U', 'N1 DR O', '4UD', '2D', '2UA', '4AR 4UR 4O UO', '2R', 'UAR', '2UD', '4UO',
    '4DR UDR 2O', 'B2', '4UAR', '2UO', '2AR', '2UR', 'OR N2', '4UDR', '2DR', '2UAR', '4OR UOR',
    '2UDR', '4UOR', '2OR', '2UOR'];
  const RANK = {};
  LADDER.forEach((row, i) => row.split(' ').forEach(c => { RANK[c] = i + 1; }));
  const TOP = LADDER.length;

  const cache = {};
  function bid(code) {
    if (cache[code]) return cache[code];
    const nt = code[0] === 'B' || code[0] === 'N', has = x => !nt && code.includes(x), red = has('R'), m = red ? 2 : 1;
    const b = { code, nt, red, m, rank: RANK[code], h: has('4') ? 40 : has('2') ? 20 : 0, u: has('U'), a: has('A'),
      d: has('D') || has('O') || code[0] === 'N', open: has('O') || (nt && code[1] === '2'), b: code[0] === 'B', comps: [] };
    if (nt) b.comps.push(b.b ? { id: 'b', name: 'betli', v: [5, 10, 20][code[1]] } : { id: 'd', name: 'durchmars', v: [6, 12, 24][code[1]] });
    else {
      if (!b.h && !b.d) b.comps.push({ id: 'p', name: 'parti', v: m });
      if (b.h) b.comps.push({ id: 'h', name: b.h + '-100', v: (b.h === 40 ? 4 : 8) * m });
      if (b.u) b.comps.push({ id: 'u', name: 'ulti', v: 4 * m });
      if (b.a) b.comps.push({ id: 'a', name: 'négy ász', v: 4 * m });
      if (b.d) b.comps.push({ id: 'd', name: 'durchmars', v: (b.open ? 12 : 6) * m });
    }
    b.value = b.comps.reduce((s, c) => s + c.v, 0);
    let n;
    if (b.b) n = ['betli', 'rebetli', 'terített betli'][code[1]];
    else if (nt) n = ['színtelen durchmars', 'redurchmars', 'terített színtelen durchmars'][code[1]];
    else {
      const w = [];
      if (red) w.push('piros');
      if (code[0] === 'P') w.push('passz');
      if (b.h) w.push(b.h + '-100');
      if (b.u) w.push('ulti');
      if (b.a) w.push('négy ász');
      if (b.d) w.push(b.open ? 'terített durchmars' : 'durchmars');
      n = w.join(' ');
    }
    b.name = n[0].toUpperCase() + n.slice(1);
    return cache[code] = b;
  }

  /* ---------- Lapok ereje ---------- */
  const TPOW = [0, 1, 2, 6, 3, 4, 5, 7], TINV = [0, 1, 2, 4, 5, 6, 3, 7];
  const toP = (c, nt) => nt ? c : (c & 24) | TPOW[c & 7];
  const fromP = (p, nt) => nt ? p : (p & 24) | TINV[p & 7];
  const SM = [0xFF, 0xFF00, 0xFF0000, 0xFF000000 | 0];
  const ABOVE = [];
  for (let p = 0; p < 32; p++) { let x = 0; for (let q = p + 1; q < ((p >> 3) + 1) * 8; q++) x |= 1 << q; ABOVE.push(x); }
  const count = x => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24; };
  const low = x => 31 - Math.clz32(x & -x);
  const high = x => 31 - Math.clz32(x);
  const next = s => s === 2 ? 0 : s + 1;

  // Szabályos lapok maszkja: színre színt, felülütés, ha nincs szín, adu.
  function legalMask(H, led, best, trump, keep7) {
    let m;
    if (led < 0) m = H;
    else {
      const s = H & SM[led];
      if (s) { m = (best >> 3) === led ? (s & ABOVE[best]) || s : s; }
      else {
        const t = trump >= 0 ? H & SM[trump] : 0;
        m = t ? ((best >> 3) === trump ? (t & ABOVE[best]) || t : t) : H;
      }
    }
    return keep7 ? (m & ~(1 << (trump * 8))) || m : m;
  }
  const beats = (c, best, trump) => (c >> 3) === (best >> 3) ? c > best : (c >> 3) === trump;

  /* ---------- Elszámolás ---------- */
  // f: ptsS, ptsD, trS a felvevő ütései, n lejátszott ütések, ac[3] ászok, sev ki tette az utolsó ütésbe az adu hetest, sevWon, hOK
  function compOK(id, f) {
    switch (id) {
      case 'p': return f.ptsS > f.ptsD;
      case 'h': return f.hOK && f.ptsS >= 100;
      case 'u': return f.sev === f.solo && f.sevWon;
      case 'a': return f.ac[f.solo] === 4;
      case 'd': return f.trS === f.n;
      default: return f.trS === 0;
    }
  }
  // Egy védő fizetsége a felvevőnek. k: elem -> szorzó. Ha van out, tételesen is kiírja.
  function pay(b, f, k, out) {
    let sum = 0;
    const add = (name, v, mul) => { sum += v * mul; if (out) out.push({ name, v: v * mul, mul }); };
    let silentK = 1, dur = 0, side = 0;
    if (!b.nt && !b.d) {
      dur = f.trS === 10 ? 1 : f.trS === 0 && f.n === 10 ? -1 : 0;
      side = f.ptsS >= 100 ? 1 : f.ptsD >= 100 ? -1 : 0;
      silentK = k[b.h ? 'h' : 'p'];
    }
    for (const c of b.comps) {
      const ok = compOK(c.id, f), mul = k[c.id];
      if (c.id === 'p') {
        if (dur) add('csendes durchmars', dur * 3 * b.m, mul);
        else if (side) add('csendes száz', side * 2 * b.m, mul);
        else add('parti', (ok ? 1 : -1) * c.v, mul);
      } else {
        add(c.name, ok ? c.v : -c.v, mul);
        if (c.id === 'u' && !ok) add('bukott ulti büntetése', -4 * b.m, 1);
      }
    }
    if (!b.nt && !b.d) {
      if (b.h && dur) add('csendes durchmars', dur * 3 * b.m, silentK);
      if (!b.u && f.sev >= 0) {
        const s = f.sev === f.solo ? 1 : -1;
        if (f.sevWon) add('csendes ulti', s * 2 * b.m, silentK); else add('bukott csendes ulti', -s * 4 * b.m, silentK);
      }
      if (!b.a && !dur) {
        if (f.ac[f.solo] === 4) add('csendes négy ász', 2 * b.m, silentK);
        else if (f.ac[0] === 4 || f.ac[1] === 4 || f.ac[2] === 4) add('csendes négy ász', -2 * b.m, silentK);
      }
    }
    return sum;
  }

  /* ---------- Játékmenet ---------- */
  const marriagesOn = b => !b.nt && !b.h && !b.d;
  const pairs = (hand, trump) => { const r = { n20: 0, n40: 0 }; for (let s = 0; s < 4; s++) if (hand.includes(s * 8 + 5) && hand.includes(s * 8 + 6)) s === trump ? r.n40++ : r.n20++; return r; };

  function deal(prev, opt, rnd = Math.random) {
    const d = [...Array(32).keys()];
    for (let i = 31; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const first = prev ? next(prev.first) : Math.floor(rnd() * 3), hands = [[], [], []];
    for (let s = 0; s < 3; s++) hands[s] = d.splice(0, s === first ? 12 : 10);
    return { v: 1, plain: !!(opt && opt.plain), first, hands, talon: [], phase: 'bid', turn: first, bid: null, solo: -1, passes: 0,
      drops: [], log: [], trump: -1, trick: [], tricks: [], marr: [null, null, null], no: [0, 0, 0], k: null, scores: prev ? prev.scores.slice() : [0, 0, 0],
      round: prev ? prev.round + 1 : 1, result: null };
  }
  const curRank = S => S.bid ? bid(S.bid).rank : 0;
  const canBid = (S, code) => !!RANK[code] && RANK[code] > curRank(S) && (code !== 'P' || S.plain);

  function legal(S, seat) {
    const b = bid(S.bid), H = S.hands[seat].reduce((m, c) => m | 1 << toP(c, b.nt), 0);
    const [led, best] = trickInfo(S);
    const m = legalMask(H, led, best, S.trump, b.u && seat === S.solo);
    return S.hands[seat].filter(c => m & 1 << toP(c, b.nt));
  }
  function trickInfo(S) {
    const nt = bid(S.bid).nt; let led = -1, best = -1, who = -1;
    for (const { seat, card } of S.trick) { const p = toP(card, nt); if (led < 0) { led = p >> 3; best = p; who = seat; } else if (beats(p, best, S.trump)) { best = p; who = seat; } }
    return [led, best, who];
  }
  function startPlay(S) {
    S.phase = 'play'; S.turn = S.solo; const b = bid(S.bid);
    S.hTrue = b.h ? (b.h === 40 ? pairs(S.hands[S.solo], S.trump).n40 : pairs(S.hands[S.solo], S.trump).n20) > 0 : false;
    // Aduban a kontra közös, színtelenben védőnként külön él.
    S.k = b.nt ? [1, 2].map(i => ({ id: b.comps[0].id, def: (S.solo + i) % 3, lv: 0, done: false })) : b.comps.map(c => ({ id: c.id, def: -1, lv: 0, done: false }));
  }
  function afterAuction(S) {
    const b = bid(S.bid); S.solo = S.holder;
    if (b.nt) startPlay(S); else if (b.red) { S.trump = 0; startPlay(S); } else { S.phase = 'trump'; S.turn = S.solo; }
  }
  const kEligible = (S, seat) => S.k.map((x, i) => i).filter(i => { const x = S.k[i]; return !x.done && x.lv < 6 && (seat === S.solo ? x.lv % 2 === 1 : x.lv % 2 === 0 && (x.def < 0 || x.def === seat)); });

  function facts(S) {
    const b = bid(S.bid), f = { solo: S.solo, ptsS: 0, ptsD: 0, trS: 0, n: S.tricks.length, ac: [0, 0, 0], sev: -1, sevWon: false, hOK: S.hTrue };
    for (const t of S.tricks) {
      if (t.win === S.solo) f.trS++;
      for (const { card } of t.cards) { const r = card & 7; if (r === 7) f.ac[t.win]++; if (r === 3 || r === 7) t.win === S.solo ? f.ptsS += 10 : f.ptsD += 10; }
    }
    if (S.tricks.length === 10) {
      const t = S.tricks[9]; t.win === S.solo ? f.ptsS += 10 : f.ptsD += 10;
      const x = t.cards.find(c => c.card === S.trump * 8);
      if (x) { f.sev = x.seat; f.sevWon = t.win === x.seat; }
    }
    if (!b.nt) f.ptsD += 10 * S.talon.filter(c => (c & 7) === 3 || (c & 7) === 7).length;
    if (b.h && S.hTrue) f.ptsS += b.h;
    S.marr.forEach((m, s) => { if (m) { const p = m.n20 * 20 + m.n40 * 40; s === S.solo ? f.ptsS += p : f.ptsD += p; } });
    return f;
  }
  function kFor(S, def) { const k = {}; for (const x of S.k) if (x.def < 0 || x.def === def) k[x.id] = 2 ** x.lv; return k; }
  function finish(S) {
    const b = bid(S.bid), f = facts(S), defs = [1, 2].map(i => (S.solo + i) % 3), delta = [0, 0, 0], items = [];
    const rows = defs.map(d => { const out = [], v = pay(b, f, kFor(S, d), out); delta[S.solo] += v; delta[d] -= v; return out; });
    rows[0].forEach((r, i) => items.push({ name: r.name, per: [r.v, rows[1][i].v], mul: [r.mul, rows[1][i].mul] }));
    S.result = { items, defs, delta, ptsS: f.ptsS, ptsD: f.ptsD, solo: S.solo, bid: S.bid, trump: S.trump, won: delta[S.solo] > 0 };
    S.scores = S.scores.map((x, i) => x + delta[i]);
    S.phase = 'end'; S.turn = -1;
  }
  // Egy lépés végrehajtása; új állapotot ad vissza, szabálytalan lépésre hibát dob.
  function apply(S0, a) {
    const S = JSON.parse(JSON.stringify(S0)), p = S.turn, bad = m => { throw new Error(m + ' ' + JSON.stringify(a)); };
    if (S.phase === 'auction') {
      if (a.t === 'pass') {
        S.log.push({ seat: p, t: 'pass' }); S.passes++;
        if (S.passes === 3) afterAuction(S); else S.turn = next(p);
      } else if (a.t === 'take' && curRank(S) < TOP) {
        S.log.push({ seat: p, t: 'take' }); S.drops[S.drops.length - 1].to = p;
        S.picked = S.talon.slice(); S.hands[p].push(...S.talon); S.talon = []; S.phase = 'bid';
      } else bad('auction');
    } else if (S.phase === 'bid') {
      if (a.t !== 'bid' || !canBid(S, a.code) || new Set(a.drop).size !== 2 || !a.drop.every(c => S.hands[p].includes(c))) bad('bid');
      S.hands[p] = S.hands[p].filter(c => !a.drop.includes(c)); S.talon = a.drop.slice(); S.drops.push({ by: p, cards: a.drop.slice(), to: -1 });
      S.bid = a.code; S.holder = p; S.passes = 0; S.picked = null; S.log.push({ seat: p, t: 'bid', code: a.code });
      S.phase = 'auction'; S.turn = next(p);
      if (curRank(S) === TOP) afterAuction(S);
    } else if (S.phase === 'trump') {
      if (a.t !== 'trump' || !(a.suit >= 1 && a.suit <= 3)) bad('trump');
      S.trump = a.suit; startPlay(S);
    } else if (S.phase === 'play') {
      if (a.t !== 'play' || !legal(S, p).includes(a.card)) bad('play');
      const b = bid(S.bid), c = toP(a.card, b.nt), [led, best] = trickInfo(S);
      if (S.hands[p].length === 10 && marriagesOn(b)) S.marr[p] = pairs(S.hands[p], S.trump);
      if (led >= 0) { // nyilvános következtetés: mi nem lehet nála
        if ((c >> 3) !== led) { S.no[p] |= SM[led]; if (S.trump >= 0 && (c >> 3) !== S.trump) S.no[p] |= SM[S.trump]; }
        if ((c >> 3) === (best >> 3) && c < best) S.no[p] |= ABOVE[best];
      }
      S.hands[p] = S.hands[p].filter(x => x !== a.card); S.trick.push({ seat: p, card: a.card });
      if (S.trick.length < 3) S.turn = next(p);
      else {
        const win = trickInfo(S)[2]; S.tricks.push({ cards: S.trick, win }); S.trick = []; S.turn = win;
        const dead = b.b ? win === S.solo : b.d && b.comps.length === 1 && win !== S.solo;
        if (dead || S.tricks.length === 10) finish(S);
        else if (S.tricks.length === 1) { S.phase = 'kontra'; S.lead = win; S.kq = [next(S.solo), next(next(S.solo))]; S.turn = S.kq[0]; S.kr = []; }
      }
    } else if (S.phase === 'kontra') {
      const el = kEligible(S, p); if (a.t !== 'kontra' || !a.items.every(i => el.includes(i))) bad('kontra');
      if (p === S.solo) el.forEach(i => { if (a.items.includes(i)) S.k[i].lv++; else S.k[i].done = true; });
      else a.items.forEach(i => { S.k[i].lv++; });
      if (a.items.length) S.log.push({ seat: p, t: 'kontra', items: a.items.map(i => [S.k[i].id, S.k[i].lv]) });
      S.kq.shift();
      // Ha egy oldal végzett, a másik felel; addig tart, amíg van mire.
      for (let side = p === S.solo ? 1 : 0; ;) {
        while (S.kq.length && !kEligible(S, S.kq[0]).length) S.kq.shift();
        if (S.kq.length) { S.turn = S.kq[0]; break; }
        if (!side) S.k.forEach(x => { if (x.lv % 2 === 0) x.done = true; });
        if (S.k.every(x => x.done || x.lv >= 6)) { S.phase = 'play'; S.turn = S.lead; break; }
        S.kq = side ? [next(S.solo), next(next(S.solo))] : [S.solo]; side = 1 - side;
      }
    } else bad('phase');
    return S;
  }
  const exposed = S => S.bid && bid(S.bid).open && S.solo >= 0 && S.tricks.length > 0;
  // Csak az, amit az adott játékos tudhat.
  function view(S, seat) {
    const V = JSON.parse(JSON.stringify(S)); V.me = seat; V.sizes = S.hands.map(h => h.length);
    if (!exposed(S)) V.hands = S.hands.map((h, i) => i === seat ? h.slice() : null);
    V.drops = S.drops.map(d => d.by === seat ? d : { by: d.by, to: d.to, cards: null });
    const last = S.drops[S.drops.length - 1];
    if (!(last && last.by === seat && S.talon.length)) V.talon = null;
    if (S.turn !== seat) V.picked = null;
    delete V.hTrue; if (seat === S.solo) V.hTrue = S.hTrue;
    return V;
  }

  /* ---------- Szimuláció ---------- */
  const h = new Int32Array(3), ac = new Int32Array(3);
  let B, T, solo, K, base, pol, nodes, limit;   // az aktuális leosztás állandói
  const F = { solo: 0, ptsS: 0, ptsD: 0, trS: 0, n: 0, ac, sev: -1, sevWon: false, hOK: true };
  const isPt = c => (c & 7) >= 6;
  function value(pS, pD, trS, n, sev, win) {
    F.solo = solo; F.ptsS = pS + base.S; F.ptsD = pD + base.D; F.trS = trS; F.n = n; F.sev = sev; F.sevWon = sev >= 0 && win === sev; F.hOK = base.hOK;
    return pay(B, F, K, null);
  }
  const hopeless = win => B.b ? win === solo : B.d && B.comps.length === 1 && win !== solo;

  // Teljes mélységű keresés nyílt lapokkal: a felvevő maximalizál, a védők minimalizálnak.
  function search(alpha, beta, seat, n, led, best, who, pts, aces, pS, pD, trS, done, sev) {
    if (++nodes > limit) return 0;
    const max = seat === solo, H = h[seat];
    let m = legalMask(H, led, best, T, B.u && max), v = max ? -1e9 : 1e9;
    const all = h[0] | h[1] | h[2];
    let prev = -1;
    while (m) {
      const c = max || n === 0 ? high(m) : low(m); m &= ~(1 << c);
      // Szomszédos, egyforma értékű lapok közül elég egyet nézni.
      if (prev >= 0 && (prev >> 3) === (c >> 3) && (B.nt || (isPt(prev) === isPt(c) && (c & 7) !== 0 && (prev & 7) !== 0 && (!B.a || ((c & 7) !== 7 && (prev & 7) !== 7))))) {
        const lo = Math.min(prev, c), hi = Math.max(prev, c), between = ABOVE[lo] & ~ABOVE[hi] & ~(1 << hi);
        if (!(between & all & ~H) && !(best >= 0 && best > lo && best < hi)) { prev = c; continue; }
      }
      prev = c;
      h[seat] = H & ~(1 << c);
      let nl = led, nb = best, nw = who;
      if (n === 0) { nl = c >> 3; nb = c; nw = seat; } else if (beats(c, best, T)) { nb = c; nw = seat; }
      const np = pts + (!B.nt && isPt(c) ? 10 : 0), na = aces + ((c & 7) === 7 ? 1 : 0), ns = done === 9 && c === T * 8 ? seat : sev;
      let r;
      if (n < 2) r = search(alpha, beta, next(seat), n + 1, nl, nb, nw, np, na, pS, pD, trS, done, ns);
      else {
        const s = nw === solo, p = np + (done === 9 ? 10 : 0), a = s ? pS + p : pS, d = s ? pD : pD + p, t = trS + (s ? 1 : 0);
        ac[nw] += na;
        r = done === 9 || hopeless(nw) ? value(a, d, t, done + 1, ns, nw) : search(alpha, beta, nw, 0, -1, -1, -1, 0, 0, a, d, t, done + 1, -1);
        ac[nw] -= na;
      }
      h[seat] = H;
      if (nodes > limit) return 0;
      if (max) { if (r > v) v = r; if (v > alpha) alpha = v; } else { if (r < v) v = r; if (v < beta) beta = v; }
      if (alpha >= beta) break;
    }
    return v;
  }

  // Gyors, szabályokon alapuló lépésválasztás a próbajátszmákhoz.
  function pick(seat, m, n, led, best, who, pts) {
    if (!(m & (m - 1))) return low(m);
    const me = seat === solo, H = h[seat], others = (h[0] | h[1] | h[2]) & ~H;
    let bs = -1e9, bc = -1;
    const oT = T >= 0 ? count(others & SM[T]) : 0, mT = T >= 0 ? count(H & SM[T]) : 0;
    const soloDone = n > 0 && (n === 2 || (seat !== next(solo) && !me));
    for (let x = m; x; x &= x - 1) {
      const c = low(x), s = c >> 3, r = c & 7, len = count(H & SM[s]);
      let v = Math.random() * 1.5;
      if (B.b) {
        if (n === 0) v += me ? -3 * count(others & SM[s] & ~ABOVE[c]) + (others & SM[s] & ABOVE[c] ? 0 : -20)
          : -3 * r + ((h[solo] & SM[s]) ? 6 : -12) + (8 - len) * .5;
        else if (me) v += beats(c, best, T) ? (n === 1 ? -20 - r : -20) : 2 * r + (s !== led ? 3 : 0) + (s !== led && !(H & SM[s] & ~(1 << c)) ? 3 : 0);
        else v += s === led ? (soloDone ? r : -r) : r + (8 - len);
      } else if (B.d) {
        const master = !(others & SM[s] & ABOVE[c]);
        if (me) v += n === 0 ? (master ? 20 : 0) + (s === T ? 8 : 0) + r + len : beats(c, best, T) ? 10 - r * .2 : -r;
        else v += n === 0 ? r : s === led ? -r : -2 * r + (len > 2 ? 2 : 0);
      } else {
        const pt = isPt(c) ? 10 : 0, tr = s === T, master = !(others & SM[s] & ABOVE[c]), seven = tr && r === 0;
        if (seven) v -= 14;
        if (n === 0) {
          if (me) {
            if (tr) v += mT - (B.u ? 1 : 0) > oT && oT ? 13 + (master ? 5 : 0) - (master ? 0 : pt) : B.u ? -8 : -1 - pt * .5;
            else if (master) v += 12 + pt * .3 - (h[next(seat)] & SM[s] && h[next(next(seat))] & SM[s] ? 0 : oT ? 7 : 0);
            else v += 6 - pt - r * .4 + (len === 1 ? 2 : 0);
          } else {
            const sv = !(h[solo] & SM[s]);
            if (tr) v += -4 - pt; else if (sv && h[solo] & SM[T]) v += (B.u ? 9 : 5) - pt; else if (master) v += 9; else v += 4 - pt - r * .3;
          }
        } else {
          const wins = beats(c, best, T), partner = !me && who !== solo;
          if (me) v += wins ? (n === 2 ? pt * .5 : -r * .2 + (master ? 3 : 0)) + (tr ? -r * .3 : 0) : -pt * 1.2 - r * .3;
          else if (soloDone && (partner || wins)) v += pt - (tr ? 2 : 0);
          else if (partner && !wins) v += !(h[solo] & SM[led] & ABOVE[best]) && (h[solo] & SM[led]) ? pt : -pt * .4 - r * .2;
          else v += wins ? (master ? 4 : -pt * .7) - r * .2 : -pt * 1.2 - r * .3;
          if (B.a && !me && r === 7 && !wins) v -= 15;
        }
      }
      if (v > bs) { bs = v; bc = c; }
    }
    return bc;
  }
  const st = { seat: 0, n: 0, led: -1, best: -1, who: -1, pts: 0, aces: 0, pS: 0, pD: 0, trS: 0, done: 0, sev: -1 };
  const ok = {}; // az utolsó próbajátszma teljesült elemei
  function rollout(first) {
    let { seat, n, led, best, who, pts, aces, pS, pD, trS, done, sev } = st, win = -1;
    const a0 = ac[0], a1 = ac[1], a2 = ac[2], h0 = h[0], h1 = h[1], h2 = h[2];
    while (done < 10) {
      const c = first >= 0 ? first : pick(seat, legalMask(h[seat], led, best, T, B.u && seat === solo), n, led, best, who, pts); first = -1;
      h[seat] &= ~(1 << c);
      if (n === 0) { led = c >> 3; best = c; who = seat; } else if (beats(c, best, T)) { best = c; who = seat; }
      if (!B.nt && isPt(c)) pts += 10; if ((c & 7) === 7) aces++;
      if (done === 9 && c === T * 8) sev = seat;
      if (n < 2) { n++; seat = next(seat); continue; }
      win = who; ac[win] += aces; if (done === 9) pts += 10;
      if (win === solo) { pS += pts; trS++; } else pD += pts;
      done++; seat = win; n = 0; led = best = who = -1; pts = aces = 0;
      if (hopeless(win)) break;
    }
    const v = value(pS, pD, trS, done, sev, win);
    for (const c of B.comps) ok[c.id] = compOK(c.id, F);
    ac[0] = a0; ac[1] = a1; ac[2] = a2; h[0] = h0; h[1] = h1; h[2] = h2;
    return v;
  }
  // Aki bemondta, annak jobb a keze egy véletlen kéznél: ennyivel emeli a védő a becslését.
  const PRIOR = { p: .15, h: .4, u: .55, a: .55, d: .4, b: .15 };
  const ONES = { p: 1, h: 1, u: 1, a: 1, d: 1, b: 1 };

  /* ---------- Licitálás ---------- */
  // Mennyire jó egy 10 lapos kéz az adott bemondáshoz (a talonba tett két lappal).
  function shape(mask, drop, b, t) {
    let v = 0;
    for (let s = 0; s < 4; s++) {
      const H = mask & SM[s], n = count(H); let i = 0;
      if (b.b) for (let x = H; x; x &= x - 1) { const r = low(x) & 7; v -= Math.max(0, r - 2 * i) ** 1.4 * (n === 1 ? .7 : 1); i++; }
      else if (b.nt || b.d) {
        let gap = 0; for (let r = 7; r >= 0; r--) if (H >> (s * 8 + r) & 1) v += s === t ? 4 - gap : gap ? -2 * gap : 4; else if (r > 7 - 3) gap++;
      } else if (s === t) { v += n * 3; if (H >> (s * 8 + 7) & 1) v += 3; if (H >> (s * 8 + 6) & 1) v += 2; if (H >> (s * 8) & 1) v += 3; }
      else {
        const A = H >> (s * 8 + 7) & 1, X = H >> (s * 8 + 6) & 1;
        if (A) v += b.a ? 8 : 4; if (X) v += A ? 3 : n > 1 ? 1 : -1; v -= n - A - X; if (!n) v += 2;
        if (!b.h && (H >> (s * 8 + 4) & 3) === 3) v += 3;
      }
    }
    if (!b.nt && !b.d) for (const c of drop) if (isPt(c)) v -= b.h ? 6 : 4;
    return v;
  }
  function bestDrops(cards, b, t, k) {
    const P = cards.map(c => toP(c, b.nt)); let all = 0; for (const p of P) all |= 1 << p;
    const need = b.h === 40 ? 3 << (t * 8 + 4) : 0, res = [];
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const d = 1 << P[i] | 1 << P[j], m = all & ~d;
      if (d & need || (b.u && d >> (t * 8) & 1) || (b.a && ((P[i] & 7) === 7 || (P[j] & 7) === 7))) continue;
      if (b.h === 20) { let g = 0; for (let s = 0; s < 4; s++) if (s !== t && (m >> (s * 8 + 4) & 3) === 3) g = 1; if (!g) continue; }
      res.push([shape(m, [P[i], P[j]], b, t), m, [cards[i], cards[j]]]);
    }
    res.sort((x, y) => y[0] - x[0]);
    return res.slice(0, k);
  }
  function candidates(cards, minRank, plain) {
    const out = [], n = [0, 0, 0, 0]; let aces = 0, tops = 0; const has = c => cards.includes(c);
    for (const c of cards) { n[c >> 3]++; if ((c & 7) === 7) aces++; if ((c & 7) >= 6) tops++; }
    const put = (code, t) => { if (RANK[code] > minRank) out.push([code, t]); };
    const pair = s => has(s * 8 + 5) && has(s * 8 + 6);
    for (let t = 0; t < 4; t++) {
      const R = t ? '' : 'R', u = has(t * 8) && n[t] >= 4, h4 = pair(t), h2 = [0, 1, 2, 3].some(s => s !== t && pair(s)) && n[t] >= 4, a = aces >= 3;
      if (!t || (plain && n[t] >= 4)) put('P' + R, t);
      if (u) put('U' + R, t);
      if (a && n[t] >= 3) { put('A' + R, t); if (u) put('UA' + R, t); }
      for (const [q, x] of [[h4 && n[t] >= 3, '4'], [h2, '2']]) if (q) { put(x + R, t); if (u) put(x + 'U' + R, t); if (a) put(x + 'A' + R, t); if (a && u) put(x + 'UA' + R, t); }
      if (n[t] >= 5 && has(t * 8 + 7) && (tops >= 4 || n[t] >= 7)) { put('D' + R, t); put('O' + R, t); if (h4) put('4D' + R, t); if (h2) put('2D' + R, t); if (u) put('UD' + R, t); }
    }
    for (const x of ['B0', 'B1', 'B2']) put(x, -1);
    if (tops >= 5) for (const x of ['N0', 'N1', 'N2']) put(x, -1);
    return out;
  }
  function setBid(b, t, s, k) { B = b; T = t; solo = s; K = k || ONES; }
  function bidEV(cards, m, drop, b, t, seat, worlds) {
    setBid(b, t, seat);
    const rest = []; for (let c = 0; c < 32; c++) if (!cards.includes(c)) rest.push(toP(c, b.nt));
    const o1 = next(seat), o2 = next(o1); let sum = 0;
    st.seat = seat; st.n = 0; st.led = st.best = st.who = st.sev = -1; st.pts = st.aces = st.pS = st.pD = st.trS = st.done = 0; ac.fill(0);
    let tp = 0; if (!b.nt) for (const c of drop) if (isPt(toP(c, false))) tp += 10;
    for (let w = 0; w < worlds; w++) {
      for (let i = 19; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), x = rest[i]; rest[i] = rest[j]; rest[j] = x; }
      let a = 0, c = 0; for (let i = 0; i < 10; i++) { a |= 1 << rest[i]; c |= 1 << rest[i + 10]; }
      h[seat] = m; h[o1] = a; h[o2] = c;
      base = { S: b.h, D: tp, hOK: true };
      if (marriagesOn(b)) for (let s = 0; s < 4; s++) { const q = s === t ? 40 : 20; for (let i = 0; i < 3; i++) if ((h[i] >> (s * 8 + 4) & 3) === 3) i === seat ? base.S += q : base.D += q; }
      sum += rollout(-1);
    }
    return sum / worlds;
  }
  // Levonás a próbajátszma derűlátása és a kontra kockázata miatt.
  const RISK = { b: [.4, .4, .8], d: .4, u: .35, h: .45, a: .4, p: .8 };
  function risk(b) { let r = 0; for (const c of b.comps) r += c.v * (c.id === 'b' ? RISK.b[b.code[1]] : c.id === 'd' && b.open ? .5 : RISK[c.id]); return r; }
  function bestBid(cards, minRank, seat, plain, worlds) {
    let best = null; const seen = {};
    const list = candidates(cards, minRank, plain);
    if (!list.length) { // muszáj valamit mondani
      for (const code of Object.keys(RANK).sort((x, y) => RANK[x] - RANK[y])) if (RANK[code] > minRank && (code !== 'P' || plain)) { const b = bid(code); list.push([code, b.nt ? -1 : b.red ? 0 : 1]); if (list.length > 5) break; }
    }
    for (const [code, t] of list) {
      const b = bid(code);
      let ds = bestDrops(cards, b, t, 2); if (!ds.length) ds = [[0, cards.slice(2).reduce((m, c) => m | 1 << toP(c, b.nt), 0), cards.slice(0, 2)]];
      for (const [, m, drop] of ds) {
        const key = b.nt ? code[0] + drop : '';
        const raw = key && seen[key] !== undefined ? seen[key] * b.value : bidEV(cards, m, drop, b, t, seat, worlds);
        if (key) seen[key] = raw / b.value;
        const ev = raw - risk(b);
        if (!best || ev > best.ev) best = { ev, raw, code, t, drop };
      }
    }
    return best;
  }

  /* ---------- Rejtett lapok kiosztása ---------- */
  function sampler(V) {
    const b = bid(V.bid), nt = b.nt, me = V.me, S = V.solo, P = c => toP(c, nt), played = [0, 0, 0]; let seen = 0;
    for (const x of [...V.tricks.flatMap(t => t.cards), ...V.trick]) { played[x.seat] |= 1 << P(x.card); seen |= 1 << P(x.card); }
    let mine = 0; for (const c of V.hands[me]) mine |= 1 << P(c); seen |= mine;
    const tal = V.talon ? V.talon.map(P) : null; if (tal) for (const c of tal) seen |= 1 << c;
    if (V.hands.every(Boolean)) { // terített
      const H = V.hands.map(x => x.reduce((m, c) => m | 1 << P(c), 0)); let all = seen | H[0] | H[1] | H[2];
      return () => ({ H, tal: ~all });
    }
    const slots = []; for (let i = 0; i < 3; i++) if (i !== me) slots.push({ id: i, n: V.sizes[i], no: V.no[i] });
    if (!tal) slots.push({ id: 3, n: 2, no: 0 });
    // Amit én tettem le és a felvevő vett fel, az nem lehet a társamnál.
    let notPartner = 0;
    for (let i = V.drops.length - 1; i >= 0; i--) { const d = V.drops[i]; if (d.by === me && d.cards) { if (V.drops.slice(i).every(x => x.to === S || x.to === -1) && me !== S) for (const c of d.cards) notPartner |= 1 << P(c); break; } }
    const cards = []; for (let c = 0; c < 32; c++) if (!(seen >>> c & 1)) cards.push(c);
    const pairSuit = (seat, s) => { const q = 3 << (s * 8 + 4), left = q & ~played[seat]; return left & seen || left & V.no[seat] ? -1 : left; };
    const one = () => {
      const own = [0, 0, 0, 0], cap = [0, 0, 0, 0]; for (const s of slots) cap[s.id] = s.n;
      let fixed = 0; const force = (seat, m) => { m &= ~fixed; const k = count(m); if (k > cap[seat]) return; own[seat] |= m; cap[seat] -= k; fixed |= m; };
      const forcePairs = (seat, n) => { const o = [0, 1, 2, 3].filter(s => s !== V.trump).sort(() => Math.random() - .5); for (const s of o) { if (!n) break; const q = pairSuit(seat, s); if (q !== -1 && !(q & fixed)) { force(seat, q); n--; } } };
      if (me !== S && !nt) {
        if (b.h === 40) { const q = pairSuit(S, V.trump); if (q !== -1) force(S, q); }
        if (b.u && !(seen >>> (V.trump * 8) & 1)) force(S, 1 << (V.trump * 8));
        if (b.h === 20) forcePairs(S, 1);
      }
      for (let i = 0; i < 3; i++) if (i !== me && V.marr[i]) { if (V.marr[i].n40) { const q = pairSuit(i, V.trump); if (q !== -1) force(i, q); } forcePairs(i, V.marr[i].n20); }
      const list = [];
      for (const c of cards) if (!(fixed >>> c & 1)) {
        const w = slots.filter(s => !(s.no >>> c & 1) && !(s.id < 3 && s.id !== S && notPartner >>> c & 1)); list.push([c, w, w.length + Math.random()]);
      }
      list.sort((x, y) => x[2] - y[2]); let bad = 0;
      for (const [c, w] of list) {
        let tot = 0; for (const s of w) tot += cap[s.id] * (s.id === 3 && isPt(c) ? .3 : 1);
        let id = -1;
        if (tot > 0) { let r = Math.random() * tot; for (const s of w) { const q = cap[s.id] * (s.id === 3 && isPt(c) ? .3 : 1); if (q > 0) id = s.id; r -= q; if (r < 0 && q > 0) break; } }
        else { bad++; for (const s of slots) if (cap[s.id] > 0) id = s.id; }
        own[id] |= 1 << c; cap[id]--;
      }
      for (let i = 0; i < 3; i++) if (i !== me && V.marr[i]) for (let s = 0; s < 4; s++) { // be nem mondott pár
        const q = 3 << (s * 8 + 4), full = own[i] | played[i];
        if ((full & q) === q && !(s === V.trump ? V.marr[i].n40 : V.marr[i].n20)) bad += .5;
      }
      return { own, bad };
    };
    return () => {
      let best = null, bs = -1e9;
      const tries = me === S ? 2 : V.tricks.length < 2 ? 12 : 5;
      for (let i = 0; i < tries || (best.bad >= 1 && i < 20); i++) {
        const w = one(), v = -100 * w.bad + (me === S ? 0 : shape(w.own[S] | played[S], [], b, V.trump));
        if (v > bs) { bs = v; best = w; }
      }
      const H = best.own.slice(0, 3); H[me] = mine;
      return { H, tal: tal ? tal.reduce((m, c) => m | 1 << c, 0) : best.own[3] };
    };
  }
  function setup(V) { // a szimuláció állapota a látott játszmából
    const b = bid(V.bid), k = {};
    for (const x of V.k) k[x.id] = Math.max(k[x.id] || 1, 2 ** x.lv);
    setBid(b, V.trump, V.solo, k); ac.fill(0);
    st.pS = st.pD = st.trS = st.pts = st.aces = 0; st.sev = -1; st.done = V.tricks.length;
    for (const t of V.tricks) { let p = 0; for (const { card } of t.cards) { const r = card & 7; if (r === 7) ac[t.win]++; if (!b.nt && (r === 3 || r === 7)) p += 10; } if (t.win === solo) { st.pS += p; st.trS++; } else st.pD += p; }
    const [led, best, who] = trickInfo(V); st.led = led; st.best = best; st.who = who; st.n = V.trick.length; st.seat = V.phase === 'kontra' ? V.lead : V.turn;
    for (const { card, seat } of V.trick) { const r = card & 7; if (r === 7) st.aces++; if (!b.nt && (r === 3 || r === 7)) st.pts += 10; if (st.done === 9 && card === T * 8) st.sev = seat; }
    let mS = 0, mD = 0; V.marr.forEach((m, s) => { if (m) { const p = m.n20 * 20 + m.n40 * 40; s === solo ? mS += p : mD += p; } });
    const hOK = !b.h || V.me !== solo || V.hTrue;
    return w => { h[0] = w.H[0]; h[1] = w.H[1]; h[2] = w.H[2]; let d = 0; if (!b.nt) for (let s = 0; s < 4; s++) d += 10 * count(w.tal & 0xC0 << (s * 8)); base = { S: mS + (hOK ? b.h : 0), D: mD + d, hOK }; };
  }
  const solve = first => { // első lap rögzítve
    const { seat, n, led, best, who, pts, aces, pS, pD, trS, done, sev } = st, H = h[seat], c = first;
    h[seat] = H & ~(1 << c);
    let nl = led, nb = best, nw = who, r; if (n === 0) { nl = c >> 3; nb = c; nw = seat; } else if (beats(c, best, T)) { nb = c; nw = seat; }
    const np = pts + (!B.nt && isPt(c) ? 10 : 0), na = aces + ((c & 7) === 7 ? 1 : 0), ns = done === 9 && c === T * 8 ? seat : sev;
    if (n < 2) r = search(-1e9, 1e9, next(seat), n + 1, nl, nb, nw, np, na, pS, pD, trS, done, ns);
    else {
      const s = nw === solo, p = np + (done === 9 ? 10 : 0), a = s ? pS + p : pS, d = s ? pD : pD + p, t = trS + (s ? 1 : 0); ac[nw] += na;
      r = done === 9 || hopeless(nw) ? value(a, d, t, done + 1, ns, nw) : search(-1e9, 1e9, nw, 0, -1, -1, -1, 0, 0, a, d, t, done + 1, -1); ac[nw] -= na;
    }
    h[seat] = H; return r;
  };

  /* ---------- Döntés ---------- */
  function decide(V, ms = 350) {
    const me = V.me, now = () => Date.now(), t0 = now();
    if (V.phase === 'bid') { const x = bestBid(V.hands[me], curRank(V), me, V.plain, 250); return { t: 'bid', code: x.code, drop: x.drop, raw: x.raw }; }
    if (V.phase === 'auction') {
      const cur = curRank(V); if (cur >= TOP) return { t: 'pass' };
      const mine = V.holder === me, b = bid(V.bid), hand = V.hands[me], own = V.talon || (mine ? V.drops[V.drops.length - 1].cards : null);
      let stay;
      if (mine) { const x = bestSame(hand, own, b, me); stay = x - risk(b); } else stay = -.12 * b.value;
      const rest = []; for (let c = 0; c < 32; c++) if (!hand.includes(c)) rest.push(c);
      let sum = 0, n = 0; const max = own ? 1 : 24;
      while (n < max && (n < 4 || now() - t0 < ms * 2)) {
        let two = own;
        if (!two) { two = []; while (two.length < 2) { const c = rest[Math.floor(Math.random() * rest.length)], r = c & 7; if (!two.includes(c) && (r !== 7 && r !== 3 || Math.random() < .35)) two.push(c); } }
        sum += bestBid([...hand, ...two], cur, me, V.plain, own ? 200 : 40).ev; n++;
      }
      const ev = sum / n;
      return { t: ev > stay + (mine ? .8 : 1.3) ? 'take' : 'pass' };
    }
    if (V.phase === 'trump') {
      const b = bid(V.bid), all = [...V.hands[me], ...V.talon]; let bs = -1e9, s = 1;
      const m = V.hands[me].reduce((x, c) => x | 1 << toP(c, false), 0);
      for (let t = 1; t < 4; t++) {
        const p = pairs(V.hands[me], t); let v = bidEV(all, m, V.talon, b, t, me, 80);
        if (b.h === 40 && !p.n40 || b.h === 20 && !p.n20) v -= 100;
        if (v > bs) { bs = v; s = t; }
      }
      return { t: 'trump', suit: s };
    }
    if (V.phase === 'kontra') {
      const el = kEligible(V, me), draw = sampler(V), load = setup(V), c = {}; let n = 0;
      while (n < 150 && (n < 30 || now() - t0 < ms)) { load(draw()); rollout(-1); n++; for (const x of B.comps) if (ok[x.id]) c[x.id] = (c[x.id] || 0) + 1; }
      return { t: 'kontra', items: el.filter(i => { const x = V.k[i], q = (c[x.id] || 0) / n, p = me === V.solo ? q - (x.id === 'b' ? .06 : 0) : q + (1 - q) * PRIOR[x.id] * (x.lv ? .5 : 1); return me === V.solo ? p > [0, .86, 0, .97, 0, .995][x.lv] : p < [.42, 0, .12, 0, .03][x.lv]; }), p: el.map(i => [V.k[i].id, (c[V.k[i].id] || 0) / n]) };
    }
    const cards = legal(V, me); if (cards.length === 1) return { t: 'play', card: cards[0] };
    const draw = sampler(V), load = setup(V), nt = B.nt, ps = cards.map(c => toP(c, nt)), sum = ps.map(() => 0), left = 10 - V.tricks.length, sign = me === solo ? 1 : -1;
    const open = V.hands.every(Boolean); let exact = left <= (B.b || B.d ? 8 : 6), n = 0;
    while (n < (open && exact ? 1 : 400) && (n < 3 || now() - t0 < ms)) {
      load(draw()); const v = [];
      if (exact) { limit = open ? 4e6 : 250000; nodes = 0; for (const p of ps) { v.push(solve(p)); if (nodes > limit) break; } if (nodes > limit) { v.length = 0; if (open || left > 5) exact = false; } }
      if (!v.length) for (const p of ps) v.push((rollout(p) + rollout(p)) / 2);
      v.forEach((x, i) => { sum[i] += x; }); n++;
    }
    // Egyenlőségnél az olcsóbb lap menjen.
    let bi = 0, bs = -1e9; ps.forEach((p, i) => { const s = sign * sum[i] / n - (p & 7) * .004 - (T >= 0 && p >> 3 === T ? .02 : 0); if (s > bs) { bs = s; bi = i; } });
    return { t: 'play', card: cards[bi] };
  }
  function bestSame(hand, own, b, me) {
    const m = hand.reduce((x, c) => x | 1 << toP(c, b.nt), 0), all = [...hand, ...own]; let r = -1e9;
    for (const t of b.nt ? [-1] : b.red ? [0] : [1, 2, 3]) {
      if (b.h) { const p = pairs(hand, t); if (b.h === 40 ? !p.n40 : !p.n20) continue; }
      r = Math.max(r, bidEV(all, m, own, b, t, me, 60));
    }
    return r === -1e9 ? -b.value : r;
  }
  return { SUITS, RANKS, LADDER, RANK, TOP, bid, deal, apply, view, decide, legal, canBid, curRank, kEligible, exposed, pairs, pay, facts, toP, fromP, marriagesOn };
})();
if (typeof module !== 'undefined') module.exports = Ulti;
