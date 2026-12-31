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
const devH = () => {
  const w = innerWidth, h = visualViewport && !document.body.classList.contains("kb") ? visualViewport.height : innerHeight, p = h > w;
  return Math.max(600, Math.min(1400, Math.round(1e3 * (p ? (h - 236) / (w - 16) : (h - 66) / (w - 268)) / 20) * 20));
};
function leave() {
  if (!net) return;
  const q = net;
  q.send("p-" + me, { bye: 1 });
  setTimeout(() => q.end(), 400);
  net = null;
  S = null;
  code = "";
  pend = [];
  lastSeen = {};
  offH = "";
  off = -1e15;
  lost = false;
  self.INROOM = false;
  history.replaceState(null, "", location.pathname + location.search);
  ui(true);
}
const cleanC = (v) => String(v).toLocaleUpperCase("en").replace(/[^A-Z]/g, "").slice(0, 4);
let lost = false;
function enter(c, mk) {
  if (net) {
    net.send("p-" + me, { bye: 1 });
    const q = net;
    setTimeout(() => q.end(), 400);
  }
  lost = false;
  self.INROOM = true;
  lastSeen = {};
  offH = "";
  off = -1e15;
  code = c;
  creator = mk;
  joinAt = Date.now();
  S = null;
  pend = [];
  history.replaceState(null, "", "#" + c);
  open1();
  awake();
  if (mk) {
    store("oda", c);
    fresh();
  }
  ui(true);
}
function open1() {
  const my = net = Net(code, me, (...a) => {
    if (net === my) hear(...a);
  });
}
function renew() {
  const q = net;
  open1();
  q.end();
}
let wl = null;
const awake = () => {
  var _a2;
  try {
    if (!document.hidden && self.INROOM && (!wl || wl.released)) (_a2 = navigator.wakeLock) == null ? void 0 : _a2.request("screen").then((w) => wl = w).catch(() => {
    });
  } catch {
  }
};
let hid = 0;
function fresh() {
  S = { born: Date.now(), ep: 1, v: 1, host: me, own: me, pl: [], ack: {}, game: null, ph: "menu", o: { draw: { r: 3, t: 80, own: "" }, chain: { t: 90, n: 3, th: true }, okey: { team: true }, biber: { b: 0 } }, cw: {}, seats: [null, null, null, null] };
  addP({ id: me, n: name, l: lang, h: devH() });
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
  if (d.h >= 600 && d.h <= 1400 && p.h !== d.h) {
    p.h = d.h | 0;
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
  } else if (k.startsWith("p-") && d.bye) {
    lastSeen[f] = 1;
    if (S && S.host === f) lastS = Math.min(lastS, Date.now() - 7400);
    if (host()) {
      const p = P(f);
      if (p) {
        if (S.ph === "menu" || S.ph === "set") {
          S.pl = S.pl.filter((q) => q.id !== f);
          S.seats = S.seats.map((q) => q === f ? null : q);
        } else p.on = false;
        dirty = true;
        flush();
      }
    }
  } else if (k.startsWith("p-")) {
    lastSeen[f] = Date.now();
    if (host() && d.n) {
      addP({ id: f, n: d.n, l: d.l, h: d.h });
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
  net.send("p-" + me, { n: name, l: lang, h: devH(), a: host() ? void 0 : pend.slice(0, 20), need: needs() });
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
  if (!S && !lost && n - joinAt > 7e3 && net.up) {
    if (store("oda") === code) {
      fresh();
      ui(true);
    } else {
      lost = true;
      ui(true);
    }
  }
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
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    hid = Date.now();
    return;
  }
  lastS = Date.now();
  awake();
  if (net && hid && Date.now() - hid > 6e3) {
    renew();
    if (!S) joinAt = Date.now();
  }
  hid = 0;
  beat();
});
const onl = () => S.pl.filter((p) => p.on).map((p) => p.id), pick = (a) => a[Math.random() * a.length | 0], mix = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.random() * (i + 1) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const boss = () => {
  var _a2;
  return ((_a2 = P(S.own)) == null ? void 0 : _a2.on) ? S.own : S.host;
};
function act(id, t, d) {
  d = d || {};
  const g = S.g;
  if (t === "game" && S.ph === "menu" && ["draw", "chain", "okey", "biber", "bilet"].includes(d.g)) {
    S.game = d.g;
    S.ph = d.g === "bilet" ? "bilet" : "set";
  } else if (t === "menu") {
    S.game = null;
    S.ph = "menu";
    S.g = null;
    S.end = 0;
  } else if (t === "opt" && S.ph === "set") {
    const o = S.o[S.game];
    if (d.k === "own") o.own = String(d.v).slice(0, 4e3);
    else if (d.k === "team") o.team = !!d.v;
    else if (d.k === "th") o.th = !!d.v;
    else if (d.k === "c") {
      const L = CATS[S.game];
      if (!L || id !== boss()) return;
      let c = (o.c || []).slice();
      if (!d.v) c = [];
      else if (L.some((q) => q.k === d.v)) c = c.includes(d.v) ? c.filter((k) => k !== d.v) : [...c, d.v];
      o.c = c.length === L.length ? [] : c;
    } else if (d.k === "b" && d.v >= 0 && d.v <= 5) o.b = d.v | 0;
    else if (["r", "t", "n"].includes(d.k) && d.v > 0 && d.v <= 300) o[d.k] = d.v | 0;
  } else if (t === "seat" && S.game === "okey" && S.ph === "set" && d.i >= 0 && d.i < 4) {
    if (!S.seats[d.i]) {
      S.seats = S.seats.map((q) => q === id ? null : q);
      S.seats[d.i] = id;
    } else if (S.seats[d.i] === id) S.seats[d.i] = null;
  } else if (t === "start" && S.ph === "set") {
    if (S.game === "draw" && onl().length > 1) startDraw();
    if (S.game === "chain" && onl().length > 1) startChain();
    if (S.game === "okey") startOkey();
    if (S.game === "biber") startBiber();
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
  else if (S.game === "biber" && g) {
    if (t === "bn" && S.ph === "bend") startBiber();
    else if (S.ph === "bib") bibAct(id, t, d);
  }
}
function tick() {
  const g0 = S.g, on = (i) => {
    var _a2;
    return (_a2 = P(i)) == null ? void 0 : _a2.on;
  };
  if (S.game === "biber") {
    if (S.ph === "bib") bibTick();
    return;
  }
  if (S.game === "draw" && g0) {
    if (S.ph === "pick" && !on(g0.dr)) {
      nextTurn();
      dirty = true;
      return;
    }
    if (S.ph === "draw") {
      const o = onl().filter((i) => i !== g0.dr);
      if (!on(g0.dr) || o.length && o.every((i) => g0.got[i])) {
        endTurn();
        dirty = true;
        return;
      }
    }
  }
  if (S.game === "chain" && S.ph === "work" && g0.ord.some(on) && Object.keys(g0.sub).length && g0.ord.every((i) => g0.sub[i] || !on(i))) {
    closeStep();
    dirty = true;
    return;
  }
  if (!S.end || Date.now() < S.end) {
    if (S.game === "okey" && S.ph === "play") okBot();
    return;
  }
  if (S.game === "draw") {
    if (S.ph === "pick") setWord(0);
    else if (S.ph === "draw") endTurn();
    else if (S.ph === "show") nextTurn();
  } else if (S.game === "chain" && S.ph === "work") closeStep();
  else if (S.game === "chain" && S.ph === "album") nextPage();
  else if (S.game === "okey" && S.ph === "play") okAuto();
  dirty = true;
}
let used = [];
const words = () => {
  const o = parseWords(S.o.draw.own || "");
  return o.length >= 4 ? o : [...poolOf("draw", S.o.draw.c), ...o];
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
      for (const i of onl()) if (!g.ord.includes(i)) g.ord.push(i);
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
  Object.assign(g, { dr: g.ord[g.i], ch, w: null, got: {}, tid: rid(), log: [] });
  S.ph = "pick";
  S.end = Date.now() + 15e3;
}
function setWord(i) {
  var _a2;
  const g = S.g;
  g.w = g.ch[i];
  g.H = ((_a2 = P(g.dr)) == null ? void 0 : _a2.h) || 750;
  S.ph = "draw";
  S.end = Date.now() + S.o.draw.t * 1e3;
  g.log = [{ k: "sys", a: "start", n: g.dr }];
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
  g.log[g.log.length - 1].i = g.lc = (g.lc || 0) + 1;
  if (g.log.length > 40) g.log.shift();
  if (onl().filter((i) => i !== g.dr).every((i) => g.got[i])) endTurn();
}
function endTurn() {
  S.ph = "show";
  S.end = Date.now() + 6e3;
}
let fused = [];
const figs = (n) => {
  const pool = poolOf("chain", S.o.chain.c).map((w) => [w.t[0], w.d[0]]);
  let l = mix(pool.filter((q) => !fused.includes(q[0])));
  if (l.length < n) {
    fused = [];
    l = mix(pool);
  }
  while (l.length < n) l = l.concat(mix(pool));
  l = l.slice(0, n);
  fused.push(...l.map((q) => q[0]));
  return l;
};
const PART = (n, i) => ({ 2: [["Baş ve gövde", "Kopf und Körper"], ["Bacaklar", "Beine"]], 3: [["Baş", "Kopf"], ["Gövde ve kollar", "Körper und Arme"], ["Bacaklar", "Beine"]], 4: [["Baş", "Kopf"], ["Gövde ve kollar", "Körper und Arme"], ["Bacaklar", "Beine"], ["Ayaklar", "Füße"]], 5: [["Baş", "Kopf"], ["Omuz ve kollar", "Schultern und Arme"], ["Karın", "Bauch"], ["Bacaklar", "Beine"], ["Ayaklar", "Füße"]], 6: [["Şapka ve saç", "Hut und Haare"], ["Yüz", "Gesicht"], ["Omuz ve kollar", "Schultern und Arme"], ["Karın", "Bauch"], ["Bacaklar", "Beine"], ["Ayaklar", "Füße"]] })[n][i];
const TH = (c) => c.t ? T(c.t[0], c.t[1]) : "";
function startChain() {
  const ord = mix(onl()), fg = S.o.chain.th === false ? [] : figs(ord.length);
  S.g = { id: rid(), ord, n: Math.max(2, Math.min(6, S.o.chain.n)), st: 0, ch: ord.map((o, i) => ({ o, p: [], t: fg[i] || null })), sub: {} };
  S.ph = "work";
  S.end = Date.now() + S.o.chain.t * 1e3;
}
const mine = (g, id) => {
  const N = g.ord.length, i = g.ord.indexOf(id);
  return i < 0 ? -1 : ((i - g.st) % N + N) % N;
};
function putPage(id, d) {
  const g = S.g, c = mine(g, id);
  if (c < 0 || g.sub[id]) return;
  g.sub[id] = 1;
  g.ch[c].p[g.st] = { b: id, f: String(d.f || "").slice(0, 40) };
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
    if (!g.sub[i]) g.ch[mine(g, i)].p[g.st] = { b: i, f: "" };
  });
  g.gr = 0;
  g.sub = {};
  g.st++;
  if (g.st >= g.n) {
    S.ph = "album";
    g.ac = 0;
    g.ap = 1;
    S.end = Date.now() + 8e3;
  } else S.end = Date.now() + S.o.chain.t * 1e3;
}
function nextPage() {
  const g = S.g;
  if (g.ap <= g.n) {
    g.ap++;
    S.end = g.ap <= g.n ? Date.now() + 6500 : 0;
  } else if (g.ac < g.ch.length - 1) {
    g.ac++;
    g.ap = 1;
    S.end = Date.now() + 6500;
  } else {
    S.ph = "over";
    S.end = 0;
  }
}
function startBiber() {
  const ids = mix(onl()).slice(0, 10);
  for (let i = 1; i <= (S.o.biber.b || 0) && ids.length < 10; i++) ids.push("bot" + i);
  if (ids.length < 2) return;
  S.cw = S.cw || {};
  S.g = Biber.start(ids);
  S.g.id = rid();
  S.ph = "bib";
  bibNext();
}
function bibNext() {
  const g = S.g, n = Date.now();
  dirty = true;
  if (g.win) {
    S.cw[g.win] = (S.cw[g.win] || 0) + 1;
    S.ph = "bend";
    S.end = 0;
    return;
  }
  S.end = n + 35e3;
  g.bt = n + 1300 + Math.random() * 900;
}
function bibAct(id, t, d) {
  const g = S.g;
  if (!g.ord.includes(id)) return;
  if (t === "bc") {
    Biber.call(g, id);
    return;
  }
  if (t === "bx") {
    if (Biber.grab(g, id) && g.win) bibNext();
    return;
  }
  if (t === "bp" ? Biber.play(g, id, d.i, d.c, d.q) : t === "bd" ? Biber.draw(g, id) : t === "br" && Biber.roul(g, id, d.c)) bibNext();
}
function bibTick() {
  var _a2;
  const g = S.g, n = Date.now(), p = Biber.who(g), bot = (q) => String(q).startsWith("bot");
  if (g.one && !g.one.ok && !g.one.s) {
    g.one.s = 1;
    g.one.at = n + (bot(g.one.p) ? 700 + Math.random() * 1500 : 3200 + Math.random() * 2500);
    dirty = true;
  }
  if (g.one && !g.one.ok && n > g.one.at) {
    const o = g.one.p;
    if (bot(o) && Math.random() < 0.8) Biber.call(g, o);
    else {
      const c = Biber.live(g).filter((q) => q !== o && bot(q));
      if (c.length && Math.random() < 0.5) Biber.grab(g, pick(c));
      else g.one.at = 1e15;
    }
    dirty = true;
    if (g.win) {
      bibNext();
      return;
    }
  }
  if (n > S.end || n > g.bt && (bot(p) || !((_a2 = P(p)) == null ? void 0 : _a2.on) && n > g.bt + 6e3)) {
    if (!Biber.auto(g, p) && !Biber.draw(g, p)) {
      g.must = null;
      g.rou = 0;
    }
    bibNext();
  }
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
  if (!bd || scr.indexOf("draw:" + ((_a2 = S.g) == null ? void 0 : _a2.tid)) !== 0 || S.g.dr === me || rx.k.split(":")[0] !== S.g.tid) return;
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
  if (typeof k !== "string" || !blobs[k] || Date.now() - (asked[k] || 0) < 1500 + blobs[k].length / 6e3 * 70) return;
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
  if (S.ph === "over") g.ch.forEach((c) => c.p.forEach((p) => {
    if ((p == null ? void 0 : p.f) && !blobs[p.f]) r.push(p.f);
  }));
  if (S.ph === "album") g.ch.slice(g.ac, g.ac + 2).forEach((c) => c.p.forEach((p) => {
    if ((p == null ? void 0 : p.f) && !blobs[p.f]) r.push(p.f);
  }));
  return r.slice(0, 3);
}
function pack(ops) {
  let s = JSON.stringify(ops);
  for (let k = 0; k < 6 && s.length > 33e4; k++) {
    ops = ops.map((o) => o.e === "p" && o.p.length > 8 ? { ...o, p: o.p.filter((_, i) => (i >> 1) % 2 === 0 || i >= o.p.length - 2) } : o);
    s = JSON.stringify(ops);
  }
  return s.length < 35e4 ? s : "[]";
}
const opsOf = (f) => {
  try {
    return f && blobs[f] ? JSON.parse(blobs[f]) : [];
  } catch {
    return [];
  }
};
function replay(cv, ops) {
  const b = new Board(cv, 750), fl = [];
  for (const o of ops) if (o.e === "p" && o.p.length > 8) for (let i = 0; i < o.p.length; i += 8) fl.push({ ...o, p: o.p.slice(i, i + 8) });
  else fl.push(o);
  const t0 = Date.now(), D = Math.min(3200, 500 + fl.length * 14);
  let k = 0;
  const f = () => {
    if (!cv.isConnected) return;
    const q = Math.ceil(fl.length * Math.min(1, (Date.now() - t0) / D));
    while (k < q) b.add(fl[k++]);
    if (k < fl.length) requestAnimationFrame(f);
  };
  f();
}
function paint() {
  document.querySelectorAll("canvas[data-f]").forEach((c) => {
    if (c.dn || !blobs[c.dataset.f]) return;
    c.dn = 1;
    replay(c, opsOf(c.dataset.f));
  });
  document.querySelectorAll("canvas[data-w]").forEach((c) => {
    const p = S.g.ch[+c.dataset.w].p;
    c.t0 = c.t0 || Date.now();
    const mis = p.some((q) => q.f && !blobs[q.f]);
    if (c.dn || mis && (c.pt || Date.now() - c.t0 < 8e3)) return;
    if (mis) c.pt = 1;
    else c.dn = 1;
    c.width = 1e3;
    c.height = 750 * p.length;
    const x = c.getContext("2d");
    p.forEach((q, i) => {
      const t = document.createElement("canvas");
      new Board(t, 750).load(opsOf(q.f));
      x.drawImage(t, 0, i * 750);
    });
  });
  const st = $("strip");
  if (st && !st.dn && blobs[st.dataset.s]) {
    st.dn = 1;
    const t = document.createElement("canvas");
    new Board(t, 750).load(opsOf(st.dataset.s));
    st.getContext("2d").drawImage(t, 0, 650, 1e3, 100, 0, 0, 1e3, 100);
  }
}
const save = async (i) => {
  var _a2;
  const c = document.querySelector(`canvas[data-w="${i}"]`);
  if (!c) return;
  const b = await new Promise((q) => c.toBlob(q, "image/png")), f = new File([b], "kritzel-kahve.png", { type: "image/png" });
  try {
    if ((_a2 = navigator.canShare) == null ? void 0 : _a2.call(navigator, { files: [f] })) {
      await navigator.share({ files: [f] });
      return;
    }
  } catch {
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = f.name;
  a.click();
};
let snd = null;
function buzz() {
  var _a2;
  try {
    (_a2 = navigator.vibrate) == null ? void 0 : _a2.call(navigator, [60, 40, 120]);
  } catch {
  }
  try {
    const l = document.createElement("label"), i = document.createElement("input");
    i.type = "checkbox";
    i.setAttribute("switch", "");
    l.style.cssText = "position:fixed;left:-99px";
    l.append(i);
    document.body.append(l);
    l.click();
    setTimeout(() => l.remove(), 300);
  } catch {
  }
  try {
    snd = snd || new (window.AudioContext || window.webkitAudioContext)();
    snd.resume();
    [660, 880].forEach((f, k) => {
      const o = snd.createOscillator(), g = snd.createGain(), t = snd.currentTime + k * 0.11;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
      o.connect(g);
      g.connect(snd.destination);
      o.start(t);
      o.stop(t + 0.17);
    });
  } catch {
  }
  app.classList.remove("yes");
  void app.offsetWidth;
  app.classList.add("yes");
}
const ART = {
  hero: '<svg viewBox="0 0 130 120" aria-hidden="true"><g transform="rotate(-10 60 70)"><rect x="20" y="42" width="66" height="54" rx="20" fill="#fff"/><path d="M84 54c20-5 22 26-1 25" fill="none" stroke="#fff" stroke-width="8"/><path d="M30 68q8 13 16 0t16 0 15-1" fill="none" stroke="#f2415a" stroke-width="5" stroke-linecap="round"/><ellipse cx="53" cy="46" rx="29" ry="7" fill="#4b2430"/></g><g transform="translate(88 40) rotate(34)"><rect x="-7" y="-40" width="14" height="42" rx="4" fill="#ffc14d"/><path d="M-7 2h14L0 18z" fill="#ffe2c2"/><rect x="-7" y="-46" width="14" height="9" rx="4" fill="#23d5ec"/></g><g fill="#fff" opacity=".85"><circle cx="22" cy="24" r="3"/><circle cx="112" cy="92" r="3.500"/><circle cx="40" cy="12" r="2"/></g></svg>',
  biber: self.biberArt,
  draw: '<svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="176" cy="26" r="60" fill="#39d0e6" opacity=".2"/><g transform="rotate(-5 110 66)"><rect x="42" y="24" width="136" height="88" rx="12" fill="#0a2747" opacity=".45"/><rect x="42" y="18" width="136" height="88" rx="12" fill="#fff"/><path d="M58 88q18-52 38-26t30-14 34-10" fill="none" stroke="#f2415a" stroke-width="8" stroke-linecap="round"/><circle cx="74" cy="42" r="10" fill="#ffc14d"/><path d="M128 88q10-16 20 0z" fill="#1f9fb8"/></g><g transform="translate(166 44) rotate(38)"><rect x="-7" y="-46" width="14" height="46" rx="4" fill="#ffc14d"/><path d="M-7 0h14L0 17z" fill="#ffe2c2"/><path d="M-2.600 10.500h5.200L0 17z" fill="#f2415a"/><rect x="-7" y="-52" width="14" height="10" rx="4" fill="#f2415a"/></g></svg>',
  chain: '<svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="40" cy="110" r="64" fill="#ff8aa6" opacity=".2"/><g stroke-linecap="round" stroke-linejoin="round"><path d="M68 10l84-4v38H68z" fill="#fff"/><path d="M68 44h84l6 40-90-2z" fill="#e9e6f5"/><path d="M68 82l90 2-6 40-84-4z" fill="#fff"/><path d="M68 44h84M68 82l90 2" stroke="#f2415a" stroke-width="2.500" stroke-dasharray="6 5"/><circle cx="110" cy="26" r="14" fill="#ffc14d"/><path d="M98 14l-5-9M122 14l5-9" stroke="#10142b" stroke-width="4"/><circle cx="105" cy="25" r="2.400" fill="#10142b"/><circle cx="116" cy="25" r="2.400" fill="#10142b"/><path d="M96 46h29l7 36H90z" fill="#1f9fb8"/><path d="M95 52L76 68M127 52l20 14" stroke="#1f9fb8" stroke-width="7"/><path d="M99 84l-4 30M122 84l5 30" stroke="#7b45c9" stroke-width="11"/><path d="M95 114h-12M127 114h12" stroke="#10142b" stroke-width="7"/></g></svg>',
  bilet: '<svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="176" cy="24" r="13" fill="#ffe3b0"/><path d="M0 104q56-26 112-10t108-8v44H0z" fill="#17143f"/><g fill="none" stroke-linecap="round"><path d="M110 58L84 118M110 58l26 60" stroke="#fff" stroke-width="6"/><circle cx="110" cy="58" r="44" stroke="#ff3d8b" stroke-width="5"/><circle cx="110" cy="58" r="25" stroke="#23d5ec" stroke-width="3.500"/><path d="M110 58L154.0 58.0" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L145.6 83.9" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L123.6 99.8" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L96.4 99.8" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L74.4 83.9" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L66.0 58.0" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L74.4 32.1" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L96.4 16.2" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L123.6 16.2" stroke="#fff" stroke-width="1.600" opacity=".7"/><path d="M110 58L145.6 32.1" stroke="#fff" stroke-width="1.600" opacity=".7"/></g><circle cx="154.0" cy="58.0" r="6.500" fill="#ffc14d"/><circle cx="145.6" cy="83.9" r="6.500" fill="#ff5a3c"/><circle cx="123.6" cy="99.8" r="6.500" fill="#35e08a"/><circle cx="96.4" cy="99.8" r="6.500" fill="#23d5ec"/><circle cx="74.4" cy="83.9" r="6.500" fill="#a65bff"/><circle cx="66.0" cy="58.0" r="6.500" fill="#ffc14d"/><circle cx="74.4" cy="32.1" r="6.500" fill="#ff5a3c"/><circle cx="96.4" cy="16.2" r="6.500" fill="#35e08a"/><circle cx="123.6" cy="16.2" r="6.500" fill="#23d5ec"/><circle cx="145.6" cy="32.1" r="6.500" fill="#a65bff"/><circle cx="110" cy="58" r="7" fill="#fff"/><g fill="#ffc14d"><path d="M22 118V98l17-14 17 14v20z"/></g><path d="M18 99l21-17 21 17z" fill="#ff3d8b"/><path d="M168 118V96h30v22z" fill="#23d5ec"/><path d="M162 97l21-14 21 14z" fill="#ff5a3c"/></svg>',
  okey: '<svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><ellipse cx="110" cy="62" rx="120" ry="70" fill="#1fa77c" opacity=".35"/><g transform="translate(46 58) rotate(-9)"><rect x="-20" y="-27" width="40" height="56" rx="8" fill="#9aa0b8"/><rect x="-20" y="-29" width="40" height="55" rx="8" fill="#fff"/><text y="5" font-size="27" fill="#e02a3c" font-family="Outfit,sans-serif" font-weight="800" text-anchor="middle">7</text><circle cy="16" r="3.6" fill="none" stroke="#e02a3c" stroke-width="2"/></g><g transform="translate(89 50) rotate(-3)"><rect x="-20" y="-27" width="40" height="56" rx="8" fill="#9aa0b8"/><rect x="-20" y="-29" width="40" height="55" rx="8" fill="#fff"/><text y="5" font-size="27" fill="#e02a3c" font-family="Outfit,sans-serif" font-weight="800" text-anchor="middle">8</text><circle cy="16" r="3.6" fill="none" stroke="#e02a3c" stroke-width="2"/></g><g transform="translate(132 50) rotate(3)"><rect x="-20" y="-27" width="40" height="56" rx="8" fill="#9aa0b8"/><rect x="-20" y="-29" width="40" height="55" rx="8" fill="#fff"/><text y="5" font-size="27" fill="#e02a3c" font-family="Outfit,sans-serif" font-weight="800" text-anchor="middle">9</text><circle cy="16" r="3.6" fill="none" stroke="#e02a3c" stroke-width="2"/></g><g transform="translate(175 58) rotate(9)"><rect x="-20" y="-27" width="40" height="56" rx="8" fill="#9aa0b8"/><rect x="-20" y="-29" width="40" height="55" rx="8" fill="#fff"/><text y="5" font-size="27" fill="#e02a3c" font-family="Outfit,sans-serif" font-weight="800" text-anchor="middle">10</text><circle cy="16" r="3.6" fill="none" stroke="#e02a3c" stroke-width="2"/></g><path d="M14 96h192l8 14H6z" fill="#7a4d39"/><rect x="4" y="108" width="212" height="12" rx="6" fill="#4a2a1e"/></svg>'
};
const G = (k) => ({ draw: [T("Çiz ve Bil", "Malen und Raten"), T("Biri çizer, diğerleri Türkçe ya da Almanca tahmin eder.", "Einer malt, die anderen raten auf Türkisch oder Deutsch.")], chain: [T("Katlanan Kâğıt", "Faltpapier"), T("Konuyu ve sana düşen parçayı çiz: baş, gövde ya da bacaklar. Sonunda hepsi birleşir.", "Male deinen Teil der Figur: Kopf, Körper oder Beine. Am Ende wird ein Bild daraus.")], bilet: ["Biletsizler", T("3 boyutlu lunaparkta saklambaç. Kalabalığa karış, yakalanma.", "3D-Versteckspiel im Freizeitpark. Misch dich unter die Leute.")], biber: [T("Acı Biber", "Scharfe Chili"), T("Acımasız kart oyunu. Artı kartları üst üste biner, 25 kartta elenirsin.", "Gnadenloses Kartenspiel. Ziehkarten stapeln sich, bei 25 Karten bist du raus.")], okey: ["Okey", T("4 kişilik masa, istersen eşli. Boş yere bot oturur.", "Tisch für 4, auch im Team. Bots füllen freie Plätze.")] })[k];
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
  const key = !net ? "home" : !S ? "wait" : S.ph === "menu" ? "menu" : S.ph === "bilet" ? "bilet" : S.ph === "set" ? "set:" + S.game : S.game === "draw" ? S.ph === "over" ? "over" : "draw:" + S.g.tid + ":" + (S.ph === "pick" ? "p" : "d") : S.game === "chain" ? S.ph === "work" ? "work:" + S.g.id + S.g.st + (S.g.sub[me] || mine(S.g, me) < 0 ? "w" : "") : S.ph === "album" ? "album:" + S.g.id : "cover" : S.game === "okey" ? S.ph === "play" || S.ph === "round" ? "okey" : "okover" : S.game === "biber" ? S.ph === "bib" ? "bib:" + S.g.id : "bend" : "";
  const nw = key + lang !== scr || force === true;
  if (nw) {
    scr = key + lang;
    app.scrollTop = 0;
    const wk = key.startsWith("work") && !key.endsWith("w"), dw = key.startsWith("draw");
    app.className = dw || wk ? "fix" : key === "okey" ? "oky" : key.startsWith("bib") ? "bbr" : key === "bilet" ? "bil" : "";
    document.body.classList.toggle("full", wk || dw && S.g.dr === me);
    document.body.classList.toggle("inbil", key === "bilet");
    bd = null;
    VIEW[key.split(":")[0]]();
  }
  const up = UPD[key.split(":")[0]];
  if (up) up(nw);
  fit();
  $("room").textContent = net ? code : "";
  $("back").hidden = !net;
  $("back").textContent = !S || S.ph === "menu" ? T("Odadan çık", "Raum verlassen") : T("Oyunlar", "Spiele");
  $("ttl").textContent = S && S.game ? G(S.game)[0] : "Kritzel Kahve";
}
const quit = () => {
  const b = $("back");
  if (!S || S.ph === "menu") {
    leave();
    return;
  }
  if (S.ph === "set" || b.sure) {
    b.sure = 0;
    go("menu");
    return;
  }
  b.sure = 1;
  toast(T("Oyun biter. Emin misin? Tekrar bas.", "Spiel beenden? Nochmal tippen."));
  setTimeout(() => b.sure = 0, 2500);
};
$("back").onclick = quit;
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
  else if (t === "quit") quit();
  else if (t === "save") save(a.dataset.i);
  else go(t, a.dataset.d ? JSON.parse(a.dataset.d) : {});
});
const BK = (m) => m ? `<button class="tl" data-a="quit" aria-label="${T("Çık", "Verlassen")}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>` : "";
const JOIN = () => `<form id="jf"><input id="jc" maxlength="4" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" placeholder="${T("Başka oda kodu", "Anderer Raumcode")}" aria-label="${T("Oda kodu", "Raumcode")}"><button disabled>${T("Odaya katıl", "Beitreten")}</button></form>`;
const joinUI = () => {
  const f = $("jf");
  if (!f) return;
  const b = f.querySelector("button");
  $("jc").oninput = () => b.disabled = cleanC($("jc").value).length < 4;
  f.onsubmit = (e) => {
    var _a2;
    e.preventDefault();
    const c = cleanC($("jc").value);
    if (c.length < 4) return;
    if (c === code && S) return toast(T("Zaten bu odadasın", "Du bist schon in diesem Raum"));
    (_a2 = document.activeElement) == null ? void 0 : _a2.blur();
    enter(c, false);
  };
};
const VIEW = {
  home() {
    const h = (location.hash.slice(1).toUpperCase().match(/^[A-Z]{4}$/) || [""])[0];
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>Kritzel Kahve</h1><p>${T("Türkçe ve Almanca aynı masada.", "Türkisch und Deutsch an einem Tisch.")}</p></div>${ART.hero}</div>${LG()}<label>${T("Adın", "Dein Name")}<input id="nn" maxlength="14" autocomplete="off" value="${esc(name)}"></label><label>${T("Oda kodu (davet edildiysen)", "Raumcode (wenn eingeladen)")}<input id="cc" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${h}"></label><button id="gg"></button></div><div class="col"><div class="games">${["draw", "chain", "okey", "biber", "bilet"].map((k, i) => `<div class="game g${i}">${ART[k]}<h2>${G(k)[0]}</h2><p>${G(k)[1]}</p></div>`).join("")}</div></div>`;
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
    app.innerHTML = lost ? `<div class="col nar"><h2>${T("Bu odada kimse yok", "In diesem Raum ist niemand")}: ${code}</h2><p>${T('Kodu kontrol et. Arkadaşının ekranında da "Katlanan Kâğıt" yazıyor mu bak, yazmıyorsa sayfayı yenilesin. Odayı kuran WhatsApp gibi başka bir uygulamadaysa oyuna dönsün, dönünce kendiliğinden girersin.', "Prüfe den Code. Steht bei deinen Freunden auch „Faltpapier“? Wenn nicht, bitte die Seite neu laden. Ist der Gastgeber gerade in einer anderen App, kommst du automatisch rein, sobald er zurück ist.")}</p>${JOIN()}<button class="alt" id="mk">${T("Bu kodla yeni oda aç", "Raum mit diesem Code öffnen")}</button></div>` : `<div class="col nar"><h2 id="wt"></h2>${JOIN()}</div>`;
    joinUI();
    if ($("mk")) $("mk").onclick = () => {
      fresh();
      ui(true);
    };
  },
  menu() {
    app.innerHTML = `<div class="col"><div class="row"><div class="code">${code}</div><button data-a="inv" class="no">${T("Davet et", "Einladen")}</button></div><p id="ns" class="sub"></p><div id="pp"></div>${JOIN()}<h2>${T("Hangisini oynuyoruz?", "Was spielen wir?")}</h2><div class="games">${["draw", "chain", "okey", "biber", "bilet"].map((k, i) => `<button class="game g${i}" data-a="game" data-d='{"g":"${k}"}'>${ART[k]}<h2>${G(k)[0]}</h2><span>${G(k)[1]}</span></button>`).join("")}</div>${LG()}</div>`;
    joinUI();
  },
  set() {
    const k = S.game, sel2 = (id, o, n) => `<select id="${id}">${o.map((v) => `<option value="${v}">${v} ${n}</option>`).join("")}</select>`;
    app.innerHTML = `<div class="col nar"><h2>${G(k)[0]}</h2><p>${G(k)[1]}</p>${k === "biber" ? `<label>${T("Bot sayısı", "Anzahl Bots")}${sel2("o-b", [0, 1, 2, 3, 4, 5], "")}</label>` : k === "draw" ? `<div class="row"><label>${T("Tur", "Runden")}${sel2("o-r", [1, 2, 3, 4, 5, 8], "")}</label><label>${T("Çizim süresi", "Malzeit")}${sel2("o-t", [50, 80, 120, 180], T("sn", "Sek."))}</label></div><div id="cts"></div><label>${T("Kendi kelimeleriniz (isteğe bağlı)", "Eigene Wörter (optional)")}<textarea id="o-own" rows="3" placeholder="çaydanlık = Teekanne&#10;harika|süper = toll|super"></textarea><span class="sub">${T("Her satıra: Türkçe = Almanca. En az 4 satır yazarsanız yalnız bunlar çıkar.", "Pro Zeile: Türkisch = Deutsch. Ab 4 Zeilen kommen nur diese dran.")}</span></label>` : k === "chain" ? `<div class="row"><label>${T("Kaç parça", "Wie viele Teile")}${sel2("o-n", [2, 3, 4, 5, 6], "")}</label><label>${T("Çizim süresi", "Malzeit")}${sel2("o-t", [45, 60, 90, 120, 180], T("sn", "Sek."))}</label></div><div class="seg"><button data-a="opt" data-d='{"k":"th","v":1}' id="th1">${T("Konu verilsin", "Mit Thema")}</button><button data-a="opt" data-d='{"k":"th","v":0}' id="th0">${T("Serbest", "Frei")}</button></div><p class="sub" id="thx"></p><div id="cts"></div>` : `<div class="seg"><button data-a="opt" data-d='{"k":"team","v":1}' id="tm1">${T("Eşli", "Im Team")}</button><button data-a="opt" data-d='{"k":"team","v":0}' id="tm0">${T("Tek tek", "Einzeln")}</button></div><p>${T("Bir yere dokunup otur. Aynı renktekiler eştir.", "Tippe auf einen Platz. Gleiche Farbe = ein Team.")}</p><div class="seats" id="seats"></div>`}<div id="pp"></div><p id="ns" class="sub"></p><button id="stt" data-a="start">${T("Başlat", "Starten")}</button>${k === "biber" ? biberRules() : ""}</div>`;
    for (const q of ["r", "t", "n", "b"]) if ($("o-" + q)) $("o-" + q).onchange = (e) => go("opt", { k: q, v: +e.target.value });
    if ($("o-own")) {
      $("o-own").value = S.o.draw.own;
      $("o-own").onchange = (e) => go("opt", { k: "own", v: e.target.value });
    }
  },
  draw() {
    const g = S.g, m = g.dr === me, H = S.ph === "pick" ? 750 : g.H || 750;
    app.innerHTML = `<div class="bar">${BK(m)}<span class="clk" id="ck"></span><div class="wd" id="wd"></div></div>${m ? "" : '<div class="scr" id="sc"></div>'}<div class="play ${m ? "me" : ""}"><div class="cvb"><div class="cvw" data-r="${H / 1e3}"><canvas id="cv"></canvas><div class="ov" id="ov" hidden></div>${m ? '<div id="bub" aria-live="polite"></div>' : ""}</div></div>${m ? '<div class="tools" id="tl"></div>' : `<div class="side"><div class="log" id="lg"></div><form id="fm"><input id="gi" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="${T("Tahminin (Türkçe / Almanca)", "Dein Tipp (Türkisch / Deutsch)")}"><button>${T("Gönder", "Senden")}</button></form></div>`}</div>`;
    bd = new Board($("cv"), H);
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
        const v = $("gi").value.trim(), q = S.g;
        if (v) {
          if (S.ph === "draw" && !q.got[me] && check(q.w, v) === 2) buzz();
          go("say", { x: v });
        }
        $("gi").value = "";
      };
      $("fm").querySelector("button").onpointerdown = (e) => e.preventDefault();
      pump();
    }
  },
  over() {
    var _a2;
    const l = board0();
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>${esc(nm((_a2 = l[0]) == null ? void 0 : _a2[0]))}</h1><p>${T("kazandı!", "hat gewonnen!")}</p></div>${ART.hero}</div>${l.map(([i, s], q) => `<div class="page"><h3>${q + 1}. ${esc(nm(i))}: ${s} ${T("puan", "Punkte")}</h3></div>`).join("")}<button data-a="again">${T("Yeniden oyna", "Nochmal")}</button></div>`;
  },
  work() {
    const g = S.g, c = mine(g, me), f = g.id + "-" + c + "-" + g.st;
    if (c < 0 || g.sub[me]) {
      app.innerHTML = `<div class="col nar"><h2>${c < 0 ? T("Bu oyun bitince katılırsın.", "Du bist beim nächsten Spiel dabei.") : T("Gönderildi, diğerleri çiziyor.", "Abgeschickt, die anderen malen noch.")}</h2><p id="wq"></p><span class="clk" id="ck"></span></div>`;
      return;
    }
    const pr = g.st ? g.ch[c].p[g.st - 1] : null, L = T(...PART(g.n, g.st)), th = TH(g.ch[c]) || T("İstediğin yaratık", "Beliebiges Wesen"), last = g.st === g.n - 1;
    app.innerHTML = `<div class="bar">${BK(1)}<span class="clk" id="ck"></span><div class="task"><b>${th}: ${L} (${g.st + 1}/${g.n})</b><small>${last ? T("Son parça, resmi bitir.", "Letzter Teil, mach es fertig.") : T("Çizgilerin alt kenara değsin, devamını başkası çizecek.", "Zieh Linien bis zum unteren Rand, jemand malt dort weiter.")}</small></div><button id="sd">${T("Bitti", "Fertig")}</button></div><div class="play me"><div class="cvb"><div class="cvw ${last ? "" : "fold"}" data-r="${pr ? 0.85 : 0.75}">${pr ? `<canvas id="strip" width="1000" height="100" data-s="${esc(pr.f)}"></canvas>` : ""}<canvas id="cv" class="${pr ? "low" : ""}"></canvas><div id="say"><span>${T("Konu", "Thema")}</span><b>${th}</b><span>${T("Senin parçan", "Dein Teil")}</span><b>${L}</b></div></div></div><div class="tools" id="tl"></div></div>`;
    bd = new Board($("cv"), 750);
    tools($("tl"), bd, T, () => {
    });
    {
      const y = $("say"), k = () => {
        y.classList.add("out");
        setTimeout(() => y.remove(), 400);
      };
      setTimeout(k, 3500);
      $("cv").closest(".cvb").addEventListener("pointerdown", k, { once: true });
    }
    app.send = () => {
      if (app.sent === f) return;
      app.sent = f;
      blobPut(f, pack(bd.ops));
      go("page", { gid: g.id, s: g.st, f });
    };
    $("sd").onclick = app.send;
  },
  album() {
    app.innerHTML = '<div class="col nar"><h2 id="ah"></h2><div id="al" class="col"></div><button id="nx"></button></div>';
    $("nx").onclick = () => go("next", { k: S.g.ac * 100 + S.g.ap });
  },
  cover() {
    app.innerHTML = `<div class="col"><div class="hero"><h1>${T("Bugünün eserleri", "Die Kunstwerke von heute")}</h1>${ART.hero}</div><div class="wall">${S.g.ch.map((c, i) => `<div class="page"><b>${TH(c) || esc(nm(c.o))}</b><canvas data-w="${i}"></canvas><button class="alt" data-a="save" data-i="${i}">${T("Resmi kaydet", "Bild speichern")}</button></div>`).join("")}</div><button data-a="again">${T("Yeniden oyna", "Nochmal")}</button><button class="alt" data-a="menu">${T("Oyun seç", "Spiel wählen")}</button></div>`;
  },
  bilet() {
    app.innerHTML = "";
    const i = document.createElement("iframe");
    i.title = "Biletsizler";
    i.allow = "fullscreen; web-share; clipboard-write";
    i.src = (self.BILET || "../biletsizler/") + "?kahve=1&ad=" + encodeURIComponent(name) + "#" + code;
    i.onload = () => {
      try {
        i.contentWindow.focus();
        const d = i.contentDocument.documentElement.style, q = getComputedStyle($("saf"));
        d.setProperty("--sl", q.paddingLeft);
        d.setProperty("--sr", q.paddingRight);
        d.setProperty("--sb", q.paddingBottom);
      } catch {
      }
    };
    app.append(i);
  },
  okey() {
    okView();
  },
  bib() {
    biberView();
  },
  bend() {
    biberEnd();
  },
  okover() {
    const g = S.g, b = Math.max(...g.sc), w = g.seats.filter((_, i) => g.sc[i] === b).map(nm);
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>${esc(w.join(" & "))}</h1><p>${T("masayı aldı!", "gewinnt den Tisch!")}</p></div>${ART.hero}</div>${g.seats.map((s, i) => `<div class="page"><h3>${esc(nm(s))}: ${g.sc[i]}</h3></div>`).join("")}<button data-a="again">${T("Yeniden oyna", "Nochmal")}</button></div>`;
  }
};
const netTxt = () => net.up ? "" : net.slow ? T("Bağlanamadı, yeniden deniyor. İnternetini kontrol et.", "Keine Verbindung, neuer Versuch. Prüfe dein Internet.") : T("Bağlanıyor…", "Verbinde…");
const UPD = {
  wait() {
    if ($("wt")) $("wt").textContent = netTxt() || T("Oda aranıyor: ", "Raum wird gesucht: ") + code;
  },
  menu() {
    $("pp").innerHTML = ppl();
    $("ns").textContent = netTxt() || (S.pl.length < 2 ? T("Arkadaşların bu kodla girsin.", "Deine Freunde kommen mit diesem Code rein.") : "");
  },
  set() {
    const o = S.o[S.game] || {};
    for (const q of ["r", "t", "n", "b"]) if ($("o-" + q) && document.activeElement !== $("o-" + q)) $("o-" + q).value = o[q];
    if ($("o-own") && document.activeElement !== $("o-own")) $("o-own").value = o.own;
    $("pp").innerHTML = ppl();
    const n = S.pl.filter((p) => p.on).length, few = S.game !== "okey" && n + (S.game === "biber" ? o.b || 0 : 0) < 2;
    $("stt").disabled = few;
    $("ns").textContent = netTxt() || (few ? T("En az 2 kişi gerekiyor.", "Mindestens 2 Personen nötig.") : "");
    if ($("cts")) {
      const e = $("cts"), L = CATS[S.game], c = o.c || [], m = boss() === me, own = S.game === "draw" && parseWords(o.own || "").length >= 4, k = [lang, m, c, own, o.th, nm(boss())].join();
      if (e.k !== k) {
        e.k = k;
        e.hidden = S.game === "chain" && o.th === false;
        const cnt = poolOf(S.game, c).length, b = (v, t, on) => `<button type="button" ${m && !own ? "" : "disabled"} aria-pressed="${on}" data-a="opt" data-d='{"k":"c","v":"${v}"}'>${t}</button>`;
        e.innerHTML = `<b>${T("Kategoriler", "Kategorien")}</b><div class="cts">${b("", T("Hepsi", "Alle"), !c.length)}${L.map((q) => b(q.k, T(...q.n), c.includes(q.k))).join("")}</div><p class="sub">${own ? T("Kendi kelimeleriniz kullanılıyor, kategoriler kapalı.", "Eure eigenen Wörter sind aktiv, Kategorien sind aus.") : (m ? T("Bir ya da birkaç tane seç.", "Wähle eine oder mehrere.") : T("Kategorileri " + esc(nm(boss())) + " seçiyor.", esc(nm(boss())) + " wählt die Kategorien.")) + " " + cnt + (S.game === "draw" ? T(" kelime.", " Wörter.") : T(" konu.", " Themen."))}</p>`;
      }
    }
    if ($("th1")) {
      const t = o.th !== false;
      $("th1").className = t ? "on" : "";
      $("th0").className = t ? "" : "on";
      $("thx").textContent = (t ? T("Her kâğıdın bir konusu olur, mesela Korsan.", "Jedes Blatt hat ein Thema, zum Beispiel Pirat.") : T("Konu yok, aklına geleni çiz.", "Kein Thema, mal was du willst.")) + " " + T("Sırayla: ", "Reihenfolge: ") + Array.from({ length: o.n }, (_, i) => T(...PART(o.n, i))).join(", ") + ".";
    }
    if ($("seats")) {
      $("tm1").className = o.team ? "on" : "";
      $("tm0").className = o.team ? "" : "on";
      $("seats").innerHTML = [0, 1, 3, 2].map((i) => `<button data-a="seat" data-d='{"i":${i}}' class="${!o.team || i % 2 ? "tb" : "ta"}">${S.seats[i] ? av(S.seats[i]) + esc(nm(S.seats[i])) : T("Boş: otur", "Frei: setzen")}</button>`).join("");
    }
  },
  draw(nw) {
    const g = S.g, m = g.dr === me, sh = S.ph === "show", vis = m || sh || g.got[me];
    $("wd").innerHTML = g.w ? vis ? ["t", "d"].map((l) => `<span><i>${l === "t" ? "TR" : "DE"}</i>${esc(g.w[l].slice(0, 3).join(", "))}</span>`).join("") : `<span>${T("Bu ne? Türkçe ya da Almanca yaz.", "Was ist das? Schreib Türkisch oder Deutsch.")}</span>` : `<span>${esc(nm(g.dr))} ${T("seçiyor…", "wählt…")}</span>`;
    if ($("sc")) $("sc").innerHTML = `<span>${T("Tur", "Runde")} ${g.r}/${S.o.draw.r}</span>` + board0().map(([i, s]) => `<span class="${i === g.dr ? "d" : g.got[i] ? "k" : ""}">${esc(nm(i))} ${s}</span>`).join("");
    const bu = $("bub");
    if (bu) {
      if (nw) bu.n = g.lc || 0;
      for (const l of g.log) if (l.i > bu.n) {
        bu.n = l.i;
        const e = document.createElement("div");
        e.className = l.k === "ok" ? "ok" : l.k === "near" ? "near" : "";
        e.textContent = nm(l.n) + (l.k === "ok" ? T(" bildi!", " hat es!") : ": " + l.x);
        bu.append(e);
        while (bu.children.length > 5) bu.firstChild.remove();
        setTimeout(() => e.classList.add("out"), 6e3);
        setTimeout(() => e.remove(), 6700);
      }
    }
    const lg = $("lg");
    if (lg) {
      const bt = lg.scrollHeight - lg.scrollTop - lg.clientHeight < 40;
      lg.innerHTML = g.log.map((l) => l.k === "sys" ? `<div class="sys">${esc(nm(l.n))} ${T("çiziyor", "malt")}</div>` : l.k === "ok" ? `<div class="ok">${esc(nm(l.n))} ${T("bildi", "hat es erraten")}! +${l.p}</div>` : l.k === "near" && l.n === me ? `<div class="near">${esc(l.x)}: ${T("çok yaklaştın!", "ganz knapp!")}</div>` : `<div><b>${esc(nm(l.n))}:</b> ${l.k === "near" && !vis ? "…" : esc(l.x)}</div>`).join("");
      if (bt || nw) lg.scrollTop = 1e6;
    }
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
    $("ah").textContent = (TH(c) ? TH(c) + ": " : "") + T(nm(c.o) + " başlattı", "Angefangen von " + nm(c.o)) + " (" + (g.ac + 1) + "/" + g.ch.length + ")";
    const al = $("al");
    if (al.c !== g.ac) {
      al.c = g.ac;
      al.innerHTML = "";
    }
    while (al.children.length < g.ap) {
      const i = al.children.length, p = c.p[i], e = document.createElement("div");
      e.className = "page";
      e.innerHTML = i < g.n ? `<div class="row">${av(p.b).replace('class="av"', 'class="av no"')}<b>${esc(nm(p.b))}</b></div>${p.f ? `<canvas data-f="${esc(p.f)}"></canvas>` : `<p>${T("Çizim yok", "Kein Bild")}</p>`}` : `<h2>${T("Ve sonuç!", "Und das Ergebnis!")}</h2><canvas data-w="${g.ac}"></canvas><button class="alt" data-a="save" data-i="${g.ac}">${T("Resmi kaydet", "Bild speichern")}</button>`;
      al.append(e);
      setTimeout(() => e.scrollIntoView({ behavior: "smooth", block: "end" }), 60);
    }
    paint();
    $("nx").textContent = g.ap <= g.n ? T("Hızlı geç", "Weiter") : g.ac < g.ch.length - 1 ? T("Sıradaki resim", "Nächstes Bild") : T("Hepsini gör", "Alle ansehen");
  },
  cover() {
    paint();
  },
  okey(nw) {
    okUpd(nw);
  },
  bib(nw) {
    biberUpd(nw);
  }
};
setInterval(() => {
  if (S && S.game === "chain" && (S.ph === "album" || S.ph === "over")) paint();
  const c = $("ck");
  if (c && S) c.textContent = S.end ? left() : "";
  if (S && S.game === "chain" && S.ph === "work" && app.send && /^work/.test(scr) && $("sd") && S.end && hn() > S.end - 600) app.send();
  const q = $("okt");
  if (q && (S == null ? void 0 : S.ph) === "play") q.textContent = left();
}, 250);
let rk = [], rkKey = "", sel = null, okMsg = 0, NC = 13, okFin = null;
const TL = {};
const tile = (i, ok, x = "") => {
  const j = i >= 104, k = j ? ok : Okey.kind(i);
  return `<div class="t ${j ? "k4" : "k" + Okey.col(k)} ${Okey.isJ(i, ok) ? "jk" : ""} ${x}" data-t="${i}">${j ? "★" : Okey.num(k)}<i></i></div>`;
};
const seatMe = () => S.g.seats.indexOf(me);
const cols = () => innerWidth < 620 ? 11 : 13;
function okView() {
  const w = seatMe() >= 0;
  for (const k in TL) delete TL[k];
  rk = [];
  rkKey = "";
  NC = cols();
  app.innerHTML = `<div class="tab"><div class="felt" id="felt"></div>${w ? `<div class="rkw"><div class="okb"><button id="b1">${T("Seri diz", "Reihen")}</button><button id="b2">${T("Çift diz", "Paare")}</button></div><div class="rack" id="rack"><div class="led"></div><div class="led l2"></div><div id="ti"></div></div><div class="okb r"><button id="b3">${T("Göster", "Zeigen")}</button><button class="go" id="b5">${T("Bitir", "Fertig")}</button></div></div>` : `<p>${T("İzliyorsun", "Du schaust zu")}</p>`}</div><div class="ov" id="ro" hidden style="position:fixed;z-index:9"></div>`;
  if (!w) return;
  $("b1").onclick = () => arrange(false);
  $("b2").onclick = () => arrange(true);
  $("b3").onclick = () => go("show");
  $("b5").onclick = () => drop("fin", sel !== null && Okey.wins(S.g.hands[seatMe()].filter((x) => x !== sel), S.g.ok) ? sel : okFin);
  rackFit();
}
function drop(t, i = sel) {
  const g = S.g;
  if (g.turn !== seatMe() || g.step !== "drop") {
    sel = null;
    rack();
    return toast(g.turn === seatMe() ? T("Önce taş çek", "Zieh zuerst einen Stein") : T("Sıra sende değil", "Du bist nicht dran"));
  }
  if (i === null || i === void 0) return toast(T("Önce bir taş seç", "Wähle zuerst einen Stein"));
  if (t === "fin" && !Okey.wins(g.hands[seatMe()].filter((x) => x !== i), g.ok)) return toast(T("El henüz bitmiyor", "Noch nicht fertig"));
  sel = null;
  go(t, { t: i });
}
const take = (l) => {
  const g = S.g;
  if (S.ph !== "play" || g.turn !== seatMe()) return;
  if (g.step === "draw") go("draw", { l: l ? 1 : 0 });
  else toast(T("Taş çektin, şimdi bir taş at", "Schon gezogen, jetzt einen Stein ablegen"));
};
function arrange(two) {
  const g = S.g, h = g.hands[seatMe()], m = two ? Okey.pairs(h, g.ok).g.filter((p) => p[1] >= 0) : Okey.best(h, g.ok).g, r = Okey.ids(h, g.ok, m), k = (i) => Okey.isJ(i, g.ok) ? 99 : Okey.real(i, g.ok), rest = r.left.sort((a, b) => k(a) - k(b));
  const lay = (gap) => {
    const a = Array(NC * 2).fill(null);
    let p = 0;
    for (const q of [...r.g, rest]) {
      if (!q.length) continue;
      if (q !== rest && p < NC && p + q.length > NC) p = NC;
      if (q === rest && p < NC && p + q.length > NC && q.length <= NC) p = NC;
      if (p + q.length > NC * 2) return null;
      for (const x of q) a[p++] = x;
      if (gap && p !== NC) p++;
    }
    return a;
  };
  rk = lay(1) || lay(0) || [...r.g.flat(), ...rest, ...Array(NC * 2)].slice(0, NC * 2).map((x) => x === void 0 ? null : x);
  rack();
}
function rackFit() {
  const e = $("rack");
  if (!e) return;
  const w = e.clientWidth - 16, tw = w / NC, th = Math.min(tw * 1.38, innerHeight * 0.215), H = Math.round(th * 2 + 26);
  if (e.h !== H) {
    e.h = H;
    e.style.height = H + "px";
  }
  const f = Math.round(Math.min(tw * 0.62, th * 0.46));
  if (e.f !== f) {
    e.f = f;
    e.style.setProperty("--f", f + "px");
  }
  if (cols() !== NC) {
    const l = rk.filter((x) => x !== null);
    NC = cols();
    rk = Array(NC * 2).fill(null);
    l.forEach((x, i) => rk[i] = x);
    if (l.length) arrange(false);
  }
}
function rack() {
  const g = S.g, b = $("ti");
  if (!b) return;
  const on = {};
  rk.forEach((x, i) => {
    if (x === null || x === void 0) return;
    on[x] = 1;
    let e = TL[x];
    if (!e || !e.isConnected) {
      const d = document.createElement("div");
      d.innerHTML = tile(x, g.ok);
      e = TL[x] = d.firstChild;
      b.append(e);
    }
    const l = i % NC * 100 / NC + "%", t = (i / NC | 0) * 50 + "%";
    if (e.style.left !== l) e.style.left = l;
    if (e.style.top !== t) e.style.top = t;
    e.style.width = 100 / NC + "%";
    e.classList.toggle("sel", x === sel);
  });
  for (const x in TL) if (!on[x]) {
    TL[x].remove();
    delete TL[x];
  }
}
function move(i, s) {
  const a = rk.indexOf(i);
  if (a < 0 || s === a) return;
  rk[a] = null;
  if (rk[s] === null) {
    rk[s] = i;
    return;
  }
  const r0 = (s / NC | 0) * NC;
  let R = -1, L = -1;
  for (let k = s; k < r0 + NC; k++) if (rk[k] === null) {
    R = k;
    break;
  }
  for (let k = s; k >= r0; k--) if (rk[k] === null) {
    L = k;
    break;
  }
  if (R < 0 && L < 0) {
    rk[a] = rk[s];
    rk[s] = i;
    return;
  }
  if (R >= 0 && (L < 0 || R - s <= s - L)) {
    for (let k = R; k > s; k--) rk[k] = rk[k - 1];
  } else for (let k = L; k < s; k++) rk[k] = rk[k + 1];
  rk[s] = i;
}
function okUpd() {
  const g = S.g, m = seatMe(), b = m < 0 ? 0 : m, at = (q) => (b + q) % 4, my = g.turn === m && S.ph === "play";
  if (m >= 0) {
    const h = g.hands[m], key = S.born + ":" + g.ind + "-" + g.st + "-" + g.sc.join();
    if (rkKey !== key || rk.length !== NC * 2) {
      const fresh1 = rkKey.split("-").slice(0, 2).join() !== key.split("-").slice(0, 2).join() || rk.length !== NC * 2;
      rkKey = key;
      if (fresh1) {
        rk = Array(NC * 2).fill(null);
        h.forEach((x, i) => rk[i] = x);
        sel = null;
        arrange(false);
      }
    }
    rk = rk.map((x) => h.includes(x) ? x : null);
    for (const x of h) if (!rk.includes(x)) {
      let i = -1;
      for (let k = NC * 2 - 1; k >= 0; k--) if (rk[k] === null && (k === 0 || rk[k - 1] === null || k % NC === NC - 1 || rk.lastIndexOf(null) === k)) {
        i = k;
        break;
      }
      rk[i < 0 ? rk.lastIndexOf(null) : i] = x;
    }
    if (sel !== null && !h.includes(sel)) sel = null;
    rack();
    const fk = h.join() + my + g.step;
    if (okUpd.k !== fk) {
      okUpd.k = fk;
      okFin = null;
      if (my && g.step === "drop") {
        for (const t of h) if (Okey.wins(h.filter((x) => x !== t), g.ok)) {
          if (okFin === null || Okey.isJ(t, g.ok)) okFin = t;
        }
      }
    }
    $("b5").hidden = okFin === null;
    $("b3").hidden = !(g.cnt < 4 && !g.sh && h.some((i) => i < 104 && Okey.kind(i) === Okey.kind(g.ind)));
  }
  const dt = (q) => {
    const d = g.disc[at(q)], n = d.length;
    return (n > 1 ? `<div class="un">${tile(d[n - 2], g.ok)}</div>` : "") + (n ? tile(d[n - 1], g.ok) : "");
  };
  const hint = !my ? "" : g.step === "draw" ? T("Sıra sende, taş çek", "Du bist dran, zieh einen Stein") : T("Bir taş at: iki kez dokun ya da köşeye sürükle", "Leg einen Stein ab: doppelt tippen oder in die Ecke ziehen");
  const H = [0, 1, 2, 3].map((q) => `<div class="st s${q} ${g.turn === at(q) && S.ph === "play" ? "on" : ""}">${av(g.seats[at(q)])}<span>${esc(nm(g.seats[at(q)]))}</span><b>${g.sc[at(q)]}</b></div>${q || m < 0 ? `<div class="bk b${q}"></div>` : ""}<div class="ds d${q} ${q === 3 && my && g.step === "draw" && g.disc[at(3)].length || q === 0 && my && g.step === "drop" ? "hot" : ""}" data-ds="${q}">${dt(q)}</div>`).join("") + `<div class="mid"><button class="pl ${my && g.step === "draw" ? "hot" : ""}" data-pl="1" data-fin="1" aria-label="${T("Taş çek", "Stein ziehen")}"><u></u><u></u><u></u><em>${g.pile.length}</em></button><div class="ind">${tile(g.ind, -1)}<small>${T("Gösterge", "Anzeiger")}</small></div></div><div class="hint">${hint}</div>`;
  const F = $("felt");
  if (F.h !== H) {
    F.h = H;
    F.innerHTML = H + '<span class="clk" id="okt"></span>';
  }
  $("okt").textContent = S.ph === "play" ? left() : "";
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
  let d = null, lt = { i: -1, t: 0 };
  const over = (e, dy = 0) => {
    const R = $("ti");
    if (!R) return {};
    const r = R.getBoundingClientRect(), x = e.clientX, y = e.clientY + dy;
    if (x > r.left - 14 && x < r.right + 14 && y > r.top - 22 && y < r.bottom + 30) return { s: Math.max(0, Math.min(NC - 1, (x - r.left) / r.width * NC | 0)) + (y > r.top + r.height / 2 ? NC : 0) };
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return { d: el == null ? void 0 : el.closest('[data-ds="0"]'), f: el == null ? void 0 : el.closest("[data-fin]"), up: y < r.top - 22 };
  };
  app.addEventListener("pointerdown", (e) => {
    if (!scr.startsWith("okey") || d) return;
    const t = e.target.closest("#ti .t");
    if (t) {
      e.preventDefault();
      const r = t.getBoundingClientRect();
      d = { i: +t.dataset.t, x: e.clientX, y: e.clientY, el: t, id: e.pointerId, w: r.width, h: r.height };
      return;
    }
    if (e.target.closest('[data-ds="0"]') && sel !== null) drop("drop");
    else if (e.target.closest("[data-pl]")) {
      if (sel !== null && S.g.step === "drop" && S.g.turn === seatMe()) drop("fin");
      else take(false);
    } else if (e.target.closest('[data-ds="3"]')) take(true);
    else if (sel !== null && e.target.closest("#rack")) {
      const o = over(e);
      if (o.s !== void 0) {
        move(sel, o.s);
        sel = null;
        rack();
      }
    }
  });
  addEventListener("pointermove", (e) => {
    var _a2;
    if (!d || d.id !== e.pointerId) return;
    if (!d.g && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) {
      d.g = d.el.cloneNode(true);
      d.g.classList.add("fly");
      d.g.style.cssText = `width:${d.w}px;height:${d.h}px;--f:${$("rack").f}px`;
      document.body.append(d.g);
      d.el.style.opacity = 0.2;
      (_a2 = document.querySelector(".d0")) == null ? void 0 : _a2.classList.add("aim");
    }
    if (d.g) {
      d.g.style.left = e.clientX - d.w / 2 + "px";
      d.g.style.top = e.clientY - d.h * 0.72 + "px";
    }
  });
  const end = (e) => {
    var _a2;
    if (!d || d.id !== e.pointerId) return;
    const q = d;
    d = null;
    if (!q.g) {
      if (e.type !== "pointerup") return;
      const n = Date.now();
      if (lt.i === q.i && n - lt.t < 380 && S.g.turn === seatMe() && S.g.step === "drop") {
        lt = { i: -1, t: 0 };
        drop("drop", q.i);
        return;
      }
      lt = { i: q.i, t: n };
      sel = sel === q.i ? null : q.i;
      rack();
      return;
    }
    q.g.remove();
    if (q.el.isConnected) q.el.style.opacity = "";
    (_a2 = document.querySelector(".d0")) == null ? void 0 : _a2.classList.remove("aim");
    if (e.type !== "pointerup") return;
    const o = over(e, -q.h * 0.2);
    if (o.s !== void 0) {
      move(q.i, o.s);
      sel = null;
      rack();
    } else if (o.f) drop("fin", q.i);
    else if (o.d || o.up && e.clientX > innerWidth * 0.55) drop("drop", q.i);
  };
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  setInterval(() => {
    if (scr.startsWith("okey")) rackFit();
  }, 400);
}
function fit() {
  const b = document.querySelector(".cvb");
  if (!b) return;
  const w = b.firstElementChild, q = +w.dataset.r, k = Math.floor(Math.max(60, Math.min(b.clientWidth - 6, (b.clientHeight - 6) / q)));
  if (w.k !== k) {
    w.k = k;
    w.style.width = k + "px";
    w.style.height = k * q + "px";
  }
}
const top0 = {};
function vh() {
  var _a2;
  const v = window.visualViewport, h = v ? v.height : innerHeight, w = innerWidth;
  top0[w] = Math.max(top0[w] || 0, h, innerHeight);
  const st = document.documentElement.style;
  st.setProperty("--vh", h + "px");
  st.setProperty("--vt", (v ? v.offsetTop : 0) + "px");
  document.body.classList.toggle("kb", h < top0[w] - 120 && /INPUT|TEXTAREA/.test(((_a2 = document.activeElement) == null ? void 0 : _a2.tagName) || ""));
  fit();
}
if (window.visualViewport) {
  visualViewport.addEventListener("resize", vh);
  visualViewport.addEventListener("scroll", vh);
}
addEventListener("resize", vh);
addEventListener("focusin", () => setTimeout(vh, 300));
addEventListener("focusout", () => setTimeout(vh, 100));
setInterval(fit, 400);
vh();
document.documentElement.lang = lang;
ui(true);
