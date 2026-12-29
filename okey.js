const Okey = /* @__PURE__ */ (() => {
  const kind = (i) => (i / 26 | 0) * 13 + (i % 26 >> 1), col = (k) => k / 13 | 0, num = (k) => k % 13 + 1;
  const okeyOf = (ind) => {
    const k = kind(ind);
    return col(k) * 13 + num(k) % 13;
  };
  const isJ = (i, ok) => i < 104 && kind(i) === ok, real = (i, ok) => i >= 104 ? ok : kind(i);
  const split = (h, ok) => {
    const c = new Array(52).fill(0);
    let J = 0;
    for (const i of h) isJ(i, ok) ? J++ : c[real(i, ok)]++;
    return [c, J];
  };
  function melds(c, J, k) {
    const out = [], C = col(k), n = num(k), go = (need, i, js, acc) => {
      if (i === need.length) {
        out.push(acc);
        return;
      }
      const q = need[i];
      if (q === k) {
        go(need, i + 1, js, [...acc, q]);
        return;
      }
      if (c[q] - acc.filter((x) => x === q).length > 0) go(need, i + 1, js, [...acc, q]);
      if (js > 0) go(need, i + 1, js - 1, [...acc, -1]);
    };
    for (const v of n === 1 ? [1, 14] : [n]) for (let L = 3; L <= 5; L++) for (let s = Math.max(1, v - L + 1); s <= v && s + L - 1 <= 14; s++) go(Array.from({ length: L }, (_, i) => C * 13 + (s + i - 1) % 13), 0, J, []);
    const o = [0, 1, 2, 3].filter((x) => x !== C).map((x) => x * 13 + n - 1);
    for (const S of [[0, 1], [0, 2], [1, 2], [0, 1, 2]]) go([k, ...S.map((i) => o[i])], 0, J, []);
    return out;
  }
  const use = (c, m, f) => m.forEach((k) => {
    if (k >= 0) c[k] += f;
  });
  function best(h, ok, full) {
    const [c, J0] = split(h, ok), memo = /* @__PURE__ */ new Map();
    let steps = 0;
    const rec = (J) => {
      const k = c.findIndex((x) => x > 0);
      if (k < 0) return { n: 0, g: [], J };
      const key = c.join("") + J;
      if (memo.has(key)) return memo.get(key);
      if (++steps > (full ? 6e4 : 9e3)) return { n: 0, g: [], J };
      let b = null;
      for (const m of melds(c, J, k)) {
        use(c, m, -1);
        const r = rec(J - m.filter((x) => x < 0).length);
        use(c, m, 1);
        const n = r.n + m.length;
        if (!b || n > b.n || n === b.n && r.J > b.J) b = { n, g: [m, ...r.g], J: r.J };
        if (b.n === h.length) break;
      }
      if (!full) {
        c[k]--;
        const r = rec(J);
        c[k]++;
        if (!b || r.n > b.n || r.n === b.n && r.J > b.J) b = r;
      }
      b = b || { n: -99, g: [], J };
      memo.set(key, b);
      return b;
    };
    return rec(J0);
  }
  const pairs = (h, ok) => {
    const [c, J] = split(h, ok);
    let j = J;
    const g = [];
    c.forEach((n, k) => {
      if (n > 1) g.push([k, k]);
      if (n % 2) {
        j--;
        g.push([k, -1]);
      }
    });
    return { ok: j >= 0 && j % 2 === 0, g, odd: J - j };
  };
  function wins(h, ok) {
    if (h.length !== 14) return null;
    const p = pairs(h, ok);
    if (p.ok) return { g: p.g.length < 7 ? [...p.g, [-1, -1]] : p.g, two: true };
    const b = best(h, ok, true);
    return b.n === 14 ? { g: b.g, two: false } : null;
  }
  function ids(h, ok, groups) {
    const left = h.slice();
    return { g: groups.map((m) => m.map((k) => {
      const i = left.findIndex((t) => k < 0 ? isJ(t, ok) : !isJ(t, ok) && real(t, ok) === k);
      return i < 0 ? null : left.splice(i, 1)[0];
    }).filter((x) => x !== null)), left };
  }
  const value = (h, ok) => {
    const b = best(h, ok), r = ids(h, ok, b.g).left.filter((i) => !isJ(i, ok)).map((i) => real(i, ok));
    let p = 0;
    r.forEach((a, i) => r.forEach((q, j) => {
      if (j > i) {
        if (num(a) === num(q) && col(a) !== col(q)) p += 2;
        if (col(a) === col(q) && Math.abs(a - q) === 1) p += 2.4;
        if (col(a) === col(q) && Math.abs(a - q) === 2) p += 1.4;
      }
    }));
    return b.n * 10 + b.J * 9 + p;
  };
  function botDrop(h, ok) {
    let w = -1;
    for (const t of h) {
      const r = h.filter((x) => x !== t), f = wins(r, ok);
      if (f) return { t, win: f };
    }
    let bv = -1e9;
    for (const t of h) {
      if (isJ(t, ok)) continue;
      const v = value(h.filter((x) => x !== t), ok) + Math.random() * 0.3;
      if (v > bv) {
        bv = v;
        w = t;
      }
    }
    return { t: w < 0 ? h[0] : w };
  }
  const botTake = (h, t, ok) => {
    const f = [...h, t];
    if (botDrop(f, ok).win) return true;
    return best(f, ok).n > best(h, ok).n + 1;
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i; i--) {
      const j = Math.random() * (i + 1) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  function deal(start) {
    const d = shuffle(Array.from({ length: 106 }, (_, i) => i));
    let k = d.findIndex((i) => i < 104);
    const ind = d.splice(k, 1)[0], hands = [0, 1, 2, 3].map((s) => d.splice(0, s === start ? 15 : 14));
    return { ind, ok: okeyOf(ind), hands, pile: d, disc: [[], [], [], []], turn: start, step: "drop", first: true };
  }
  return { kind, col, num, isJ, real, best, pairs, wins, ids, botDrop, botTake, deal, okeyOf };
})();
if (typeof module !== "undefined") module.exports = Okey;
