const SERVERS = self.TESTSRV || ["wss://mqtt.eclipseprojects.io:443/mqtt", "wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"];
function Net(code, id, on) {
  const base = "kritzel-kahve-v1/" + code + "/", seen = /* @__PURE__ */ new Set(), t0 = Date.now();
  let n = 0;
  const cs = SERVERS.map((u) => {
    const m = mqtt.connect(u, { clientId: "kk" + id + Math.random().toString(36).slice(2, 7), keepalive: 20, reconnectPeriod: 2e3, connectTimeout: 9e3, clean: true, queueQoSZero: false });
    m.on("connect", () => {
      m.subscribe(base + "+", { qos: 0 });
      on("_open");
    });
    m.on("error", () => {
    });
    m.on("message", (tp, buf) => {
      if (buf.length > 7e4) return;
      let d;
      try {
        d = JSON.parse(buf.toString());
      } catch {
        return;
      }
      if (!d || typeof d.m !== "string" || d.f === id || seen.has(d.m)) return;
      seen.add(d.m);
      if (seen.size > 1500) seen.delete(seen.values().next().value);
      on(tp.slice(base.length), d.d, d.f);
    });
    return m;
  });
  const run = Math.random().toString(36).slice(2, 7);
  return { send(k, d) {
    const s = JSON.stringify({ m: id + run + ++n, f: id, d });
    for (const m of cs) if (m.connected) m.publish(base + k, s, { qos: 0 });
  }, get up() {
    return cs.some((m) => m.connected);
  }, get slow() {
    return Date.now() - t0 > 12e3;
  }, end() {
    cs.forEach((m) => m.end(true));
  } };
}
