class Board {
  constructor(cv, H = 750) {
    this.cv = cv;
    this.H = H;
    cv.width = 1e3;
    cv.height = H;
    this.x = cv.getContext("2d", { willReadFrequently: true });
    this.ops = [];
    this.wipe();
  }
  wipe() {
    this.x.fillStyle = "#fff";
    this.x.fillRect(0, 0, 1e3, this.H);
  }
  add(e) {
    if (!e || typeof e !== "object") return;
    if (e.e === "u") {
      this.ops.pop();
      this.redraw();
      return;
    }
    const l = this.ops[this.ops.length - 1];
    if (e.e === "p" && l && l.e === "p" && l.i === e.i) {
      const from = l.p.slice(-2);
      l.p.push(...e.p);
      this.draw({ ...e, p: [...from, ...e.p] });
      return;
    }
    this.ops.push({ ...e, p: e.p && e.p.slice() });
    this.draw(e);
  }
  redraw() {
    this.wipe();
    let s = 0;
    this.ops.forEach((o, i) => {
      if (o.e === "c") s = i;
    });
    this.ops.slice(s).forEach((o) => this.draw(o));
  }
  draw(o) {
    const x = this.x, p = (o.p || []).map(Number);
    x.strokeStyle = x.fillStyle = /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : "#000000";
    x.lineWidth = Math.min(90, Math.max(1, +o.w || 6));
    x.lineCap = x.lineJoin = "round";
    if (o.e === "c") this.wipe();
    else if (o.e === "f") this.fill(p[0] | 0, p[1] | 0, x.fillStyle);
    else if (o.e === "p") {
      x.beginPath();
      x.moveTo(p[0], p[1]);
      if (p.length < 4) x.lineTo(p[0] + 0.1, p[1]);
      for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
      x.stroke();
    } else if (p.length > 3) {
      const [a, b, c, d] = p;
      x.beginPath();
      if (o.e === "l") {
        x.moveTo(a, b);
        x.lineTo(c, d);
      } else if (o.e === "r") x.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
      else if (o.e === "o") x.ellipse((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2, Math.abs(d - b) / 2, 0, 0, 7);
      x.stroke();
    }
  }
  fill(X, Y, col) {
    if (X < 0 || Y < 0 || X > 999 || Y >= this.H) return;
    const W = 1e3, H = this.H, im = this.x.getImageData(0, 0, W, H), d = new Uint32Array(im.data.buffer), b = im.data, s = Y * W + X, r = b[s * 4], g = b[s * 4 + 1], q = b[s * 4 + 2], n = parseInt(col.slice(1), 16), R = n >> 16, G = n >> 8 & 255, B = n & 255, v = (255 << 24 | B << 16 | G << 8 | R) >>> 0;
    if (d[s] === v) return;
    const M = new Uint8Array(W * H), ok = (i) => !M[i] && Math.abs(b[i * 4] - r) + Math.abs(b[i * 4 + 1] - g) + Math.abs(b[i * 4 + 2] - q) < 130, st = [s];
    while (st.length) {
      let i = st.pop();
      if (!ok(i)) continue;
      const y = i / W | 0;
      let a = i;
      while (a > y * W && ok(a - 1)) a--;
      let up = 0, dn = 0;
      for (let k = a; k < (y + 1) * W && ok(k); k++) {
        M[k] = 1;
        if (y > 0) {
          const t = ok(k - W);
          if (t && !up) st.push(k - W);
          up = t;
        }
        if (y < H - 1) {
          const t = ok(k + W);
          if (t && !dn) st.push(k + W);
          dn = t;
        }
      }
    }
    for (let i = 0; i < W * H; i++) if (M[i] || i > W && i < W * H - W && (i % W && M[i - 1] || M[i + 1] || M[i - W] || M[i + W])) d[i] = v;
    this.x.putImageData(im, 0, 0);
  }
  load(ops) {
    this.ops = [];
    this.wipe();
    if (Array.isArray(ops)) for (const o of ops) this.add(o);
  }
}
const PAL = ["#1b1b22", "#7a7a85", "#ffffff", "#c62828", "#ff7043", "#ffc107", "#fff176", "#2e7d32", "#8bc34a", "#00897b", "#4fc3f7", "#1565c0", "#283593", "#7b1fa2", "#e91e8c", "#ffb6c9", "#6d4c41", "#c79a6b", "#f3c9a5"];
const ICO = { p: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", e: "M4 16l8-9 7 6-6 7H8zM9 11l6 5", f: "M4 12l8-8 7 7-8 8zM4 12h14M20 15c1.5 2 1.5 4 0 4s-1.500-2 0-4z", l: "M5 19L19 5", r: "M4 6h16v12H4z", o: "M12 5a9 7 0 1 0 .1 0z", u: "M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10", c: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" };
function tools(el, board, T, send) {
  let tool = "p", col = "#1b1b22", w = 8, id = 0, cur = null, snap = null;
  const names = { p: T("Kalem", "Stift"), e: T("Silgi", "Radierer"), f: T("Doldur", "Füllen"), l: T("Çizgi", "Linie"), r: T("Kutu", "Rechteck"), o: T("Daire", "Kreis"), u: T("Geri al", "Rückgängig"), c: T("Temizle", "Leeren") };
  el.innerHTML = '<div class="pal">' + PAL.map((c) => `<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join("") + `<input type="color" id="cust" value="#ff5fa2" aria-label="${T("Özel renk", "Eigene Farbe")}"></div>` + Object.keys(ICO).map((k) => `<button class="tl" data-t="${k}" aria-label="${names[k]}" title="${names[k]}"><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg></button>`).join("") + `<input type="range" id="sz" min="3" max="60" value="8" aria-label="${T("Kalınlık", "Dicke")}">`;
  const mark = () => {
    el.querySelectorAll("[data-c]").forEach((b) => b.classList.toggle("on", b.dataset.c === col));
    el.querySelectorAll("[data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === tool));
  };
  mark();
  const put = (o) => {
    board.add(o);
    send(o);
  };
  el.onclick = (e) => {
    const c = e.target.closest("[data-c]"), t = e.target.closest("[data-t]");
    if (c) {
      col = c.dataset.c;
      if (tool === "e") tool = "p";
    }
    if (t) {
      const k = t.dataset.t;
      if (k === "u") {
        if (board.ops.length) put({ e: "u" });
      } else if (k === "c") {
        if (board.ops.length) put({ e: "c" });
      } else tool = k;
    }
    mark();
  };
  el.querySelector("#cust").oninput = (e) => {
    col = e.target.value;
    if (tool === "e") tool = "p";
    mark();
  };
  el.querySelector("#sz").oninput = (e) => w = +e.target.value;
  const cv = board.cv, zone = cv.closest(".cvb") || cv, inn = (p, w2) => p[0] >= -w2 && p[0] <= 1e3 + w2 && p[1] >= -w2 && p[1] <= board.H + w2, pos = (e) => {
    const b = cv.getBoundingClientRect();
    return [Math.round((e.clientX - b.left) / b.width * 1e3), Math.round((e.clientY - b.top) / b.height * board.H)];
  };
  const cross = (a, b) => {
    for (let k = 1; k < 8; k++) if (inn([a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8], 0)) return true;
    return false;
  };
  zone.onpointerdown = (e) => {
    if (cur || cv.style.pointerEvents === "none" || e.target.closest("button")) return;
    e.preventDefault();
    try {
      zone.setPointerCapture(e.pointerId);
    } catch {
    }
    const p = pos(e);
    if (tool === "f") {
      if (inn(p, 0)) put({ e: "f", c: col, p });
      return;
    }
    cur = { pid: e.pointerId, s: p, l: p };
    if (tool === "p" || tool === "e") {
      cur.o = { e: "p", i: Date.now() % 1e7 + ++id, c: tool === "e" ? "#ffffff" : col, w: tool === "e" ? w * 2 : w };
      if (inn(p, cur.o.w / 2)) {
        cur.on = 1;
        put({ ...cur.o, p });
      }
    } else snap = board.x.getImageData(0, 0, 1e3, board.H);
  };
  zone.onpointermove = (e) => {
    var _a;
    if (!cur || cur.pid !== e.pointerId) return;
    if (cur.o) {
      const pts = [];
      for (const q of ((_a = e.getCoalescedEvents) == null ? void 0 : _a.call(e).length) ? e.getCoalescedEvents() : [e]) {
        const p = pos(q);
        if (Math.abs(p[0] - cur.l[0]) + Math.abs(p[1] - cur.l[1]) > 3) {
          if (!cur.on && (inn(p, cur.o.w / 2) || cross(cur.l, p))) {
            cur.on = 1;
            pts.push(...cur.l);
          }
          if (cur.on) pts.push(...p);
          cur.l = p;
        }
      }
      if (pts.length) put({ ...cur.o, p: pts });
    } else {
      board.x.putImageData(snap, 0, 0);
      cur.l = pos(e);
      board.draw({ e: tool, c: col, w, p: [...cur.s, ...cur.l] });
    }
  };
  zone.onpointerup = zone.onpointercancel = (e) => {
    if (!cur || cur.pid !== e.pointerId) return;
    if (!cur.o) {
      board.x.putImageData(snap, 0, 0);
      if (Math.abs(cur.l[0] - cur.s[0]) + Math.abs(cur.l[1] - cur.s[1]) > 6) put({ e: tool, c: col, w, p: [...cur.s, ...cur.l] });
    }
    cur = snap = null;
  };
}
