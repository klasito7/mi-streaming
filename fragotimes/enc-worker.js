importScripts('lamejs.iife.js');
const s16 = f => { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const x = Math.max(-1, Math.min(1, f[i])); o[i] = x < 0 ? x * 32768 : x * 32767; } return o; };
onmessage = ({ data }) => {
  const enc = new lamejs.Mp3Encoder(2, data.rate, data.kbps);
  data.port.onmessage = e => { const u = e.data.end ? enc.flush() : enc.encodeBuffer(s16(e.data.l), s16(e.data.r)); if (u.length) { const c = new Uint8Array(u); postMessage(c, [c.buffer]); } if (e.data.end) { postMessage('end'); close(); } };
};
