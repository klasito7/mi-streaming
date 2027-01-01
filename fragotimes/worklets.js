class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.n = 4608; this.l = new Float32Array(this.n); this.r = new Float32Array(this.n); this.i = 0; this.out = null; this.live = true; this.port.onmessage = e => { if (e.data.port) this.out = e.data.port; if (e.data.stop) { if (this.out) { this.flush(); this.out.postMessage({ end: 1 }); } this.live = false; } }; }
  flush() { if (!this.i) return; const l = this.l.slice(0, this.i), r = this.r.slice(0, this.i); this.out.postMessage({ l, r }, [l.buffer, r.buffer]); this.i = 0; }
  process(inp) { const c = inp[0], a = c[0], b = c[1] || a; if (this.out && this.live) { for (let k = 0; k < 128; k++) { this.l[this.i] = a ? a[k] : 0; this.r[this.i] = b ? b[k] : 0; if (++this.i === this.n) this.flush(); } } return this.live; }
}
registerProcessor('tap', Tap);
class Limiter extends AudioWorkletProcessor { // anticipa 5 ms: nunca pasa el techo
  static get parameterDescriptors() { return [{ name: 'ceil', defaultValue: 0.89, minValue: 0.1, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() { super(); const N = this.N = Math.round(sampleRate * 0.005); this.dl = new Float32Array(N); this.dr = new Float32Array(N); this.box = new Float32Array(N).fill(1); this.sum = N; this.p = 0; this.y = 1; this.q = new Float32Array(N + 2); this.qt = new Float64Array(N + 2); this.h = 0; this.c = 0; this.t = 0; this.k = 1 - Math.exp(-1 / (sampleRate * 0.12)); this.red = 1; this.cnt = 0; }
  process(inp, out, par) {
    const a = inp[0][0], b = inp[0][1] || a, x = out[0][0], y2 = out[0][1] || x, ce = par.ceil[0], N = this.N, M = N + 2;
    for (let i = 0; i < 128; i++) {
      const l = a ? a[i] : 0, r = b ? b[i] : 0, pk = Math.max(Math.abs(l), Math.abs(r)), g = pk > ce ? ce / pk : 1, t = this.t++;
      while (this.c && this.q[(this.h + this.c - 1) % M] >= g) this.c--; const e = (this.h + this.c) % M; this.q[e] = g; this.qt[e] = t; this.c++;
      while (this.qt[this.h] < t - N) { this.h = (this.h + 1) % M; this.c--; }
      const m = this.q[this.h]; this.y = m < this.y ? m : this.y + (m - this.y) * this.k;
      const p = this.p; this.sum += this.y - this.box[p]; this.box[p] = this.y; const G = this.sum / N;
      x[i] = this.dl[p] * G; y2[i] = this.dr[p] * G; this.dl[p] = l; this.dr[p] = r; this.p = (p + 1) % N; if (G < this.red) this.red = G;
    }
    if ((this.cnt += 128) > 8192) { let s = 0; for (let i = 0; i < N; i++) s += this.box[i]; this.sum = s; this.port.postMessage(this.red); this.red = 1; this.cnt = 0; } return true;
  }
}
registerProcessor('limiter', Limiter);
class Gate extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'thr', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() { super(); this.e = 0; this.g = 1; this.hold = 0; }
  process(inp, out, par) { const th = par.thr[0], I = inp[0], O = out[0]; for (let i = 0; i < 128; i++) { let m = 0; for (const c of I) m = Math.max(m, Math.abs(c[i])); this.e = m > this.e ? m : this.e * 0.9995; if (this.e > th) this.hold = sampleRate * 0.25; else if (this.hold > 0) this.hold--; const tg = this.hold > 0 || th <= 0 ? 1 : 0.06; this.g += (tg - this.g) * (tg > this.g ? 0.01 : 0.0006); for (let c = 0; c < O.length; c++) O[c][i] = (I[c] || I[0] || O[c])[i] * this.g; } return true; }
}
registerProcessor('gate', Gate);
