"use strict";
var _a;
const $ = (i) => document.getElementById(i), app = $("app"), esc = (s) => String(s != null ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const store = (k, v) => {
  try {
    return v === void 0 ? localStorage.getItem("kk-" + k) : localStorage.setItem("kk-" + k, v);
  } catch {
    return null;
  }
};
let lang = store("dil") || (((_a = navigator.language) == null ? void 0 : _a.startsWith("de")) ? "de" : "tr");
const T = (a, b) => lang === "de" ? b : a;
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (v) => (v % 36).toString(36)).join("");
let me = "";
try {
  me = sessionStorage.getItem("kk-id") || rid();
  sessionStorage.setItem("kk-id", me);
} catch {
  me = rid();
}
const COL = ["#a3222b", "#0f7f8c", "#2b3a67", "#b25a00", "#6a3d9a", "#2e7d32", "#c2185b", "#455a64"];
let net = null, code = "", S = null, off = -1e15, offH = "", joinAt = 0, creator = false, name = store("ad") || "", lastS = 0, scr = "", seq = Date.now(), pend = [], lastSeen = {}, dirty = false, lastPub = 0;
const host = () => S && S.host === me, hn = () => host() ? Date.now() : Date.now() + off, P = (id) => S.pl.find((p) => p.id === id), nm = (id) => {
  var _a2;
  return String(id).startsWith("bot") ? "Bot " + String(id).slice(3) : ((_a2 = P(id)) == null ? void 0 : _a2.n) || "?";
}, left = () => Math.max(0, Math.ceil(((S.end || 0) - hn()) / 1e3));
const toast = (s, d = 2200) => {
  $("toast").textContent = s;
  $("toast").hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $("toast").hidden = true, d);
};
const av = (id) => {
  var _a2;
  const i = S.pl.findIndex((p) => p.id === id);
  return `<span class="av" style="background:${i < 0 ? "#6b5560" : COL[i % COL.length]}">${esc((_a2 = nm(id)[0]) == null ? void 0 : _a2.toLocaleUpperCase("tr"))}</span>`;
};
function enter(c, mk) {
  code = c;
  creator = mk;
  joinAt = Date.now();
  S = null;
  pend = [];
  history.replaceState(null, "", "#" + c);
  net = Net(c, me, hear);
  if (mk) fresh();
  ui(true);
}
function fresh() {
  S = { born: Date.now(), ep: 1, v: 1, host: me, pl: [], ack: {}, game: null, ph: "menu", o: { draw: { r: 3, t: 80, own: "" }, chain: { t: 100 }, okey: { team: true } }, seats: [null, null, null, null] };
  addP({ id: me, n: name, l: lang });
  dirty = true;
}
function addP(d) {
  let p = P(d.id);
  if (!p) {
    if (S.pl.length >= 12) return;
    p = { id: d.id };
    S.pl.push(p);
    dirty = true;
  }
  const n = String(d.n || "?").slice(0, 14), l = d.l === "de" ? "de" : "tr";
  if (p.n !== n || p.l !== l || !p.on) {
    p.n = n;
    p.l = l;
    p.on = true;
    dirty = true;
  }
}
const better = (s) => !S || s.born < S.born || s.born === S.born && (s.ep > S.ep || s.ep === S.ep && (s.host < S.host || s.host === S.host && s.v >= S.v));
function hear(k, d, f) {
  if (k === "_open") {
    beat(true);
    return;
  }
  if (!d) return;
  if (k === "s") {
    if (!Number.isFinite(d.born) || !Array.isArray(d.pl) || !better(d)) return;
    if (d.host === me && S && d.ep === S.ep) return;
    if (d.host !== offH) {
      offH = d.host;
      off = -1e15;
    }
    off = Math.max(off, d.now - Date.now());
    lastS = Date.now();
    const nw = !S || d.v !== S.v || d.host !== S.host;
    S = d;
    pend = pend.filter((a) => a.n > (S.ack[me] || 0));
    if (nw) ui();
  } else if (k.startsWith("p-")) {
    lastSeen[f] = Date.now();
    if (host() && d.n) {
      addP({ id: f, n: d.n, l: d.l });
      if (Array.isArray(d.a)) {
        for (const a of d.a) if (a && a.n > (S.ack[f] || 0)) {
          S.ack[f] = a.n;
          act(f, a.t, a.d);
          dirty = true;
        }
      }
      flush();
    }
    if (Array.isArray(d.need)) d.need.slice(0, 4).forEach(serve);
  } else if (k === "d") liveIn(d);
  else if (k === "b") blobIn(d);
}
function flush(force) {
  if (!host() || !(dirty || force)) return;
  if (dirty) S.v++;
  dirty = false;
  lastPub = Date.now();
  S.now = Date.now();
  net.send("s", S);
  ui();
}
function beat() {
  if (!net) return;
  net.send("p-" + me, { n: name, l: lang, a: host() ? void 0 : pend.slice(0, 20), need: needs() });
}
function go(t, d) {
  if (host()) {
    act(me, t, d);
    dirty = true;
    flush();
    return;
  }
  pend.push({ n: ++seq, t, d });
  beat();
}
setInterval(() => {
  var _a2;
  if (!net) return;
  const n = Date.now();
  beat();
  if (!S && n - joinAt > 6e3 && net.up) fresh();
  if (host()) {
    for (const p of S.pl) {
      const on = p.id === me || n - (lastSeen[p.id] || S.took || 0) < 9e3;
      if (p.on !== on) {
        p.on = on;
        dirty = true;
      }
    }
    if (S.ph === "menu" || S.ph === "set") {
      const k = S.pl.filter((p) => p.id === me || p.on || n - (lastSeen[p.id] || 0) < 6e4);
      if (k.length !== S.pl.length) {
        S.pl = k;
        S.seats = S.seats.map((q) => q && P(q) ? q : null);
        dirty = true;
      }
    }
    flush(n - lastPub > 1600);
  } else if (S && n - lastS > 7500 && net.up) {
    const r = S.pl.filter((p) => p.on && p.id !== S.host).findIndex((p) => p.id === me);
    if (r >= 0 && n - lastS > 7500 + r * 2500) {
      off = Math.max(off, -1e14);
      const h = hn();
      S.end = S.end ? S.end - h + n : 0;
      if ((_a2 = S.g) == null ? void 0 : _a2.until) S.g.until += n - h;
      S.ep++;
      S.host = me;
      S.took = n;
      S.pl.forEach((p) => p.id !== me && (lastSeen[p.id] = lastSeen[p.id] || 0));
      dirty = true;
      flush();
    }
  }
  if (!S || !net.up) ui();
}, 800);
setInterval(() => {
  if (host()) {
    tick();
    flush();
  }
  live();
}, 200);
addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    lastS = Date.now();
    beat();
  }
});
const onl = () => S.pl.filter((p) => p.on).map((p) => p.id), pick = (a) => a[Math.random() * a.length | 0], mix = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.random() * (i + 1) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function act(id, t, d) {
  d = d || {};
  const g = S.g;
  if (t === "game" && S.ph === "menu" && ["draw", "chain", "okey"].includes(d.g)) {
    S.game = d.g;
    S.ph = "set";
  } else if (t === "menu") {
    S.game = null;
    S.ph = "menu";
    S.g = null;
    S.end = 0;
  } else if (t === "opt" && S.ph === "set") {
    const o = S.o[S.game];
    if (d.k === "own") o.own = String(d.v).slice(0, 4e3);
    else if (d.k === "team") o.team = !!d.v;
    else if ((d.k === "r" || d.k === "t") && d.v > 0 && d.v <= 300) o[d.k] = d.v | 0;
  } else if (t === "seat" && S.game === "okey" && S.ph === "set" && d.i >= 0 && d.i < 4) {
    if (!S.seats[d.i]) {
      S.seats = S.seats.map((q) => q === id ? null : q);
      S.seats[d.i] = id;
    } else if (S.seats[d.i] === id) S.seats[d.i] = null;
  } else if (t === "start" && S.ph === "set") {
    if (S.game === "draw" && onl().length > 1) startDraw();
    if (S.game === "chain" && onl().length > 1) startChain();
    if (S.game === "okey") startOkey();
  } else if (t === "again" && (S.ph === "over" || S.ph === "album")) {
    S.ph = "set";
    S.g = null;
    S.end = 0;
  } else if (S.game === "draw" && g) {
    if (t === "pick" && S.ph === "pick" && id === g.dr && g.ch[d.i]) setWord(d.i);
    if (t === "say" && S.ph === "draw") guess(id, String(d.x || "").slice(0, 60));
  } else if (S.game === "chain" && g) {
    if (t === "page" && S.ph === "work" && d.s === g.st && d.gid === g.id) putPage(id, d);
    if (t === "next" && S.ph === "album" && d.k === g.ac * 100 + g.ap) nextPage();
  } else if (S.game === "okey" && g) okAct(g.seats.indexOf(id), t, d);
}
function tick() {
  if (!S.end || Date.now() < S.end) {
    if (S.game === "draw" && S.ph === "draw") hints();
    if (S.game === "okey" && S.ph === "play") okBot();
    return;
  }
  if (S.game === "draw") {
    if (S.ph === "pick") setWord(0);
    else if (S.ph === "draw") endTurn();
    else if (S.ph === "show") nextTurn();
  } else if (S.game === "chain" && S.ph === "work") closeStep();
  else if (S.game === "okey" && S.ph === "play") okAuto();
  dirty = true;
}
let used = [];
const words = () => {
  const o = parseWords(S.o.draw.own || "");
  return o.length >= 4 ? o : [...WORDS, ...o];
};
function startDraw() {
  const sc = {};
  onl().forEach((i) => sc[i] = 0);
  S.g = { r: 1, ord: mix(onl()), i: -1, sc, log: [] };
  nextTurn();
}
function nextTurn() {
  var _a2;
  const g = S.g;
  for (let k = 0; k < 40; k++) {
    g.i++;
    if (g.i >= g.ord.length) {
      g.i = 0;
      g.r++;
      g.ord = mix(onl());
    }
    if (g.r > S.o.draw.r || onl().length < 2) {
      S.ph = "over";
      S.end = 0;
      return;
    }
    if ((_a2 = P(g.ord[g.i])) == null ? void 0 : _a2.on) break;
  }
  const w = words(), ch = [];
  for (let k = 0; k < 200 && ch.length < 2; k++) {
    const q = pick(w);
    if (!used.includes(q.t[0]) && !ch.includes(q)) ch.push(q);
    if (k > 150) used = [];
  }
  used.push(...ch.map((q) => q.t[0]));
  Object.assign(g, { dr: g.ord[g.i], ch, w: null, got: {}, tid: rid(), h: { t: [], d: [] }, hn: 0, log: [] });
  S.ph = "pick";
  S.end = Date.now() + 15e3;
}
function setWord(i) {
  const g = S.g;
  g.w = g.ch[i];
  S.ph = "draw";
  S.end = Date.now() + S.o.draw.t * 1e3;
  g.log = [{ k: "sys", a: "start", n: g.dr }];
}
function hints() {
  const g = S.g, q = 1 - (S.end - Date.now()) / (S.o.draw.t * 1e3), n = q > 0.8 ? 3 : q > 0.6 ? 2 : q > 0.4 ? 1 : 0;
  if (n > g.hn) {
    g.hn = n;
    for (const l of ["t", "d"]) {
      const w = g.w[l][0], free = [...w].map((c, i) => /\p{L}/u.test(c) && !g.h[l].includes(i) ? i : -1).filter((i) => i >= 0);
      if (free.length > Math.max(1, w.length * 0.5)) g.h[l].push(pick(free));
    }
    dirty = true;
  }
}
function guess(id, x) {
  const g = S.g;
  if (id === g.dr || g.got[id] || !x.trim()) return;
  const c = check(g.w, x);
  if (!(id in g.sc)) g.sc[id] = 0;
  if (c === 2) {
    const f = Math.max(0, S.end - Date.now()) / (S.o.draw.t * 1e3), p = Math.round(50 + f * 50) + (Object.keys(g.got).length ? 0 : 15);
    g.got[id] = p;
    g.sc[id] += p;
    g.sc[g.dr] = (g.sc[g.dr] || 0) + 25;
    g.log.push({ k: "ok", n: id, p });
  } else g.log.push({ k: c ? "near" : "say", n: id, x });
  if (g.log.length > 40) g.log.shift();
  if (onl().filter((i) => i !== g.dr).every((i) => g.got[i])) endTurn();
}
function endTurn() {
  S.ph = "show";
  S.end = Date.now() + 6e3;
}
function startChain() {
  const ord = mix(onl()), N = ord.length, n = N <= 4 ? 4 : Math.min(8, N % 2 ? N - 1 : N);
  S.g = { id: rid(), ord, n, st: 0, ch: ord.map((o) => ({ o, p: [] })), sub: {} };
  S.ph = "work";
  S.end = Date.now() + 75e3;
}
const mine = (g, id) => {
  const N = g.ord.length, i = g.ord.indexOf(id);
  return i < 0 ? -1 : ((i - g.st) % N + N) % N;
};
function putPage(id, d) {
  const g = S.g, c = mine(g, id);
  if (c < 0 || g.sub[id]) return;
  g.sub[id] = 1;
  const pic = g.st % 2 === 1;
  g.ch[c].p[g.st] = pic ? { b: id, k: "d", f: String(d.f || "").slice(0, 40) } : { b: id, k: "t", x: String(d.x || "").trim().slice(0, 120) || "…", y: String(d.y || "").trim().slice(0, 120) };
  if (g.ord.every((i) => {
    var _a2;
    return g.sub[i] || !((_a2 = P(i)) == null ? void 0 : _a2.on);
  })) closeStep();
}
function closeStep() {
  const g = S.g;
  if (S.end && Date.now() >= S.end && !g.gr && g.ord.some((i) => {
    var _a2;
    return !g.sub[i] && ((_a2 = P(i)) == null ? void 0 : _a2.on);
  })) {
    g.gr = 1;
    S.end = Date.now() + 5e3;
    return;
  }
  g.ord.forEach((i) => {
    if (!g.sub[i]) {
      const c = mine(g, i);
      g.ch[c].p[g.st] = g.st % 2 ? { b: i, k: "d", f: "" } : { b: i, k: "t", x: "…", y: "" };
    }
  });
  g.gr = 0;
  g.sub = {};
  g.st++;
  if (g.st >= g.n) {
    S.ph = "album";
    S.end = 0;
    g.ac = 0;
    g.ap = 1;
  } else S.end = Date.now() + (g.st % 2 ? S.o.chain.t : 60) * 1e3;
}
function nextPage() {
  const g = S.g;
  if (g.ap < g.n) g.ap++;
  else if (g.ac < g.ch.length - 1) {
    g.ac++;
    g.ap = 1;
  } else S.ph = "over";
}
function startOkey() {
  const seats = S.seats.slice();
  if (!seats.some(Boolean)) onl().slice(0, 4).forEach((p, i) => seats[i] = p);
  let b = 1;
  S.g = { seats: seats.map((q) => q || "bot" + b++), team: S.o.okey.team, sc: [20, 20, 20, 20], st: Math.random() * 4 | 0 };
  dealOk();
}
function dealOk() {
  const g = S.g;
  Object.assign(g, Okey.deal(g.st), { win: null, msg: null, sh: null, cnt: 0 });
  S.ph = "play";
  okTurn();
}
function okTurn() {
  const g = S.g;
  S.end = Date.now() + 75e3;
  g.bt = Date.now() + 1300;
}
function drawTile(s, fromLeft) {
  const g = S.g, h = g.hands[s], dp = g.disc[(s + 3) % 4];
  if (fromLeft) {
    if (!dp.length) return false;
    g.got = dp.pop();
  } else {
    if (!g.pile.length) return false;
    g.got = g.pile.pop();
  }
  h.push(g.got);
  g.step = "drop";
  return true;
}
function dropTile(s, t) {
  const g = S.g, h = g.hands[s], i = h.indexOf(t);
  if (i < 0) return;
  h.splice(i, 1);
  g.disc[s].push(t);
  g.first = false;
  g.cnt++;
  g.turn = (s + 1) % 4;
  g.step = "draw";
  if (!g.pile.length && !g.disc[s].length || !g.pile.length) {
    g.win = { s: -1 };
    S.ph = "round";
    S.end = 0;
    return;
  }
  okTurn();
}
function finish(s, t) {
  const g = S.g, h = g.hands[s].filter((x) => x !== t);
  if (h.length !== 14 || g.hands[s].length !== 15) return false;
  const w = Okey.wins(h, g.ok);
  if (!w) return false;
  const p = w.two || Okey.isJ(t, g.ok) ? 4 : 2;
  g.win = { s, p, two: w.two, j: Okey.isJ(t, g.ok), g: Okey.ids(h, g.ok, w.g).g, t };
  pay(s, p);
  S.ph = "round";
  S.end = 0;
  return true;
}
function pay(s, p) {
  const g = S.g;
  for (let i = 0; i < 4; i++) if (g.team ? i % 2 !== s % 2 : i !== s) g.sc[i] = Math.max(0, g.sc[i] - p);
}
function okAct(s, t, d) {
  const g = S.g;
  if (S.ph === "round" && t === "deal") {
    if (g.sc.some((x) => x <= 0)) {
      S.ph = "over";
      return;
    }
    g.st = (g.st + 1) % 4;
    dealOk();
    return;
  }
  if (s < 0 || S.ph !== "play") return;
  if (t === "show" && g.cnt < 4 && !g.sh && g.hands[s].some((i) => i < 104 && Okey.kind(i) === Okey.kind(g.ind))) {
    g.sh = { s };
    pay(s, 1);
    return;
  }
  if (g.turn !== s) return;
  if (t === "draw" && g.step === "draw") {
    if (drawTile(s, !!d.l)) okTurn();
  } else if (t === "drop" && g.step === "drop") dropTile(s, d.t);
  else if (t === "fin" && g.step === "drop" && !finish(s, d.t)) g.msg = { s, n: Date.now() };
}
function okMove(s) {
  const g = S.g;
  if (g.step === "draw") {
    const p = g.disc[(s + 3) % 4], l = p.length && Okey.botTake(g.hands[s], p[p.length - 1], g.ok);
    if (!drawTile(s, l) && !drawTile(s, true)) return;
    g.bt = Date.now() + 900;
    dirty = true;
    return;
  }
  const r = Okey.botDrop(g.hands[s], g.ok);
  if (!(r.win && finish(s, r.t))) dropTile(s, r.t);
  dirty = true;
}
function okBot() {
  var _a2;
  const g = S.g;
  if (Date.now() > g.bt && (String(g.seats[g.turn]).startsWith("bot") || !((_a2 = P(g.seats[g.turn])) == null ? void 0 : _a2.on) && Date.now() > g.bt + 6e3)) okMove(g.turn);
}
function okAuto() {
  const s = S.g.turn;
  okMove(s);
  if (S.ph === "play" && S.g.turn === s && S.g.step === "drop") okMove(s);
}
let bd = null, lv = { k: "", log: [], buf: [], i: 0 }, rx = { k: "", n: 0, m: {} };
function live() {
  var _a2;
  if (!net) return;
  if (lv.buf.length) {
    const c = { k: lv.k, n: lv.log.length, e: lv.buf };
    lv.buf = [];
    lv.log.push(c);
    net.send("d", c);
  } else if (lv.log.length && (S == null ? void 0 : S.ph) === "draw" && ((_a2 = S.g) == null ? void 0 : _a2.dr) === me) {
    net.send("d", lv.log[lv.i++ % lv.log.length]);
  }
}
function liveIn(d) {
  var _a2;
  if (!S || S.game !== "draw" || typeof d.k !== "string" || !Array.isArray(d.e) || d.k.split(":")[0] !== ((_a2 = S.g) == null ? void 0 : _a2.tid)) return;
  if (rx.k !== d.k) rx = { k: d.k, n: 0, m: {} };
  if (d.n >= rx.n) rx.m[d.n] = d.e;
  pump();
}
function pump() {
  var _a2;
  if (!bd || scr.indexOf("draw:" + ((_a2 = S.g) == null ? void 0 : _a2.tid)) !== 0 || S.g.dr === me) return;
  if (bd.rk !== rx.k) {
    bd.load([]);
    bd.rk = rx.k;
    bd.done = 0;
  }
  while (rx.m[bd.done]) {
    rx.m[bd.done].forEach((e) => bd.add(e));
    bd.done++;
  }
  rx.n = 0;
}
const blobs = {}, part = {};
let asked = {};
function blobPut(k, s) {
  blobs[k] = s;
  serve(k);
}
function serve(k) {
  if (typeof k !== "string" || !blobs[k] || Date.now() - (asked[k] || 0) < 1500) return;
  asked[k] = Date.now();
  const s = blobs[k], n = Math.ceil(s.length / 6e3);
  for (let i = 0; i < n; i++) setTimeout(() => net && net.send("b", { k, i, n, s: s.slice(i * 6e3, i * 6e3 + 6e3) }), i * 70);
}
function blobIn(d) {
  if (typeof d.k !== "string" || blobs[d.k] || !(d.n > 0 && d.n < 60) || typeof d.s !== "string") return;
  const p = part[d.k] = part[d.k] || [];
  p[d.i] = d.s;
  if (p.filter((x) => x !== void 0).length === d.n) {
    blobs[d.k] = p.join("");
    delete part[d.k];
    paint();
  }
}
function needs() {
  if (!S || S.game !== "chain" || !S.g) return [];
  const g = S.g, r = [];
  if (S.ph === "work" && g.st > 0) {
    const c = mine(g, me), p = c >= 0 && g.ch[c].p[g.st - 1];
    if ((p == null ? void 0 : p.f) && !blobs[p.f]) r.push(p.f);
  }
  if (S.ph === "album") g.ch.slice(g.ac, g.ac + 2).forEach((c) => c.p.forEach((p) => {
    if ((p == null ? void 0 : p.f) && !blobs[p.f]) r.push(p.f);
  }));
  return r.slice(0, 3);
}
function paint() {
  document.querySelectorAll("canvas[data-f]").forEach((c) => {
    if (c.dn || !blobs[c.dataset.f]) return;
    c.dn = 1;
    try {
      new Board(c).load(JSON.parse(blobs[c.dataset.f]));
    } catch {
    }
  });
}
const ART = {
  hero: '<svg viewBox="0 0 120 110" aria-hidden="true"><ellipse cx="55" cy="96" rx="48" ry="9" fill="#e0a51f"/><path d="M20 42h68v26c0 16-14 26-34 26S20 84 20 68z" fill="#fffaf2"/><path d="M88 50c18-3 20 24-2 24" fill="none" stroke="#fffaf2" stroke-width="7"/><ellipse cx="54" cy="42" rx="34" ry="8" fill="#5b2f22"/><path d="M34 62q8 12 16 0t16 0 14 0" fill="none" stroke="#0f7f8c" stroke-width="4" stroke-linecap="round"/><g transform="rotate(38 74 26)"><path d="M68-6h12v38l-6 12-6-12z" fill="#a3222b"/><path d="M68 32h12l-6 12z" fill="#f3d9b0"/><path d="M68-6h12v7H68z" fill="#2a1a1f"/></g></svg>',
  draw: '<svg viewBox="0 0 220 110" aria-hidden="true"><rect x="14" y="10" width="120" height="86" rx="10" fill="#fffaf2"/><path d="M34 74q14-46 34-20t44-22" fill="none" stroke="#a3222b" stroke-width="7" stroke-linecap="round"/><circle cx="54" cy="34" r="8" fill="#ffc845"/><path d="M146 22h60v24h-34l-12 12V46h-14z" fill="#ffc845"/><path d="M146 66h60v24h-34l-12 12V90h-14z" fill="#fff"/><text x="176" y="40" text-anchor="middle" font-size="15" font-weight="700" fill="#2a1a1f" font-family="Fredoka">kuş</text><text x="176" y="84" text-anchor="middle" font-size="15" font-weight="700" fill="#2a1a1f" font-family="Fredoka">Vogel</text></svg>',
  chain: '<svg viewBox="0 0 220 110" aria-hidden="true"><g stroke="#2a1a1f" stroke-width="3"><rect x="14" y="30" width="56" height="60" rx="8" fill="#ffc845" transform="rotate(-6 42 60)"/><rect x="82" y="22" width="56" height="60" rx="8" fill="#fffaf2" transform="rotate(4 110 52)"/><rect x="150" y="30" width="56" height="60" rx="8" fill="#8fd4cc" transform="rotate(-4 178 60)"/></g><path d="M24 52h34M25 63h28M26 74h32" stroke="#2a1a1f" stroke-width="4" stroke-linecap="round"/><circle cx="110" cy="46" r="11" fill="none" stroke="#a3222b" stroke-width="4"/><path d="M110 57v14M98 62h24" stroke="#a3222b" stroke-width="4" stroke-linecap="round"/><text x="178" y="74" text-anchor="middle" font-size="34" font-weight="700" fill="#2a1a1f" font-family="Fredoka">?!</text></svg>',
  okey: '<svg viewBox="0 0 220 110" aria-hidden="true"><g font-family="Fredoka" font-weight="700" font-size="30" text-anchor="middle">' + [[7, "#c62828"], [8, "#c62828"], [9, "#c62828"], [10, "#c62828"]].map(([n, c], i) => `<rect x="${20 + i * 46}" y="16" width="42" height="58" rx="8" fill="#fdf3dc"/><text x="${41 + i * 46}" y="50" fill="${c}">${n}</text><circle cx="${41 + i * 46}" cy="62" r="4" fill="${c}"/>`).join("") + '</g><rect x="10" y="74" width="200" height="16" rx="6" fill="#8a5a34"/><rect x="4" y="88" width="212" height="10" rx="5" fill="#6d4426"/></svg>'
};
const G = (k) => ({ draw: [T("Çiz ve Bil", "Malen und Raten"), T("Biri çizer, diğerleri Türkçe ya da Almanca tahmin eder.", "Einer malt, die anderen raten auf Türkisch oder Deutsch.")], chain: [T("Kargaşa Zinciri", "Kuddelmuddel-Kette"), T("Yaz, çiz, anlat. Sonunda neye dönüştüğüne gülün.", "Schreiben, malen, beschreiben. Am Ende lacht ihr.")], okey: ["Okey", T("4 kişilik masa, istersen eşli. Boş yere bot oturur.", "Tisch für 4, auch im Team. Bots füllen freie Plätze.")] })[k];
const LG = () => `<div class="seg" role="group" aria-label="Dil / Sprache"><button data-l="tr" class="${lang === "tr" ? "on" : ""}">Türkçe</button><button data-l="de" class="${lang === "de" ? "on" : ""}">Deutsch</button></div>`;
const ppl = () => `<ul class="ppl">${S.pl.map((p) => `<li class="${p.on ? "" : "off"}">${av(p.id)}${esc(p.n)}${p.id === me ? " (" + T("sen", "du") + ")" : ""}</li>`).join("")}</ul>`;
const invite = async () => {
  const u = location.href.split("#")[0] + "#" + code, t = T("Kritzel Kahve oynuyoruz! Oda: ", "Wir spielen Kritzel Kahve! Raum: ") + code;
  try {
    if (navigator.share) await navigator.share({ title: "Kritzel Kahve", text: t, url: u });
    else {
      await navigator.clipboard.writeText(t + " " + u);
      toast(T("Link kopyalandı", "Link kopiert"));
    }
  } catch {
  }
};
function board0() {
  const g = S.g;
  return Object.entries(g.sc).filter(([i]) => P(i)).sort((a, b) => b[1] - a[1]);
}
function ui(force) {
  const key = !net ? "home" : !S ? "wait" : S.ph === "menu" ? "menu" : S.ph === "set" ? "set:" + S.game : S.game === "draw" ? S.ph === "over" ? "over" : "draw:" + S.g.tid + ":" + (S.ph === "pick" ? "p" : "d") : S.game === "chain" ? S.ph === "work" ? "work:" + S.g.id + S.g.st + (S.g.sub[me] || mine(S.g, me) < 0 ? "w" : "") : S.ph === "album" ? "album:" + S.g.id : "cover" : S.game === "okey" ? S.ph === "play" || S.ph === "round" ? "okey" : "okover" : "";
  const nw = key + lang !== scr || force === true;
  if (nw) {
    scr = key + lang;
    app.scrollTop = 0;
    app.className = /^(draw|okey$|work)/.test(key) && !key.endsWith("w") ? "fix" : "";
    bd = null;
    VIEW[key.split(":")[0]]();
  }
  const up = UPD[key.split(":")[0]];
  if (up) up(nw);
  $("room").textContent = net ? code : "";
  $("back").hidden = !S || S.ph === "menu";
  $("back").textContent = T("Oyunlar", "Spiele");
  $("ttl").textContent = S && S.game ? G(S.game)[0] : "Kritzel Kahve";
}
$("back").onclick = () => {
  const b = $("back");
  if (S.ph === "set" || b.sure) {
    b.sure = 0;
    go("menu");
    return;
  }
  b.sure = 1;
  toast(T("Oyun biter. Emin misin? Tekrar bas.", "Spiel beenden? Nochmal tippen."));
  setTimeout(() => b.sure = 0, 2500);
};
app.addEventListener("click", (e) => {
  const l = e.target.closest("[data-l]");
  if (l) {
    lang = l.dataset.l;
    store("dil", lang);
    document.documentElement.lang = lang;
    ui(true);
    beat();
    return;
  }
  const a = e.target.closest("[data-a]");
  if (!a || a.disabled) return;
  const t = a.dataset.a;
  if (t === "inv") invite();
  else go(t, a.dataset.d ? JSON.parse(a.dataset.d) : {});
});
const VIEW = {
  home() {
    const h = (location.hash.slice(1).toUpperCase().match(/^[A-Z]{4}$/) || [""])[0];
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>Kritzel Kahve</h1><p>${T("Türkçe ve Almanca aynı masada.", "Türkisch und Deutsch an einem Tisch.")}</p></div>${ART.hero}</div>${LG()}<label>${T("Adın", "Dein Name")}<input id="nn" maxlength="14" autocomplete="off" value="${esc(name)}"></label><label>${T("Oda kodu (davet edildiysen)", "Raumcode (wenn eingeladen)")}<input id="cc" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${h}"></label><button id="gg"></button></div><div class="col"><div class="games">${["draw", "chain", "okey"].map((k, i) => `<div class="game g${i}">${ART[k]}<h2>${G(k)[0]}</h2><p>${G(k)[1]}</p></div>`).join("")}</div></div>`;
    const cc = () => $("cc").value.toLocaleUpperCase("en").replace(/[^A-Z]/g, ""), f = () => {
      $("gg").textContent = cc() ? T("Odaya gir", "Raum betreten") : T("Yeni oda aç", "Neuen Raum öffnen");
      $("gg").disabled = !$("nn").value.trim() || cc() && cc().length < 4;
    };
    $("nn").oninput = $("cc").oninput = f;
    f();
    $("gg").onclick = () => {
      name = $("nn").value.trim().slice(0, 14);
      store("ad", name);
      const c = cc();
      enter(c || Array.from(crypto.getRandomValues(new Uint8Array(4)), (v) => "ABCDEFGHJKLMNPRSTUVYZ"[v % 21]).join(""), !c);
    };
  },
  wait() {
    app.innerHTML = `<div class="col nar"><h2 id="wt"></h2></div>`;
  },
  menu() {
    app.innerHTML = `<div class="col"><div class="row"><div class="code">${code}</div><button data-a="inv" class="no">${T("Davet et", "Einladen")}</button></div><p id="ns" class="sub"></p><div id="pp"></div><h2>${T("Hangisini oynuyoruz?", "Was spielen wir?")}</h2><div class="games">${["draw", "chain", "okey"].map((k, i) => `<button class="game g${i}" data-a="game" data-d='{"g":"${k}"}'>${ART[k]}<h2>${G(k)[0]}</h2><span>${G(k)[1]}</span></button>`).join("")}</div>${LG()}</div>`;
  },
  set() {
    const k = S.game, sel2 = (id, o, n) => `<select id="${id}">${o.map((v) => `<option value="${v}">${v} ${n}</option>`).join("")}</select>`;
    app.innerHTML = `<div class="col nar"><h2>${G(k)[0]}</h2><p>${G(k)[1]}</p>${k === "draw" ? `<div class="row"><label>${T("Tur", "Runden")}${sel2("o-r", [1, 2, 3, 4, 5, 8], "")}</label><label>${T("Çizim süresi", "Malzeit")}${sel2("o-t", [50, 80, 120, 180], T("sn", "Sek."))}</label></div><label>${T("Kendi kelimeleriniz (isteğe bağlı)", "Eigene Wörter (optional)")}<textarea id="o-own" rows="3" placeholder="çaydanlık = Teekanne&#10;harika|süper = toll|super"></textarea><span class="sub">${T("Her satıra: Türkçe = Almanca. En az 4 satır yazarsanız yalnız bunlar çıkar.", "Pro Zeile: Türkisch = Deutsch. Ab 4 Zeilen kommen nur diese dran.")}</span></label>` : k === "chain" ? `<label>${T("Çizim süresi", "Malzeit")}${sel2("o-t", [60, 100, 150, 240], T("sn", "Sek."))}</label><p class="sub">${T("3 ve üzeri kişiyle en eğlencelisi.", "Am lustigsten ab 3 Personen.")}</p>` : `<div class="seg"><button data-a="opt" data-d='{"k":"team","v":1}' id="tm1">${T("Eşli", "Im Team")}</button><button data-a="opt" data-d='{"k":"team","v":0}' id="tm0">${T("Tek tek", "Einzeln")}</button></div><p>${T("Bir yere dokunup otur. Aynı renktekiler eştir.", "Tippe auf einen Platz. Gleiche Farbe = ein Team.")}</p><div class="seats" id="seats"></div>`}<div id="pp"></div><p id="ns" class="sub"></p><button id="stt" data-a="start">${T("Başlat", "Starten")}</button></div>`;
    for (const q of ["r", "t"]) if ($("o-" + q)) $("o-" + q).onchange = (e) => go("opt", { k: q, v: +e.target.value });
    if ($("o-own")) {
      $("o-own").value = S.o.draw.own;
      $("o-own").onchange = (e) => go("opt", { k: "own", v: e.target.value });
    }
  },
  draw() {
    const g = S.g, m = g.dr === me;
    app.innerHTML = `<div class="bar"><span class="clk" id="ck"></span><div class="wd" id="wd"></div></div><div class="scr" id="sc"></div><div class="play ${m ? "me" : ""}"><div class="cvw"><canvas id="cv"></canvas><div class="ov" id="ov" hidden></div></div><div class="tools" id="tl" ${m ? "" : "hidden"}></div><div class="side"><div class="log" id="lg"></div>${m ? "" : `<form id="fm"><input id="gi" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="${T("Tahminin (Türkçe / Almanca)", "Dein Tipp (Türkisch / Deutsch)")}"><button>${T("Gönder", "Senden")}</button></form>`}</div></div>`;
    bd = new Board($("cv"));
    if (m) {
      const k = g.tid + ":" + rid();
      lv = { k, log: [], buf: [], i: 0 };
      tools($("tl"), bd, T, (o) => {
        const l = lv.buf[lv.buf.length - 1];
        if (o.e === "p" && (l == null ? void 0 : l.e) === "p" && l.i === o.i) l.p.push(...o.p);
        else lv.buf.push({ ...o, p: o.p && o.p.slice() });
      });
    } else {
      $("fm").onsubmit = (e) => {
        e.preventDefault();
        const v = $("gi").value.trim();
        if (v) go("say", { x: v });
        $("gi").value = "";
      };
      pump();
    }
  },
  over() {
    var _a2;
    const l = board0();
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>${esc(nm((_a2 = l[0]) == null ? void 0 : _a2[0]))}</h1><p>${T("kazandı!", "hat gewonnen!")}</p></div>${ART.hero}</div>${l.map(([i, s], q) => `<div class="page"><h3>${q + 1}. ${esc(nm(i))}: ${s} ${T("puan", "Punkte")}</h3></div>`).join("")}<button data-a="again">${T("Yeniden oyna", "Nochmal")}</button></div>`;
  },
  work() {
    const g = S.g, c = mine(g, me), pr = c >= 0 && g.st ? g.ch[c].p[g.st - 1] : null, f = g.id + "-" + c + "-" + g.st;
    if (c < 0 || g.sub[me]) {
      app.innerHTML = `<div class="col nar"><h2>${c < 0 ? T("Bu oyun bitince katılırsın.", "Du bist beim nächsten Spiel dabei.") : T("Gönderildi, diğerleri bekleniyor.", "Abgeschickt, wir warten auf die anderen.")}</h2><p id="wq"></p><span class="clk" id="ck"></span></div>`;
      return;
    }
    const tr = (x) => `<a target="_blank" rel="noopener" href="https://translate.google.com/?sl=auto&tl=${lang}&text=${encodeURIComponent(x)}">${T("Çevir", "Übersetzen")}</a>`;
    if (g.st % 2) {
      app.innerHTML = `<div class="solo"><div class="bar"><span class="clk" id="ck"></span><div class="task" style="flex:1"><small>${T("Bunu çiz", "Male das")} ${pr.y ? "" : tr(pr.x)}</small>${esc(pr.x)}${pr.y ? `<br>${esc(pr.y)}` : ""}</div></div><div class="cvw"><canvas id="cv"></canvas></div><div class="tools" id="tl"></div><button id="sd">${T("Bitti", "Fertig")}</button></div>`;
      bd = new Board($("cv"));
      tools($("tl"), bd, T, () => {
      });
      app.send = () => {
        if (app.sent === f) return;
        app.sent = f;
        const s = JSON.stringify(bd.ops);
        blobPut(f, s.length < 33e4 ? s : "[]");
        go("page", { gid: g.id, s: g.st, f });
      };
      $("sd").onclick = app.send;
      return;
    }
    const id = pick(IDEAS);
    app.innerHTML = `<div class="col nar"><div class="bar"><span class="clk" id="ck"></span><h2>${pr ? T("Bu resimde ne oluyor?", "Was passiert auf dem Bild?") : T("Komik bir cümle yaz", "Schreib einen lustigen Satz")}</h2></div>${pr ? `<div class="page">${pr.f ? `<canvas data-f="${esc(pr.f)}"></canvas>` : `<p>${T("Resim gelmedi, uydur!", "Kein Bild da, erfinde etwas!")}</p>`}</div>` : ""}<input id="a1" maxlength="120" autocomplete="off" placeholder="${T("Türkçe ya da Almanca", "Türkisch oder Deutsch")}"><input id="a2" maxlength="120" autocomplete="off" placeholder="${T("Diğer dildeki hâli (isteğe bağlı)", "In der anderen Sprache (optional)")}">${pr ? "" : `<button class="alt" id="ide">${T("Bana cümle öner", "Satz vorschlagen")}</button>`}<button id="sd">${T("Gönder", "Abschicken")}</button></div>`;
    if ($("ide")) $("ide").onclick = () => {
      const q = pick(IDEAS);
      $("a1").value = T(q[0], q[1]);
      $("a2").value = T(q[1], q[0]);
    };
    app.send = () => {
      if (app.sent === f) return;
      app.sent = f;
      let x = $("a1").value.trim(), y = $("a2").value.trim();
      if (!x && !pr) {
        x = T(id[0], id[1]);
        y = T(id[1], id[0]);
      }
      go("page", { gid: g.id, s: g.st, x, y });
    };
    $("sd").onclick = () => {
      if ($("a1").value.trim()) app.send();
      else $("a1").focus();
    };
  },
  album() {
    app.innerHTML = '<div class="col nar"><h2 id="ah"></h2><div id="al" class="col"></div><button id="nx"></button></div>';
    $("nx").onclick = () => go("next", { k: S.g.ac * 100 + S.g.ap });
  },
  cover() {
    app.innerHTML = `<div class="col nar"><div class="hero"><h1>${T("Bu kadar karıştı!", "Totales Kuddelmuddel!")}</h1>${ART.hero}</div><button data-a="again">${T("Yeniden oyna", "Nochmal")}</button><button class="alt" data-a="menu">${T("Oyun seç", "Spiel wählen")}</button></div>`;
  },
  okey() {
    okView();
  },
  okover() {
    const g = S.g, b = Math.max(...g.sc), w = g.seats.filter((_, i) => g.sc[i] === b).map(nm);
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>${esc(w.join(" & "))}</h1><p>${T("masayı aldı!", "gewinnt den Tisch!")}</p></div>${ART.hero}</div>${g.seats.map((s, i) => `<div class="page"><h3>${esc(nm(s))}: ${g.sc[i]}</h3></div>`).join("")}<button data-a="again">${T("Yeniden oyna", "Nochmal")}</button></div>`;
  }
};
const netTxt = () => net.up ? "" : net.slow ? T("Bağlanamadı, yeniden deniyor. İnternetini kontrol et.", "Keine Verbindung, neuer Versuch. Prüfe dein Internet.") : T("Bağlanıyor…", "Verbinde…");
const UPD = {
  wait() {
    $("wt").textContent = netTxt() || T("Oda aranıyor…", "Raum wird gesucht…");
  },
  menu() {
    $("pp").innerHTML = ppl();
    $("ns").textContent = netTxt() || (S.pl.length < 2 ? T("Arkadaşların bu kodla girsin.", "Deine Freunde kommen mit diesem Code rein.") : "");
  },
  set() {
    const o = S.o[S.game];
    for (const q of ["r", "t"]) if ($("o-" + q) && document.activeElement !== $("o-" + q)) $("o-" + q).value = o[q];
    if ($("o-own") && document.activeElement !== $("o-own")) $("o-own").value = o.own;
    $("pp").innerHTML = ppl();
    const n = S.pl.filter((p) => p.on).length, few = S.game !== "okey" && n < 2;
    $("stt").disabled = few;
    $("ns").textContent = netTxt() || (few ? T("En az 2 kişi gerekiyor.", "Mindestens 2 Personen nötig.") : "");
    if ($("seats")) {
      $("tm1").className = o.team ? "on" : "";
      $("tm0").className = o.team ? "" : "on";
      $("seats").innerHTML = [0, 1, 3, 2].map((i) => `<button data-a="seat" data-d='{"i":${i}}' class="${!o.team || i % 2 ? "tb" : "ta"}">${S.seats[i] ? av(S.seats[i]) + esc(nm(S.seats[i])) : T("Boş: otur", "Frei: setzen")}</button>`).join("");
    }
  },
  draw(nw) {
    const g = S.g, m = g.dr === me, sh = S.ph === "show", vis = m || sh || g.got[me], mk = (w, h) => [...w].map((c, i) => /\p{L}/u.test(c) && !h.includes(i) ? "_" : c === " " ? "  " : c).join("");
    $("wd").innerHTML = g.w ? ["t", "d"].map((l) => `<span><i>${l === "t" ? "TR" : "DE"}</i>${vis ? esc(g.w[l].slice(0, 3).join(", ")) : `<span class="ms">${esc(mk(g.w[l][0], g.h[l]))}</span>`}</span>`).join("") : `<span>${esc(nm(g.dr))} ${T("seçiyor…", "wählt…")}</span>`;
    $("sc").innerHTML = `<span>${T("Tur", "Runde")} ${g.r}/${S.o.draw.r}</span>` + board0().map(([i, s]) => `<span class="${i === g.dr ? "d" : g.got[i] ? "k" : ""}">${esc(nm(i))} ${s}</span>`).join("");
    const lg = $("lg"), bt = lg.scrollHeight - lg.scrollTop - lg.clientHeight < 40;
    lg.innerHTML = g.log.map((l) => l.k === "sys" ? `<div class="sys">${esc(nm(l.n))} ${T("çiziyor", "malt")}</div>` : l.k === "ok" ? `<div class="ok">${esc(nm(l.n))} ${T("bildi", "hat es erraten")}! +${l.p}</div>` : l.k === "near" && l.n === me ? `<div class="near">${esc(l.x)}: ${T("çok yaklaştın!", "ganz knapp!")}</div>` : `<div><b>${esc(nm(l.n))}:</b> ${l.k === "near" && !vis ? "…" : esc(l.x)}</div>`).join("");
    if (bt || nw) lg.scrollTop = 1e6;
    if ($("gi")) {
      $("gi").disabled = S.ph !== "draw" || !!g.got[me];
    }
    const ov = $("ov"), ok = S.ph + g.tid;
    if (ov.k !== ok || nw) {
      ov.k = ok;
      ov.hidden = S.ph === "draw";
      if (S.ph === "pick") ov.innerHTML = m ? `<h2>${T("Ne çizeceksin?", "Was malst du?")}</h2>${g.ch.map((w, i) => `<button data-a="pick" data-d='{"i":${i}}' class="${i ? "red" : ""}">${esc(w.t[0])}<small>${esc(w.d[0])}</small></button>`).join("")}` : `<h2>${esc(nm(g.dr))} ${T("kelime seçiyor", "wählt ein Wort")}</h2>`;
      if (sh) {
        ov.hidden = true;
        toast(g.w.t[0] + " = " + g.w.d[0], 5e3);
      }
    }
    if (m) $("tl").style.visibility = S.ph === "draw" ? "" : "hidden";
    if (m) $("cv").style.pointerEvents = S.ph === "draw" ? "" : "none";
  },
  work() {
    const g = S.g;
    if ($("wq")) $("wq").textContent = Object.keys(g.sub).length + " / " + g.ord.length + " " + T("hazır", "fertig");
    paint();
  },
  album() {
    const g = S.g, c = g.ch[g.ac];
    $("ah").textContent = esc(nm(c.o)) + T(" başlattı", " hat angefangen") + " (" + (g.ac + 1) + "/" + g.ch.length + ")";
    const al = $("al");
    if (al.c !== g.ac) {
      al.c = g.ac;
      al.innerHTML = "";
    }
    while (al.children.length < g.ap) {
      const p = c.p[al.children.length] || { k: "t", x: "…", b: c.o }, e = document.createElement("div");
      e.className = "page";
      e.innerHTML = `<div class="row">${av(p.b).replace('class="av"', 'class="av no"')}<b>${esc(nm(p.b))}</b></div>` + (p.k === "d" ? p.f ? `<canvas data-f="${esc(p.f)}"></canvas>` : `<p>${T("Çizim yok", "Kein Bild")}</p>` : `<div class="say">${esc(p.x)}</div>${p.y ? `<div>${esc(p.y)}</div>` : ""}`);
      al.append(e);
      setTimeout(() => e.scrollIntoView({ behavior: "smooth", block: "end" }), 60);
    }
    paint();
    $("nx").textContent = g.ap < g.n ? T("Sonraki", "Weiter") : g.ac < g.ch.length - 1 ? T("Sıradaki zincir", "Nächste Kette") : T("Bitir", "Fertig");
  },
  okey(nw) {
    okUpd(nw);
  }
};
setInterval(() => {
  const c = $("ck");
  if (c && S) c.textContent = S.end ? left() : "";
  if (S && S.game === "chain" && S.ph === "work" && app.send && /^work/.test(scr) && $("sd") && S.end && hn() > S.end - 600) app.send();
  const q = $("okt");
  if (q && (S == null ? void 0 : S.ph) === "play") q.textContent = left();
}, 250);
let rk = [], rkKey = "", sel = null, okMsg = 0;
const tile = (i, ok, x = "") => {
  const j = i >= 104, k = j ? ok : Okey.kind(i);
  return `<div class="t ${j ? "k4" : "k" + Okey.col(k)} ${Okey.isJ(i, ok) ? "jk" : ""} ${x}" data-t="${i}">${j ? "★" : Okey.num(k)}<i></i></div>`;
};
const seatMe = () => S.g.seats.indexOf(me);
function okView() {
  const w = seatMe() >= 0;
  app.innerHTML = `<div class="tab"><div class="felt" id="felt"></div>${w ? `<div class="rack" id="rack">${Array.from({ length: 30 }, (_, i) => `<div class="sl" data-s="${i}"></div>`).join("")}</div><div class="okb"><button class="alt" id="b1">${T("Per diz", "Ordnen")}</button><button class="alt" id="b2">${T("Çift diz", "Paare")}</button><button class="alt" id="b3">${T("Göster", "Zeigen")}</button><button id="b4">${T("At", "Ablegen")}</button><button class="red" id="b5">${T("Bitir", "Fertig")}</button></div>` : `<p>${T("İzliyorsun", "Du schaust zu")}</p>`}</div><div class="ov" id="ro" hidden style="position:fixed;z-index:9"></div>`;
  if (!w) return;
  $("b1").onclick = () => arrange(false);
  $("b2").onclick = () => arrange(true);
  $("b3").onclick = () => go("show");
  $("b4").onclick = () => drop("drop");
  $("b5").onclick = () => drop("fin");
}
function drop(t, i = sel) {
  const g = S.g;
  if (g.turn !== seatMe() || g.step !== "drop") return toast(g.turn === seatMe() ? T("Önce taş çek", "Zieh zuerst einen Stein") : T("Sıra sende değil", "Du bist nicht dran"));
  if (i === null) return toast(T("Önce bir taş seç", "Wähle zuerst einen Stein"));
  if (t === "fin" && !Okey.wins(g.hands[seatMe()].filter((x) => x !== i), g.ok)) return toast(T("El henüz bitmiyor", "Noch nicht fertig"));
  sel = null;
  go(t, { t: i });
}
const take = (l) => {
  const g = S.g;
  if (g.turn === seatMe() && g.step === "draw" && S.ph === "play") go("draw", { l: l ? 1 : 0 });
};
function arrange(two) {
  const g = S.g, h = g.hands[seatMe()], m = two ? Okey.pairs(h, g.ok).g.filter((p) => p[1] >= 0) : Okey.best(h, g.ok).g, r = Okey.ids(h, g.ok, m), k = (i) => Okey.isJ(i, g.ok) ? 99 : two ? Okey.real(i, g.ok) : Okey.real(i, g.ok);
  const out = [];
  r.g.forEach((q) => {
    out.push(...q, null);
  });
  const rest = r.left.sort((a, b) => k(a) - k(b));
  rk = Array(30).fill(null);
  let need = out.length + rest.length;
  const flat = need > 30 ? out.filter((x) => x !== null) : out;
  flat.forEach((x, i) => rk[i] = x);
  let j = 29;
  for (const x of rest.reverse()) {
    while (rk[j] !== null) j--;
    rk[j--] = x;
  }
  rack();
}
function rack() {
  const g = S.g;
  document.querySelectorAll(".sl").forEach((e, i) => {
    const x = rk[i], h = x === null || x === void 0 ? "" : tile(x, g.ok, x === sel ? "sel" : "");
    if (e.h !== h) {
      e.h = h;
      e.innerHTML = h;
    }
  });
}
function okUpd() {
  const g = S.g, m = seatMe(), b = m < 0 ? 0 : m, at = (q) => (b + q) % 4;
  if (m >= 0) {
    const h = g.hands[m], key = S.born + ":" + g.ind + ":" + g.st + ":" + g.sc.join();
    if (rkKey.split("|")[0] !== g.ind + "-" + g.st || !rk.length) {
      rkKey = g.ind + "-" + g.st + "|" + key;
      rk = Array(30).fill(null);
      h.forEach((x, i) => rk[i] = x);
      sel = null;
      arrange(false);
    }
    rk = rk.map((x) => h.includes(x) ? x : null);
    for (const x of h) if (!rk.includes(x)) {
      let i = rk.lastIndexOf(null);
      rk[i] = x;
    }
    if (sel !== null && !h.includes(sel)) sel = null;
    rack();
    const my2 = g.turn === m && S.ph === "play";
    $("b4").disabled = $("b5").disabled = !(my2 && g.step === "drop");
    $("b3").hidden = !(g.cnt < 4 && !g.sh && h.some((i) => i < 104 && Okey.kind(i) === Okey.kind(g.ind)));
  }
  const dt = (q) => {
    const d = g.disc[at(q)];
    return d.length ? tile(d[d.length - 1], g.ok) : "";
  }, my = g.turn === m && S.ph === "play";
  $("felt").innerHTML = [0, 1, 2, 3].map((q) => `<div class="st s${q} ${g.turn === at(q) && S.ph === "play" ? "on" : ""}">${av(g.seats[at(q)])}<span>${esc(nm(g.seats[at(q)]))} ${g.sc[at(q)]}</span></div><div class="ds d${q} ${q === 3 && my && g.step === "draw" && g.disc[at(3)].length || q === 0 && my && g.step === "drop" ? "hot" : ""}" data-ds="${q}">${dt(q) || (q === 0 ? T("at", "ab") : "")}</div>`).join("") + `<div class="mid"><button class="pl ${my && g.step === "draw" ? "hot" : ""}" data-pl="1" aria-label="${T("Taş çek", "Stein ziehen")}">${g.pile.length}</button><div style="width:42px;height:58px">${tile(g.ind, -1)}</div><div class="fin" data-fin="1">${T("Bitir", "Fertig")}</div><span class="clk" id="okt" style="color:#2a1a1f">${S.ph === "play" ? left() : ""}</span></div>`;
  if (g.sh && okMsg !== g.ind) {
    okMsg = g.ind;
    toast(nm(g.seats[g.sh.s]) + T(" göstergeyi gösterdi", " zeigt den Anzeiger"));
  }
  const ro = $("ro");
  ro.hidden = S.ph !== "round";
  if (S.ph === "round" && ro.k !== g.ind + "-" + g.st) {
    ro.k = g.ind + "-" + g.st;
    const w = g.win;
    ro.innerHTML = w.s < 0 ? `<h2>${T("Taş bitti, el berabere", "Keine Steine mehr, unentschieden")}</h2><button data-a="deal">${T("Yeni el", "Neue Runde")}</button>` : `<h2>${esc(nm(g.seats[w.s]))} ${T("bitirdi!", "ist fertig!")}</h2><p>${w.two ? T("Çiftten bitti. ", "Mit Paaren. ") : ""}${w.j ? T("Okey atarak bitti. ", "Mit Okey beendet. ") : ""}${T("Rakipler ", "Gegner ")}-${w.p}</p><div class="grp">${w.g.map((q) => `<div>${q.map((i) => tile(i, g.ok)).join("")}</div>`).join("")}</div><p>${g.seats.map((s, i) => esc(nm(s)) + " " + g.sc[i]).join(" · ")}</p><button data-a="deal">${g.sc.some((x) => x <= 0) ? T("Sonucu gör", "Ergebnis") : T("Yeni el", "Neue Runde")}</button>`;
  }
  if (S.ph !== "round") ro.k = "";
}
{
  let move = function(i, s) {
    const a = rk.indexOf(i);
    if (a < 0) return;
    const o = rk[s];
    rk[s] = i;
    rk[a] = o === i ? i : o != null ? o : null;
  };
  let d = null;
  const over = (e) => {
    const x = document.elementFromPoint(e.clientX, e.clientY);
    return x && { s: x.closest(".sl"), d: x.closest('[data-ds="0"]'), f: x.closest("[data-fin]") };
  };
  app.addEventListener("pointerdown", (e) => {
    const t = e.target.closest(".rack .t");
    if (t) {
      e.preventDefault();
      d = { i: +t.dataset.t, x: e.clientX, y: e.clientY, el: t, id: e.pointerId };
      return;
    }
    if (scr.startsWith("okey")) {
      if (e.target.closest("[data-pl]")) take(false);
      else if (e.target.closest('[data-ds="3"]')) take(true);
      else if (e.target.closest('[data-ds="0"]') && sel !== null) drop("drop");
      else if (e.target.closest("[data-fin]") && sel !== null) drop("fin");
      else {
        const s = e.target.closest(".sl");
        if (s && sel !== null) {
          move(sel, +s.dataset.s);
          sel = null;
          rack();
        }
      }
    }
  });
  addEventListener("pointermove", (e) => {
    if (!d || d.id !== e.pointerId) return;
    if (!d.g && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) {
      d.g = d.el.cloneNode(true);
      d.g.classList.add("fly");
      document.body.append(d.g);
      d.el.style.opacity = 0.25;
    }
    if (d.g) {
      d.g.style.left = e.clientX - 19 + "px";
      d.g.style.top = e.clientY - 42 + "px";
    }
  });
  const end = (e) => {
    if (!d || d.id !== e.pointerId) return;
    const q = d;
    d = null;
    if (!q.g) {
      sel = sel === q.i ? null : q.i;
      rack();
      return;
    }
    q.g.remove();
    if (q.el.isConnected) q.el.style.opacity = "";
    const o = e.type === "pointerup" && over(e);
    if (!o) return;
    if (o.s) {
      move(q.i, +o.s.dataset.s);
      sel = null;
      rack();
    } else if (o.d) drop("drop", q.i);
    else if (o.f) drop("fin", q.i);
  };
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
}
const vh = () => document.documentElement.style.setProperty("--vh", ((visualViewport == null ? void 0 : visualViewport.height) || innerHeight) + "px");
vh();
visualViewport == null ? void 0 : visualViewport.addEventListener("resize", () => {
  vh();
  scrollTo(0, 0);
});
addEventListener("resize", vh);
document.documentElement.lang = lang;
ui(true);
