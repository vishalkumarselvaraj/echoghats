// The ear: BirdNET 2.4 running inside the browser, in the background so the page stays smooth.
// In:  3 seconds of sound, 48,000 numbers a second.  Out: a fingerprint of 1,024 numbers, the same kind the Week 3 notebook made.
importScripts('tf.min.js', 'tf-wasm.min.js');
const LEN = 144000, FRAMES = 511, BANDS = 96;
let net = null, mel = null;

async function grab(url, tell) { // download with progress, because the model is about 12 MB
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const read = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const {done, value} = await read.read(); if (done) break; parts.push(value); n += value.length; tell?.(n); }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return all;
}
async function numbers(name, tell) { // claude.ai does not serve .bin files, so there the same numbers come as text
  try { return await grab(name + '.bin', n => tell?.(n)); } catch (e) {}
  const text = JSON.parse(new TextDecoder().decode(await grab(name + '64.json', n => tell?.(n * .75))));
  const parts = text.map(t => Uint8Array.from(atob(t), c => c.charCodeAt(0))), all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return all;
}

// BirdNET looks at two pictures of the sound: low notes up to 3 kHz, and high notes from 0.5 to 15 kHz.
function maker(N, hop, bands, mag) {
  const bits = Math.log2(N), cos = new Float64Array(N / 2), sin = new Float64Array(N / 2), win = new Float64Array(N), rev = new Uint16Array(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < bits; b++) r = r << 1 | i >> b & 1; rev[i] = r; }
  const re = new Float64Array(N), im = new Float64Array(N), pow = 2 / (1 + Math.exp(mag));
  return (y, lo, gain, out, ch) => {
    for (let x = 0; x < FRAMES; x += 2) { // two frames in one go: one as the real part, one as the imaginary part
      const a = x * hop, b = a + hop, two = x + 1 < FRAMES;
      for (let i = 0; i < N; i++) { re[rev[i]] = ((y[a + i] - lo) * gain - 1) * win[i]; im[rev[i]] = two ? ((y[b + i] - lo) * gain - 1) * win[i] : 0; }
      for (let len = 2; len <= N; len *= 2) for (let i = 0, h = len / 2, st = N / len; i < N; i += len) for (let j = 0; j < h; j++) {
        const c = cos[j * st], q = sin[j * st], p = i + j, o = p + h, tr = re[o] * c - im[o] * q, ti = re[o] * q + im[o] * c;
        re[o] = re[p] - tr; im[o] = im[p] - ti; re[p] += tr; im[p] += ti;
      }
      for (let m = 0; m < BANDS; m++) { const [from, w] = bands[m]; let s = 0, t = 0;
        for (let i = 0; i < w.length; i++) { const k = from + i, z = N - k & N - 1; s += w[i] * (re[k] + re[z]) / 2; t += w[i] * (im[k] + im[z]) / 2; }
        const row = (BANDS - 1 - m) * FRAMES;
        out[(row + x) * 2 + ch] = Math.abs(s) ** pow; if (two) out[(row + x + 1) * 2 + ch] = Math.abs(t) ** pow; }
    }
  };
}
function picture(y) {
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < LEN; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i]; }
  const gain = 2 / (hi - lo + 1e-6), out = new Float32Array(BANDS * FRAMES * 2);
  mel[0](y, lo, gain, out, 0); mel[1](y, lo, gain, out, 1); return out;
}
async function fingerprint(y) {
  const a = tf.tensor4d(picture(y), [1, BANDS, FRAMES, 2]), b = net.predict(a), out = await b.data(); a.dispose(); b.dispose(); return out;
}

async function load() {
  tf.wasm.setWasmPaths(new URL('./', self.location.href).href);
  const total = 12290736, [info, head, bytes] = await Promise.all([fetch('net.json').then(r => r.json()), numbers('head'), numbers('net', n => postMessage({type: 'load', part: Math.min(1, n / total)}))]);
  for (const kind of ['wasm', 'webgl', 'cpu']) { try { if (await tf.setBackend(kind)) { await tf.ready(); break; } } catch (e) {} }
  net = await tf.loadLayersModel(tf.io.fromMemory({modelTopology: info.topology, weightSpecs: info.weights, weightData: bytes.buffer}));
  mel = [maker(2048, 278, info.mel.low, info.mag[0]), maker(1024, 280, info.mel.high, info.mag[1])];
  const t = performance.now(); await fingerprint(new Float32Array(LEN).map((_, i) => Math.sin(i * .3) * .1));
  postMessage({type: 'ready', engine: tf.getBackend(), ms: Math.round(performance.now() - t), head: head.buffer}, [head.buffer]);
}
const ready = load().catch(e => postMessage({type: 'fail', why: String(e?.message || e)}));

onmessage = async ({data}) => {
  await ready; if (!net) return;
  const t = performance.now();
  try { const f = await fingerprint(data.y); postMessage({type: 'print', id: data.id, f, ms: Math.round(performance.now() - t)}, [f.buffer]); }
  catch (e) { postMessage({type: 'print', id: data.id, f: null, why: String(e?.message || e)}); }
};
