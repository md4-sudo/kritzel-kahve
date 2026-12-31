const Biber = (() => {
  const D = [];
  for (let c = 0; c < 4; c++) {
    for (let v = 0; v < 10; v++) D.push({ c, v }, { c, v });
    for (const [v, n] of [["a", 3], ["d2", 3], ["d4", 2], ["r", 3], ["s", 3], ["e", 2]]) for (let k = 0; k < n; k++) D.push({ c, v });
  }
  for (const [v, n] of [["w", 8], ["d6", 4], ["d10", 4], ["r4", 8]]) for (let k = 0; k < n; k++) D.push({ c: 4, v });
  const MAX = 25, PW = { d2: 2, d4: 4, r4: 4, d6: 6, d10: 10 }, pw = (i) => PW[D[i].v] || 0;
  const mixA = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.random() * (i + 1) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const live = (g) => g.ord.filter((p) => !g.out.includes(p)), who = (g) => g.ord[g.t], top = (g) => g.dp[g.dp.length - 1];
  const ev = (g, k, o) => {
    g.ev = { n: (g.ev ? g.ev.n : 0) + 1, k, ...o };
  };
  const step = (g, k = 1) => {
    while (k-- > 0) {
      let n = 0;
      do
        g.t = (g.t + g.dir + g.ord.length) % g.ord.length;
      while (g.out.includes(g.ord[g.t]) && ++n < 20);
    }
  };
  function start(ids) {
    const dk = mixA(D.map((_, i) => i)), h = {};
    ids.forEach((p) => h[p] = dk.splice(0, 7));
    const k = dk.findIndex((i) => typeof D[i].v === "number"), f = dk.splice(k, 1)[0];
    return { ord: ids.slice(), h, dk, dp: [f], col: D[f].c, dir: 1, t: Math.random() * ids.length | 0, pend: 0, pv: 0, must: null, rou: 0, out: [], one: null, pre: null, win: null, ev: { n: 0, k: "start" } };
  }
  const take1 = (g) => {
    if (!g.dk.length) {
      const t = g.dp.pop();
      g.dk = mixA(g.dp);
      g.dp = [t];
    }
    return g.dk.pop();
  };
  function elim(g, p) {
    g.out.push(p);
    g.dp.unshift(...g.h[p]);
    g.h[p] = [];
    if (g.one && g.one.p === p) g.one = null;
    const l = live(g);
    if (l.length === 1) g.win = l[0];
  }
  function give(g, p, n) {
    for (let k = 0; k < n; k++) {
      const i = take1(g);
      if (i === void 0) return false;
      g.h[p].push(i);
      if (g.h[p].length >= MAX) {
        elim(g, p);
        return true;
      }
    }
    return false;
  }
  const ok = (g, i) => {
    const d = D[i];
    if (g.must !== null) return i === g.must;
    if (g.pend) return pw(i) >= g.pv && pw(i) > 0;
    return d.c === 4 || d.c === g.col || d.v === D[top(g)].v;
  };
  const can = (g, p) => g.win || g.rou || who(g) !== p ? [] : g.h[p].filter((i) => ok(g, i));
  function play(g, p, i, c, q) {
    if (!can(g, p).includes(i)) return false;
    const d = D[i], two = live(g).length === 2;
    if (g.one && g.one.p !== p) g.one = null;
    g.h[p] = g.h[p].filter((x) => x !== i);
    g.dp.push(i);
    g.must = null;
    if (d.c < 4) g.col = d.c;
    else if (d.v !== "w") g.col = c >= 0 && c < 4 ? c | 0 : 0;
    let n = 0;
    if (d.v === "a") {
      const s = g.h[p].filter((x) => D[x].c === d.c);
      n = s.length;
      g.h[p] = g.h[p].filter((x) => D[x].c !== d.c);
      g.dp.splice(g.dp.length - 1, 0, ...s);
    }
    if (!g.h[p].length) {
      g.win = p;
      ev(g, "win", { p });
      return true;
    }
    g.one = g.h[p].length === 1 ? { p, ok: g.pre === p } : null;
    g.pre = null;
    ev(g, "play", { p, i, m: n });
    if (d.v === 7) {
      const l = live(g).filter((x) => x !== p), z = l.includes(q) ? q : l.reduce((a, b) => g.h[b].length < g.h[a].length ? b : a);
      [g.h[p], g.h[z]] = [g.h[z], g.h[p]];
      g.one = null;
      ev(g, "swap", { p, q: z, i });
      step(g);
    } else if (d.v === 0) {
      const l = live(g), hs = l.map((x) => g.h[x]);
      l.forEach((x, k) => g.h[l[(k + g.dir + l.length) % l.length]] = hs[k]);
      g.one = null;
      ev(g, "pass", { p, i });
      step(g);
    } else if (d.v === "s") step(g, 2);
    else if (d.v === "r") {
      g.dir *= -1;
      if (!two) step(g);
    } else if (d.v === "e") {
    } else if (pw(i)) {
      if (d.v === "r4" && !two) g.dir *= -1;
      g.pend += pw(i);
      g.pv = pw(i);
      step(g);
    } else if (d.v === "w") {
      step(g);
      g.rou = 1;
    } else step(g);
    return true;
  }
  function draw(g, p) {
    if (g.win || g.rou || who(g) !== p || g.must !== null) return false;
    if (g.one && g.one.p !== p) g.one = null;
    g.pre = null;
    if (g.pend) {
      const n2 = g.pend;
      g.pend = g.pv = 0;
      const x = give(g, p, n2);
      ev(g, x ? "out" : "hit", { p, m: n2 });
      if (!g.win) step(g);
      return true;
    }
    if (can(g, p).length) return false;
    let n = 0;
    for (; n < 60; ) {
      n++;
      const b = g.h[p].length;
      if (give(g, p, 1)) {
        ev(g, "out", { p, m: n });
        if (!g.win) step(g);
        return true;
      }
      if (g.h[p].length === b) {
        ev(g, "draw", { p, m: n - 1 });
        step(g);
        return true;
      }
      const i = g.h[p][b];
      if (ok(g, i)) {
        g.must = i;
        ev(g, "draw", { p, m: n });
        return true;
      }
    }
    return true;
  }
  function roul(g, p, c) {
    if (!g.rou || who(g) !== p || !(c >= 0 && c < 4)) return false;
    g.rou = 0;
    g.one = null;
    g.col = c | 0;
    let n = 0, x = false;
    for (; n < 80; ) {
      n++;
      const b = g.h[p].length;
      if (give(g, p, 1)) {
        x = true;
        break;
      }
      if (g.h[p].length === b) break;
      if (D[g.h[p][b]].c === g.col) break;
    }
    ev(g, x ? "out" : "rou", { p, m: n, c: g.col });
    if (!g.win) step(g);
    return true;
  }
  function call(g, p) {
    if (g.one && g.one.p === p) {
      if (g.one.ok) return false;
      g.one.ok = true;
    } else if (who(g) === p && g.h[p].length === 2) g.pre = p;
    else return false;
    ev(g, "one", { p });
    return true;
  }
  function grab(g, q) {
    if (!g.one || g.one.ok || g.one.p === q || !live(g).includes(q)) return false;
    const p = g.one.p;
    g.one = null;
    give(g, p, 2);
    ev(g, "grab", { p, q });
    return true;
  }
  const most = (g, p) => {
    const n = [0, 0, 0, 0];
    g.h[p].forEach((i) => D[i].c < 4 && n[D[i].c]++);
    return n.indexOf(Math.max(...n));
  };
  function auto(g, p) {
    if (g.rou) return roul(g, p, most(g, p));
    const l = can(g, p);
    if (!l.length) return draw(g, p);
    const o = live(g).filter((x) => x !== p), lo = Math.min(...o.map((x) => g.h[x].length)), h = g.h[p];
    const s = (i2) => {
      const d = D[i2];
      let v = typeof d.v === "number" ? 5 : 3;
      if (d.v === 7) v = h.length > lo + 2 ? 9 : 0;
      if (d.v === 0) v = 2;
      if (d.v === "a") v = 1.6 * h.filter((x) => D[x].c === d.c).length;
      if (pw(i2)) v = g.pend ? 12 - pw(i2) : lo < 4 ? 8 : h.length > 12 ? 6 : 2;
      if (d.v === "w") v = lo < 4 ? 7 : 2;
      if (d.v === "e") v = 6;
      return v + Math.random();
    };
    if (h.length === 2 && Math.random() < 0.85) call(g, p);
    const i = l.reduce((a, b) => s(b) > s(a) ? b : a);
    return play(g, p, i, most(g, p));
  }
  return { D, MAX, pw, start, live, who, top, can, play, draw, roul, call, grab, auto, most };
})();
if (typeof module !== "undefined") module.exports = Biber;
else {
  let ask2 = function(k) {
    const e = $("bas");
    e.k = k + S.g.ev.n;
    e.hidden = false;
    e.innerHTML = k === "q" ? `<h2>${T("Kiminle değişiyorsun?", "Mit wem tauschst du?")}</h2><div class="who">${Biber.live(S.g).filter((p) => p !== me).map((p) => `<button data-k="q" data-v="${esc(p)}">${esc(nm(p))}<small>${S.g.h[p].length} ${T("kart", "Karten")}</small></button>`).join("")}</div>` : `<h2>${k === "r" ? T("Rulet! Bir renk seç, gelene kadar çekeceksin.", "Roulette! Wähl eine Farbe und zieh, bis sie kommt.") : T("Renk seç", "Farbe wählen")}</h2><div class="who">${BC.map((c, i) => `<button data-k="${k}" data-v="${i}" style="background:${c}"><svg viewBox="0 0 12 12" width="20" height="20" fill="#fff">${SHP[i]}</svg> ${BN()[i]}</button>`).join("")}</div>`;
  };
  var ask = ask2;
  const BC = ["#d6322d", "#f2a900", "#0b9a78", "#7b45c9"], BN = () => [T("kırmızı", "Rot"), T("sarı", "Gelb"), T("yeşil", "Grün"), T("mor", "Lila")];
  const SHP = ['<circle cx="6" cy="6" r="5"/>', '<path d="M6 1l5 10H1z"/>', '<path d="M1.500 1.500h9v9h-9z"/>', '<path d="M6 0l6 6-6 6-6-6z"/>'];
  const BI = { s: '<path d="M7 5l9 9-9 9M17 5l9 9-9 9"/>', r: '<path d="M5 10h19l-6-6M25 19H6l6 6"/>', a: '<path d="M5 9h13v17H5zM10 5h14v17"/>', e: '<path d="M14 4a10 10 0 1 0 9 6M24 3v8h-8"/><path d="M11 10l5 4-5 4z"/>' };
  const BL = (v) => ({ s: T("Atla", "Aussetzen"), r: T("Yön", "Richtung"), a: T("Rengi boşalt", "Farbe weg"), e: T("Yine sen", "Nochmal du"), d2: "+2", d4: "+4", d6: "+6", d10: "+10", r4: "+4", w: T("Rulet", "Roulette") })[v];
  const PEP = '<svg class="pep" viewBox="0 0 60 60" aria-hidden="true"><path d="M40 12c10 6 8 22-4 32-9 7-22 8-30 3 12 0 18-6 21-15 3-10 5-19 13-20z"/><path d="M40 13c0-5 3-8 8-9" fill="none" stroke-width="4" stroke-linecap="round"/></svg>';
  const bCard = (i, x = "", a = "") => {
    const d = Biber.D[i], w = d.c === 4, n = typeof d.v === "number" || Biber.pw(i), t = typeof d.v === "number" ? d.v : BL(d.v);
    return `<button type="button" class="cd ${w ? "wd4" : ""} ${x}" style="--c:${w ? "#231820" : BC[d.c]}" data-c="${i}" ${a} aria-label="${w ? "" : BN()[d.c] + " "}${t}">${PEP}${w ? '<i class="q4"><u></u><u></u><u></u><u></u></i>' : `<svg class="sh" viewBox="0 0 12 12">${SHP[d.c]}</svg>`}<i class="cv">${n ? t : d.v === "w" ? "?" : `<svg viewBox="0 0 29 29" class="ic">${BI[d.v]}</svg>`}</i><b>${n ? t : d.v === "w" ? '<svg viewBox="0 0 28 28" class="whl"><path d="M14 14V2a12 12 0 0 1 12 12z" fill="#d6322d"/><path d="M14 14h12a12 12 0 0 1-12 12z" fill="#f2a900"/><path d="M14 14v12A12 12 0 0 1 2 14z" fill="#0b9a78"/><path d="M14 14H2A12 12 0 0 1 14 2z" fill="#7b45c9"/></svg>' : `<svg viewBox="0 0 29 29" class="ic">${BI[d.v]}</svg>`}</b>${d.v === 7 ? `<small>${T("Eli değiş", "Tauschen")}</small>` : d.v === 0 ? `<small>${T("El kaydır", "Weitergeben")}</small>` : d.v === "r4" ? `<small>${T("Yön", "Richtung")}</small>` : n ? "" : `<small>${t}</small>`}</button>`;
  };
  self.biberRules = () => `<div class="page"><h3>${T("Kurallar", "Regeln")}</h3><ul class="rul">${(lang === "de" ? ["Lege passend zu Farbe, Zahl oder Zeichen. Geht nichts, ziehst du, bis etwas passt, und spielst es.", "+2, +4, +6, +10 darfst du mit einer gleich hohen oder höheren Ziehkarte weitergeben. Wer nicht kann, zieht alles.", "25 Karten auf der Hand: Du bist raus.", "7: Hand mit jemandem tauschen. 0: Alle geben ihre Hand weiter.", "Farbe weg: alle Karten dieser Farbe ablegen. Nochmal du: alle anderen setzen aus.", "Roulette: Der Nächste nennt eine Farbe und zieht, bis sie kommt.", "Bei der letzten Karte „LETZTE!“ drücken. Wer dich vorher erwischt, gibt dir 2 Karten."] : ["Renge, sayıya ya da işarete uygun kart at. Yoksa uygun kart gelene kadar çekersin, geleni de oynarsın.", "+2, +4, +6, +10 gelince aynı ya da daha büyük bir artı kartla sonrakine yollayabilirsin. Yollayamayan hepsini çeker.", "Elinde 25 kart olursa elenirsin.", "7: birisiyle elini değiş. 0: herkes elini yanındakine verir.", "Rengi boşalt: o renkten bütün kartların gider. Yine sen: herkes atlanır, bir daha oynarsın.", "Rulet: sonraki oyuncu bir renk söyler, o renk gelene kadar çeker.", "Tek kartın kalınca “TEK!” düğmesine bas. Basmadan yakalanırsan 2 kart çekersin."]).map((q) => `<li>${q}</li>`).join("")}</ul></div>`;
  self.biberArt = '<svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="180" cy="112" r="70" fill="#ff9a5c" opacity=".22"/>' + [["#7b45c9", -24, "+2", 62], ["#0b9a78", -8, "7", 94], ["#f2a900", 8, "0", 126], ["#e5374b", 24, "+10", 158]].map(([c, r, t, x]) => `<g transform="translate(${x} ${64 + Math.abs(r) * 0.45}) rotate(${r})"><rect x="-30" y="-42" width="60" height="90" rx="11" fill="#000" opacity=".28"/><rect x="-30" y="-46" width="60" height="90" rx="11" fill="${c}"/><path d="M-30-35a11 11 0 0 1 11-11h38l-49 60z" fill="#fff" opacity=".16"/><text y="10" text-anchor="middle" font-size="31" font-weight="800" fill="#fff" font-family="Outfit,sans-serif">${t}</text></g>`).join("") + "</svg>";
  let bSel = null, bShake = 0;
  self.biberView = () => {
    bSel = null;
    app.innerHTML = `<div class="bt"><div class="bo" id="bo"></div><div class="bm"><div class="bdir" id="bdr"></div><button class="cd bk1" id="bdk">${PEP}<em id="bn"></em></button><div class="btop" id="btp"></div><div class="bpd" id="bpd" hidden></div><span class="clk" id="ck"></span></div><p class="bev" id="bev" role="status"></p><div class="bact"><button id="bdw"></button><button id="bon" class="one"></button><button id="bct" class="red" hidden></button></div><div class="bh" id="bh"></div><div class="ov bask" id="bas" hidden></div></div>`;
    $("bdk").onclick = $("bdw").onclick = () => {
      const g = S.g;
      if (Biber.who(g) !== me) return toast(T("Sıra sende değil", "Du bist nicht dran"));
      if (g.must !== null) return toast(T("Çektiğin kartı oyna", "Spiel die gezogene Karte"));
      if (!g.pend && Biber.can(g, me).length) return toast(T("Uygun kartın var, onu oyna", "Du hast eine passende Karte"));
      go("bd");
    };
    $("bon").onclick = () => go("bc");
    $("bct").onclick = () => go("bx");
    $("bh").onclick = (e) => {
      const b = e.target.closest("[data-c]");
      if (!b) return;
      const g = S.g, i = +b.dataset.c;
      if (Biber.who(g) !== me) return toast(T("Sıra sende değil", "Du bist nicht dran"));
      if (!Biber.can(g, me).includes(i)) {
        b.classList.remove("no");
        void b.offsetWidth;
        b.classList.add("no");
        return;
      }
      const d = Biber.D[i];
      if (d.c === 4 && d.v !== "w" && g.h[me].length > 1) {
        bSel = i;
        ask2("c");
      } else if (d.v === 7 && g.h[me].length > 1 && Biber.live(g).length > 2) {
        bSel = i;
        ask2("q");
      } else go("bp", { i });
    };
    $("bas").onclick = (e) => {
      const b = e.target.closest("[data-k]");
      if (!b) {
        if (!S.g.rou) {
          bSel = null;
          $("bas").hidden = true;
        }
        return;
      }
      const k = b.dataset.k, v = b.dataset.v;
      $("bas").hidden = true;
      if (k === "r") go("br", { c: +v });
      else if (bSel !== null) go("bp", k === "c" ? { i: bSel, c: +v } : { i: bSel, q: v });
      bSel = null;
    };
  };
  const evT = (g) => {
    const e = g.ev, p = e.p ? esc(nm(e.p)) : "", q = e.q ? esc(nm(e.q)) : "", m = e.m;
    return { start: () => T("Oyun başladı", "Los gehts"), play: () => {
      const d = Biber.D[e.i];
      return p + ": " + (typeof d.v === "number" || Biber.pw(e.i) ? (d.c < 4 ? BN()[d.c] + " " : "") + (typeof d.v === "number" ? d.v : BL(d.v)) : BL(d.v) + (d.v === "a" ? " (" + (m + 1) + ")" : ""));
    }, swap: () => p + " ⇄ " + q, pass: () => T("Herkes elini yanındakine verdi", "Alle haben ihre Hand weitergegeben"), hit: () => p + T(" " + m + " kart çekti!", " zieht " + m + " Karten!"), draw: () => p + T(" " + m + " kart çekti", m === 1 ? " zieht 1 Karte" : " zieht " + m + " Karten"), rou: () => p + T(" rulette " + m + " kart çekti!", " zieht beim Roulette " + m + " Karten!"), out: () => p + T(" elendi! 25 kart oldu.", " ist raus! 25 Karten."), one: () => p + T(": TEK!", ": LETZTE!"), grab: () => q + T(", " + p + " oyuncusunu yakaladı: +2", " hat " + p + " erwischt: +2"), win: () => "" }[e.k]();
  };
  self.biberUpd = (nw) => {
    const g = S.g, w = Biber.who(g), my = w === me, h = g.h[me] || [], can = my ? Biber.can(g, me) : [], put = (e, s2) => {
      if (e.H !== s2) {
        e.H = s2;
        e.innerHTML = s2;
        return true;
      }
    }, k0 = g.ord.indexOf(me);
    const oth = g.ord.slice(k0 + 1).concat(k0 < 0 ? [] : g.ord.slice(0, k0));
    put($("bo"), oth.map((p) => {
      const n2 = g.h[p].length, o = g.out.includes(p);
      return `<div class="op ${p === w ? "on" : ""} ${o ? "off" : ""} ${n2 > 17 ? "hot" : ""}">${av(p)}<span>${esc(nm(p))}</span><b>${o ? T("elendi", "raus") : n2}</b>${n2 === 1 ? `<em>${T("TEK", "LETZTE")}</em>` : ""}</div>`;
    }).join(""));
    const t = Biber.top(g);
    if (put($("btp"), bCard(t, "pop", 'tabindex="-1"'))) $("btp").style.transform = "rotate(" + (t * 37 % 13 - 6) + "deg)";
    document.querySelector(".bm").style.setProperty("--c", BC[g.col]);
    $("bn").textContent = T("Çek", "Ziehen");
    put($("bdr"), `<svg viewBox="0 0 200 60" style="transform:scaleX(${g.dir})"><path d="M20 40Q100 -10 180 40M180 40l-20-4M180 40l-4-20"/></svg>`);
    $("bpd").hidden = !g.pend;
    $("bpd").textContent = "+" + g.pend;
    const E = evT(g);
    if ($("bev").n !== g.ev.n) {
      $("bev").n = g.ev.n;
      $("bev").innerHTML = E;
      if (!nw && (g.ev.k === "hit" || g.ev.k === "out" || g.ev.k === "rou" || g.ev.k === "grab")) {
        const x = document.querySelector(".bt");
        x.classList.remove("shk");
        void x.offsetWidth;
        x.classList.add("shk");
        if (g.ev.p === me) buzz();
      }
    }
    const D = $("bdw");
    D.hidden = k0 < 0 || !my || g.rou || g.must !== null || !g.pend && can.length > 0;
    D.textContent = g.pend ? T(g.pend + " kart çek", g.pend + " Karten ziehen") : T("Kart çek", "Karte ziehen");
    $("bdk").classList.toggle("hot", !D.hidden);
    const one = $("bon");
    one.textContent = T("TEK!", "LETZTE!");
    one.hidden = !(g.one && g.one.p === me && !g.one.ok || my && h.length === 2 && g.pre !== me && can.length > 0);
    const c = $("bct");
    c.hidden = !(g.one && !g.one.ok && g.one.p !== me && h.length);
    if (!c.hidden) c.textContent = nm(g.one.p) + T(" demedi, yakala!", " erwischen!");
    const s = h.slice().sort((a2, b) => {
      const x = Biber.D[a2], y = Biber.D[b], r = (v) => typeof v === "number" ? v : 20;
      return x.c - y.c || r(x.v) - r(y.v) || a2 - b;
    }), W = $("bh").clientWidth - 8, R = s.length > (W < 620 ? 10 : 20) ? 2 : 1, n = Math.ceil(s.length / R), cw = Math.min(W < 620 ? 74 : 92, W / 4.6, innerHeight * (R > 1 ? 0.13 : 0.2)), gap = n > 1 ? Math.min(cw + 6, (W - cw) / (n - 1)) : 0;
    $("bh").style.setProperty("--w", cw + "px");
    const rows = [];
    for (let r = 0; r < R; r++) rows.push(s.slice(r * n, r * n + n));
    put($("bh"), h.length ? rows.map((l) => `<div class="hr" style="width:${l.length ? cw + gap * (l.length - 1) : 0}px">${l.map((i, k) => bCard(i, my ? can.includes(i) ? "ok" : "dim" : "", `data-x="${k}"`).replace('style="', `style="left:${(k * gap).toFixed(1)}px;`)).join("")}</div>`).join("") : `<p class="sub">${g.out.includes(me) ? T("Elendin, izliyorsun.", "Du bist raus und schaust zu.") : k0 < 0 ? T("Bu oyun bitince katılırsın.", "Du bist beim nächsten Spiel dabei.") : ""}</p>`);
    const me1 = document.querySelector(".bt");
    me1.classList.toggle("my", my);
    const info = h.length ? h.length + "/25" : "";
    $("bh").dataset.n = info;
    $("bh").classList.toggle("hot", h.length > 17);
    const a = $("bas");
    if (g.rou && my) {
      if (a.k !== "r" + g.ev.n) ask2("r");
    } else if (!a.hidden && (bSel === null || !can.includes(bSel))) {
      a.hidden = true;
      bSel = null;
    }
  };
  self.biberEnd = () => {
    const g = S.g;
    app.innerHTML = `<div class="col nar"><div class="hero"><div><h1>${esc(nm(g.win))}</h1><p>${T("kazandı!", "hat gewonnen!")}</p></div>${self.biberArt}</div>${g.ord.slice().sort((a, b) => (S.cw[b] || 0) - (S.cw[a] || 0)).map((p) => `<div class="page"><h3>${esc(nm(p))}: ${S.cw[p] || 0} ${T("galibiyet", "Siege")}${g.out.includes(p) ? " · " + T("elendi", "raus") : p !== g.win ? " · " + g.h[p].length + " " + T("kart kaldı", "Karten übrig") : ""}</h3></div>`).join("")}<button data-a="bn">${T("Bir el daha", "Noch eine Runde")}</button><button class="alt" data-a="menu">${T("Oyun seç", "Spiel wählen")}</button></div>`;
  };
}
