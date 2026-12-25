{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const birdBy = Object.fromEntries(EVERY.map(b => [b.code, b]));
const fire = p => p.catch(e => console.warn(e));
const face = code => PHOTOS[code] ? `<img src="img/${code}-s.webp" alt="" loading="lazy" width="96" height="96">` : '<u class="nb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10l5-1a5 5 0 0 1 9 1c1 3 3 5 6 7-6 2-12 2-14-3L7 12Z"/></svg></u>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5Z"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6Z"/></svg>';

/* ---------- navigation ---------- */
const VIEWS = ['home', 'live', 'dashboard', 'birds', 'results'];
function show() {
  const h = location.hash.slice(1).replace('lab', 'live'), v = VIEWS.includes(h) ? h : 'home';
  VIEWS.forEach(n => $('#v-' + n).hidden = n !== v);
  document.body.dataset.view = v; stop();
  $$('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
  ({home: drawHome, live: self.EG?.openLive, dashboard: drawAll, results: drawLine}[v])?.();
}
addEventListener('hashchange', show);

/* ---------- sound: one player for the whole site ---------- */
const SR = 32000; let ac = null, src = null, onEnd = null, frame = null, t0 = 0, from = 0, stopAt = 0;
function stop() { if (src) { src.onended = null; try { src.stop(); } catch (e) {} src = null; } const f = onEnd; onEnd = frame = null; if (f) f(); }
function playSound(y, a, b, tick, end) {
  stop(); ac ||= new (window.AudioContext || window.webkitAudioContext)(); fire(ac.resume());
  const buf = ac.createBuffer(1, y.length, SR); buf.copyToChannel(y, 0);
  src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start(0, a, b - a);
  t0 = ac.currentTime; from = a; stopAt = b; src.onended = stop; frame = tick; onEnd = end; requestAnimationFrame(beat);
}
function beat() { if (!src || !frame) return; frame(Math.min(stopAt, from + ac.currentTime - t0)); requestAnimationFrame(beat); }
async function decode(bytes, most = 60) {
  const b = await new OfflineAudioContext(1, 1, SR).decodeAudioData(bytes), n = Math.min(b.length, most * SR), y = new Float32Array(n);
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) y[i] += d[i] / b.numberOfChannels; }
  return {y, full: b.duration};
}
const loaded = {};
const call = code => loaded[code] ||= fetch(CALLS[code].file).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => decode(b)).then(d => d.y);
function sample() { // computer-made whistles, so the lab opens with something to look at
  const n = 12 * SR, y = new Float32Array(n); let seed = 7, low = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < n; i++) { const r = rnd(); low += (r - low) * .03; y[i] = low * .16 + r * .008; }
  const note = (t, d, f1, f2, wob, a) => { let ph = 0; for (let i = 0, m = d * SR | 0; i < m; i++) { const p = i / m; ph += 2 * Math.PI * (f1 + (f2 - f1) * p + wob * Math.sin(p * 28)) / SR; y[(t * SR | 0) + i] += a * Math.sin(Math.PI * p) ** .6 * (Math.sin(ph) + .22 * Math.sin(2 * ph)); } };
  for (const b of [.4, 3.3, 6.4, 9.3]) { note(b, .32, 2300, 3400, 0, .3); note(b + .42, .5, 3600, 2500, 160, .32); note(b + 1.02, .22, 2700, 4300, 0, .28); for (let j = 0; j < 5; j++) note(b + 1.4 + j * .15, .1, 5200, 4300, 0, .2); }
  return y;
}
function spectro(y, W, H, {lo = 150, hi = 14000, N = 1024, flat = false} = {}) {
  const bits = Math.log2(N), cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), win = new Float32Array(N), rev = new Uint16Array(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < bits; b++) r = r << 1 | i >> b & 1; rev[i] = r; }
  const mel = f => 2595 * Math.log10(1 + f / 700), inv = m => 700 * (10 ** (m / 2595) - 1), a = mel(lo), z = mel(hi), out = new Float32Array(W * H), re = new Float32Array(N), im = new Float32Array(N); let mx = -1e9;
  const bin = Array.from({length: H}, (_, r) => inv(z - (z - a) * r / (H - 1)) * N / SR);
  for (let x = 0; x < W; x++) { const s = Math.round(x / W * y.length) - N / 2;
    for (let i = 0; i < N; i++) { const v = y[s + i] || 0; re[rev[i]] = v * win[i]; } im.fill(0);
    for (let len = 2; len <= N; len *= 2) for (let i = 0, h = len / 2, st = N / len; i < N; i += len) for (let j = 0; j < h; j++) { const c = cos[j * st], q = -sin[j * st], p = i + j, o = p + h, tr = re[o] * c - im[o] * q, ti = re[o] * q + im[o] * c; re[o] = re[p] - tr; im[o] = im[p] - ti; re[p] += tr; im[p] += ti; }
    for (let r = 0; r < H; r++) { const b = bin[r], i = b | 0, f = b - i, p = (re[i] ** 2 + im[i] ** 2) * (1 - f) + (re[i + 1] ** 2 + im[i + 1] ** 2) * f, v = 10 * Math.log10(p + 1e-9); out[r * W + x] = v; if (v > mx) mx = v; } }
  if (flat) { mx = 0; for (let r = 0; r < H; r++) { const m = out.slice(r * W, r * W + W).sort()[W >> 1]; for (let x = r * W; x < r * W + W; x++) out[x] -= m; } } // take out the steady noise of each row
  return {out, mx};
}
const RAMP = [[4, 16, 11], [9, 58, 52], [17, 122, 112], [78, 199, 176], [186, 243, 222], [255, 255, 240]];
function paint(c, y, W, H, view = {}) {
  const {out, mx} = spectro(y, W, H, view), low = view.flat ? 3 : mx - (view.floor || 62), span = view.flat ? 24 : (view.floor || 62) - 4, g = c.getContext('2d'); c.width = W; c.height = H; const im = g.createImageData(W, H);
  for (let i = 0; i < out.length; i++) { const v = Math.max(0, Math.min(.9999, (out[i] - low) / span)) * 5, k = v | 0, f = v - k; for (let j = 0; j < 3; j++) im.data[i * 4 + j] = RAMP[k][j] + (RAMP[k + 1][j] - RAMP[k][j]) * f; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
}
// A small player card: button, name, and the sound drawn as a picture.
function mount(box, code, line, tick) {
  box.innerHTML = `<div class="row"><button class="pp" aria-label="Play the call">${PLAY}</button><div>${line}</div></div><div class="strip"><canvas></canvas><i></i></div>`;
  const b = box.querySelector('.pp'), c = box.querySelector('canvas'), i = box.querySelector('i');
  const end = () => { b.innerHTML = PLAY; b.setAttribute('aria-label', 'Play the call'); i.style.opacity = 0; };
  const go = at => call(code).then(y => { playSound(y, at, y.length / SR, t => { i.style.opacity = 1; i.style.left = t / (y.length / SR) * 100 + '%'; tick?.(y, t); }, end); b.innerHTML = STOP; b.setAttribute('aria-label', 'Stop'); }).catch(() => { box.querySelector('span').textContent = 'This sound could not load. Reload the page to try again.'; });
  b.onclick = () => b.innerHTML === STOP || src && onEnd === end ? stop() : go(0);
  box.querySelector('.strip').onclick = e => call(code).then(y => { const r = c.getBoundingClientRect(); go(Math.max(0, (e.clientX - r.left) / r.width * y.length / SR - .01)); });
  call(code).then(y => paint(c, y, 480, 96, CALLS[code].view)).catch(() => {});
}

/* ---------- home ---------- */
const STAR = ['mawthr1', 'crfbar1', 'niwpig1', ...Object.keys(CALLS)].find(c => CALLS[c]);
// "Hear a real call": the song's own spectrogram flows across the photo, behind the words and the bird.
const air = $('#air'), PPS = 170; let rib = null, ribAt = 0;
function makeRib(y) { // follow the loudest pitch at each moment and draw it as one smooth line
  const H = 380, W = y.length / SR * PPS | 0, {out, mx} = spectro(y, W, H, {lo: 1150, hi: 3700}), c = document.createElement('canvas'), g = c.getContext('2d'), lines = []; c.width = W; c.height = H;
  for (let x = 0, now = null; x < W; x++) { let b = 0, v = -1e9; for (let r = 6; r < H - 6; r++) if (out[r * W + x] > v) { v = out[r * W + x]; b = r; }
    const a = Math.min(1, (v - mx + 30) / 26); if (a <= 0) { now = null; continue; }
    if (!now || Math.abs(b - now.at(-1)[1]) > 22) lines.push(now = []); now.push([x, b, a]); }
  g.strokeStyle = '#d3fff3'; g.lineCap = 'round';
  for (const l of lines.filter(l => l.length > 9)) { const s = l.map((p, i) => { const n = l.slice(Math.max(0, i - 8), i + 9); return [p[0], n.reduce((m, q) => m + q[1], 0) / n.length, n.reduce((m, q) => m + q[2], 0) / n.length]; });
    for (let i = 1; i < s.length; i++) { g.lineWidth = 2 + 8 * s[i][2] * Math.min(1, i / 8, (s.length - i) / 8); g.beginPath(); g.moveTo(s[i - 1][0], s[i - 1][1]); g.lineTo(s[i][0], s[i][1]); g.stroke(); } }
  const b = document.createElement('canvas'), q = b.getContext('2d'); b.width = W; b.height = H; q.filter = 'blur(14px)'; q.drawImage(c, 0, 0); q.filter = 'blur(5px)'; q.drawImage(c, 0, 0); q.filter = 'none'; q.drawImage(c, 0, 0);
  return b;
}
function drawRib(t, a) {
  const w = air.clientWidth, h = air.clientHeight, g = air.getContext('2d'); if (air.width !== w || air.height !== h) { air.width = w; air.height = h; }
  g.clearRect(0, 0, w, h); if (a <= 0 || !w) return;
  const r = $('.hero h1').getBoundingClientRect(), pps = Math.max(110, w / 5.2);
  g.globalAlpha = a; g.drawImage(rib, w - t * pps, r.top - air.getBoundingClientRect().top - r.height * .1, rib.width / PPS * pps, r.height * 1.25);
}
if (STAR) {
  const b = $('#hear'), p = $('#heroTxt'), label = b.innerHTML, say = p.innerHTML; b.hidden = false;
  const end = () => { b.innerHTML = label; p.innerHTML = say; if (calm) return; const s = performance.now(), from = ribAt; const f = n => { const q = (n - s) / 1200; drawRib(from + q * 1.2, 1 - q); if (q < 1 && !src) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  b.onclick = () => src ? stop() : call(STAR).then(y => { if (!calm) rib ||= makeRib(y); playSound(y, 0, y.length / SR, t => { ribAt = t; if (!calm) drawRib(t, 1); }, end); b.innerHTML = STOP + 'Stop'; p.innerHTML = `You are hearing a real ${birdBy[STAR].name}. ${esc(CALLS[STAR].note)}.${calm ? '' : ' The glowing lines are its notes.'}`; }).catch(() => p.textContent = 'This sound could not load. Reload the page to try again.');
}

const WAVE = '<svg class="wv" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="currentColor" stroke-width="3" stroke-linecap="round">' + [14, 30, 52, 24, 40, 66, 34, 18, 44, 58, 28, 12].map((v, i) => `<path d="M${6 + i * 8} ${40 - v / 2}v${v}"/>`).join('') + '</g></svg>';
const cardOf = b => `<button class="card${PHOTOS[b.code] ? '' : ' np'}" data-c="${b.code}">${PHOTOS[b.code] ? `<img src="img/${b.code}.webp" alt="${b.name}" loading="lazy" style="object-position:${PHOTOS[b.code].focus}">` : WAVE}${b.endemic ? '<s>Endemic</s>' : ''}${CALLS[b.code] ? `<em aria-label="Has a call to hear">${PLAY}</em>` : ''}<div><b>${b.name}</b>${b.ta ? `<span class="ta" lang="ta">${b.ta}</span>` : ''}</div></button>`;
const order = ['mawthr1', 'maghor2', 'crfbar1', 'whbtre1', 'bkcbul1', 'crbsun2'];
const reelBirds = [...order.map(c => birdBy[c]), ...BIRDS.filter(b => !order.includes(b.code))].filter(b => PHOTOS[b.code]);
$('#reel').innerHTML = reelBirds.map(cardOf).join('');
const step = d => { const r = $('#reel'); r.scrollBy({left: d * Math.max(260, r.clientWidth * .7), behavior: calm ? 'auto' : 'smooth'}); };
$('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#reel').onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } };
$('#sayBirds').innerHTML = ['maghor2', 'mawthr1', 'crfbar1'].filter(c => PHOTOS[c]).map(face).join('');
$('#flow').innerHTML = [
 ['Listen', 'The recording is cut into pieces of 3 seconds.', '<canvas id="f1"></canvas>'],
 ['Draw', 'Each sound becomes a picture. Bright lines are the bird’s song.', '<canvas id="f2"></canvas>'],
 ['Fingerprint', 'BirdNET turns the sound into 1,024 numbers. Same bird, similar numbers.', '<canvas id="f3"></canvas>'],
 ['Compare', 'It looks for the closest ID card among 104 birds.', `<div class="v duo">${['crfbar1', 'mawthr1', 'maghor2'].map(c => `<img src="img/${c}-s.webp" alt="" loading="lazy">`).join('')}</div>`],
 ['Answer', 'Close enough gets a name. Too far gets “Unknown?”.', '<div class="v ans"><i>Malabar Barbet</i><i>Unknown?</i></div>']
].map(s => `<li>${s[2]}<div><b>${s[0]}</b><span>${s[1]}</span></div></li>`).join('');
const TINY = '<svg viewBox="0 0 24 20"><path d="M1 8.5 6 7a5 5 0 0 1 9-.6c1.200 3.400 3.800 5.400 8 7.100-6.500 2.200-13 2-15-3.200L5.500 10Z"/><path d="M12 14l-1 5M15 14.500 14.500 19" stroke="currentColor" stroke-width="0"/></svg>';
$('#flock').innerHTML = Array.from({length: 100}, (_, i) => i < 18 ? TINY.replace('<svg', '<svg class="on"') : TINY).join('');
$('#truthPic').src = SCENE.truth; $('#whyPic').src = SCENE.why;
let homeDone = false;
function drawHome() {
  if (homeDone) return; homeDone = true;
  (STAR ? call(STAR) : Promise.reject()).then(y => [y, `Drawn from a real ${birdBy[STAR].name} call, recorded by ${CALLS[STAR].by}. The picture in step 3 is only a sketch.`]).catch(() => [sample(), 'Drawn from a computer-made test sound, not a real bird.']).then(([y, note]) => {
    $('#stepSrc').textContent = note;
    paint($('#stepSpec'), y, 1500, 230, {lo: 700, hi: 7000, floor: 56});
    const at = Math.max(0, Math.min(8.4, y.length / SR - 3)) * SR | 0, first = y.subarray(at, at + 3 * SR), w = 300, h = 120; // the busiest 3 seconds of the song
    paint($('#saySpec'), first, 200, 90, {lo: 1100, hi: 5000, floor: 50}); paint($('#f2'), first, w, h, {lo: 900, hi: 6000, floor: 52});
    const c = $('#f1'), g = c.getContext('2d'); c.width = 480; c.height = 240; let top = .001; const pk = Array.from({length: 48}, (_, i) => { let m = 0; for (let j = i * first.length / 48 | 0; j < (i + 1) * first.length / 48; j++) m = Math.max(m, Math.abs(first[j])); top = Math.max(top, m); return m; });
    g.fillStyle = '#a5efdb'; pk.forEach((m, i) => { const v = 8 + m / top * 180; g.beginPath(); g.roundRect(8 + i * 9.8, 120 - v / 2, 5.6, v, 3); g.fill(); });
    const k = $('#f3'), q = k.getContext('2d'), s = spectro(first, 64, 16); k.width = 512; k.height = 256; 
    for (let r = 0; r < 16; r++) for (let x = 0; x < 64; x++) { const v = Math.abs(Math.sin(s.out[r * 64 + x] * 12.9)); q.fillStyle = `rgba(165,239,219,${.08 + v ** 3 * .92})`; q.fillRect(x * 8 + 1, r * 16 + 1, 6, 14); }
  });
}

/* ---------- dashboard data ---------- */
let db = null, imports = [], labels = {}, shown = 25, liveOne = null;
// On claude.ai the page has a small database. On any other website, results are kept in this browser instead.
const here = !self.claude, KEY = 'echoghats';
const keepHere = () => { if (!here) return true; try { localStorage.setItem(KEY, JSON.stringify({imports, labels})); return true; } catch (e) { return false; } };
if (here) try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) { imports = o.imports || []; labels = o.labels || {}; } } catch (e) {}
const all = () => imports.length ? imports.flatMap(i => i.rows) : DEMO;
const keyOf = r => [r.file, r.site, r.when, r.start].join('|');
const taOf = r => birdBy[r.code]?.ta || '';
const finalName = r => labels[keyOf(r)]?.name || r.name;
const isOpen = r => r.unknown && !labels[keyOf(r)];

function filtered() {
  const q = $('#q').value.trim().toLowerCase(), f = $('#fFile').value, b = $('#fBird').value, s = $('#fStat').value;
  return all().filter(r => (!f || r.file === f) && (!b || finalName(r) === b) && (!s || (s === 'u') === isOpen(r)) &&
    (!q || [finalName(r), taOf(r), r.file, r.site].join(' ').toLowerCase().includes(q)));
}
// Project rule: join the same bird on the same recording when the silence between pieces is 10 seconds or less.
function events(rows) {
  const last = {}; let n = 0;
  [...rows].filter(r => !isOpen(r)).sort((a, b) => a.start - b.start).forEach(r => {
    const k = [r.file, r.site, r.when, finalName(r)].join('|');
    if (!(k in last) || r.start - (last[k] + 3) > 10) n++;
    last[k] = r.start;
  });
  return n;
}
const count = (rows, f) => { const m = new Map(); rows.forEach(r => m.set(f(r), (m.get(f(r)) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
function options(sel, first, vals) {
  const old = sel.value; sel.innerHTML = `<option value="">${first}</option>` + vals.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
  if (vals.includes(old)) sel.value = old;
}
const who = (name, extra = '') => { const b = EVERY.find(x => x.name === name); return `<div class="who">${name === 'Unknown?' ? '<u>?</u>' : face(b?.code)}<div>${esc(name)}${extra || (b?.ta ? `<small class="ta" lang="ta">${b.ta}</small>` : '')}</div></div>`; };
function drawAll() {
  if ($('#v-dashboard').hidden) return;
  options($('#fFile'), 'All recordings', count(all(), r => r.file).map(x => x[0]));
  options($('#fBird'), 'All birds', count(all(), finalName).map(x => x[0]).sort());
  $('#srcNote').textContent = imports.length ? `Showing your ${all().length.toLocaleString('en-IN')} saved results.` : 'Showing the Week 6 demo: one Nilgiri Wood-Pigeon recording from BirdCLEF. It shows how the app works. It is not an accuracy score.';
  const rows = filtered(), un = rows.filter(isOpen).length, shownName = r => isOpen(r) ? 'Unknown?' : finalName(r);
  const names = new Set(rows.filter(r => !isOpen(r)).map(finalName));
  $('#kpis').innerHTML = [[rows.length, 'pieces of 3 seconds'], [names.size, 'different birds'], [events(rows), 'calling events (gaps up to 10 s joined)'], [un, '“Unknown?” to check']].map(k => `<div><b>${k[0].toLocaleString('en-IN')}</b><span>${k[1]}</span></div>`).join('');
  drawMap(rows); drawLane(rows, shownName);
  const per = count(rows, shownName), mx = per[0]?.[1] || 1, top = per.find(p => p[0] !== 'Unknown?'), tb = top && EVERY.find(b => b.name === top[0]);
  $('#most').innerHTML = top ? `${tb && PHOTOS[tb.code] ? `<img src="img/${tb.code}.webp" alt="${tb.name}" style="object-position:${PHOTOS[tb.code].focus}">` : ''}<div>Heard most, ${top[1]} of ${rows.length} pieces<b>${esc(top[0])}</b>${tb?.ta ? `<span class="ta" lang="ta">${tb.ta}</span>` : ''}</div>` : '<div>No named bird in these results yet.</div>';
  $('#perBird').innerHTML = per.slice(0, 7).map(([n, c]) => `<div class="pb">${who(n)}<div class="b"><i class="${n === 'Unknown?' ? 'u' : ''}" style="width:calc((100% - 50px)*${c / mx})"></i><b>${c}</b></div></div>`).join('') + (per.length > 7 ? `<p class="small">And ${per.length - 7} more birds in the table below.</p>` : '') || '<p class="small">No results match these filters.</p>';
  $('#rows').innerHTML = rows.slice(0, shown).map(r => {
    const lab = labels[keyOf(r)], v = [
      who(shownName(r), lab ? '<small>named by you</small>' : `<small class="sub">${esc(r.file)}</small>`),
      `<span class="sim"><i style="--w:${Math.max(0, Math.min(1, r.sim)) * 100}%;--c:var(${r.unknown ? '--coral' : '--teal'})"></i>${r.sim.toFixed(3)}</span>`,
      `${r.start} s`, esc(r.file), esc(r.site || '–'), esc(r.when || '–')];
    return `<tr>${v.map(x => `<td>${x}</td>`).join('')}</tr>`;
  }).join('') || '<tr><td colspan="6">No results match these filters.</td></tr>';
  $('#more').hidden = rows.length <= shown;
  drawQueue();
}
['q', 'fFile', 'fBird', 'fStat'].forEach(i => $('#' + i).addEventListener('input', () => { shown = 25; drawAll(); }));
$('#more').onclick = () => { shown += 100; drawAll(); };

// Sounds for the dashboard: the demo recording comes with the page, your own stay in this browser until you close it.
const sounds = {}, soundOf = file => file === 'XC122770.ogg' && CALLS.niwpig1 ? call('niwpig1') : sounds[file] ? Promise.resolve(sounds[file]) : null;
let want = ''; const isLive = r => r.site === 'Live microphone'; // the sound of a live session is not kept after the page closes
const askSound = file => { want = file; $('#snd').click(); };
$('#snd').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('#laneInfo').textContent = 'Reading ' + f.name; try { sounds[want] = (await decode(await f.arrayBuffer(), 600)).y; drawAll(); } catch (x) { $('#laneInfo').textContent = `This browser could not open ${f.name}. Try a WAV or MP3 file.`; } };
function drawLane(rows, shownName) {
  const file = $('#fFile').value || rows[0]?.file, first = rows.find(r => r.file === file);
  const rs = rows.filter(r => r.file === file && r.when === first.when && r.site === first.site).sort((a, b) => a.start - b.start), snd = first && soundOf(file);
  $('#heardS').textContent = first ? `Recording ${file}. ${file === 'XC122770.ogg' && snd ? 'The dark strip is its sound, and each small arch is one deep “hoo” of the pigeon. ' : ''}Each block is one 3-second piece. ${snd ? 'Press it to hear that piece.' : 'Press it to see its score.'}` : 'No results match these filters.';
  if (!first) { $('#lane').innerHTML = ''; return; }
  const end = Math.max(...rs.map(r => r.start)) + 3, by = count(rs, shownName).slice(0, 8);
  const st = [3, 6, 15, 30, 60, 120, 300, 600, 1800, 3600].find(s => end / s <= (innerWidth < 600 ? 5 : 8)) || end / 6, tk = []; for (let t = 0; t <= end + .01; t += st) tk.push(t);
  $('#lane').innerHTML = '<div class="lane">' + (snd ? `<div class="who"><button class="pp" id="lanePlay" aria-label="Play this recording">${PLAY}</button><div>Hear it</div></div><div class="t rec"><canvas></canvas></div>` : isLive(first) ? '' : `<div class="who"><div>Hear it</div></div><div class="t rec ask"><button class="btn glass" id="laneAsk">Choose this sound file</button></div>`) +
    by.map(([n]) => `${who(n, ' ')}<div class="t">${rs.map((r, i) => shownName(r) === n ? `<button data-i="${i}" class="${isOpen(r) ? 'u' : ''}" style="left:${r.start / end * 100}%;width:${3 / end * 100}%" aria-label="${esc(n)} at ${r.start} seconds, similarity ${r.sim.toFixed(3)}"></button>` : '').join('')}</div>`).join('') +
    `<div></div><div class="ticks">${tk.map(t => `<i style="left:${t / end * 100}%">${Math.round(t)} s</i>`).join('')}</div><i class="now" hidden></i></div><p id="laneInfo" class="small" role="status"></p>`;
  const lane = $('#lane').firstChild, now = lane.querySelector('.now'), strip = lane.querySelector('.rec'); let on = false;
  const say = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const r = rs[b.dataset.i]; $('#laneInfo').textContent = `${r.start} to ${r.start + 3} s: ${isOpen(r) ? 'Unknown?, closest is ' + (birdBy[r.closest]?.name || r.closest) : finalName(r)}, similarity ${r.sim.toFixed(3)}`; return r; };
  const play = (a, b) => soundOf(file).then(y => { b = Math.min(b, y.length / SR); if (a >= b) return; const bt = lane.querySelector('#lanePlay'); playSound(y, a, b, t => { now.hidden = false; now.style.left = strip.offsetLeft + t / end * strip.offsetWidth + 'px'; }, () => { on = false; now.hidden = true; bt.innerHTML = PLAY; bt.setAttribute('aria-label', 'Play this recording'); }); on = true; bt.innerHTML = STOP; bt.setAttribute('aria-label', 'Stop'); }).catch(() => $('#laneInfo').textContent = 'This sound could not load. Reload the page to try again.');
  ['pointerover', 'focusin'].forEach(t => lane.addEventListener(t, say));
  lane.addEventListener('click', e => { const r = say(e); if (r && snd) play(r.start, r.start + 3); });
  if (!snd) { if (!isLive(first)) $('#laneAsk').onclick = () => askSound(file); return; }
  $('#lanePlay').onclick = () => on ? stop() : play(0, end);
  strip.onclick = e => { const b = strip.getBoundingClientRect(); play((e.clientX - b.left) / b.width * end, end); };
  snd.then(y => { const c = strip.firstChild, z = y.subarray(0, end * SR); c.style.width = z.length / SR / end * 100 + '%'; paint(c, z, 760, 110, file === 'XC122770.ogg' ? CALLS.niwpig1.view : {flat: true, hi: 10000}); }).catch(() => {});
}

/* ---------- map ---------- */
const PLACES = [[75.78, 11.25, 'Kozhikode', 1], [76.27, 9.96, 'Kochi', 1], [76.96, 11.01, 'Coimbatore'], [78.12, 9.92, 'Madurai'], [76.64, 12.3, 'Mysuru'], [77.63, 9.51, 'Srivilliputhur']];
function drawMap(rows) {
  const s = $('#map'), w = s.clientWidth, h = s.clientHeight; if (!w) return;
  const k = Math.max(Math.min(w / 4.4, h / 3.5), h / 5.8, w / 7.4), cx = 76.75, cy = 10.62, X = o => w / 2 + (o - cx) * k * .982, Yy = a => h / 2 - (a - cy) * k;
  const path = r => 'M' + r.map(p => X(p[0]).toFixed(1) + ' ' + Yy(p[1]).toFixed(1)).join('L') + 'Z';
  const spots = new Map(); let off = 0, none = 0;
  rows.forEach(r => { if (r.lat == null || r.lon == null) { none++; return; } const x = X(r.lon), y = Yy(r.lat); if (x < 0 || y < 0 || x > w || y > h) { off++; return; } const id = r.lat.toFixed(3) + ',' + r.lon.toFixed(3); (spots.get(id) || spots.set(id, {x, y, rows: []}).get(id)).rows.push(r); });
  const inside = p => X(p[0]) > 10 && X(p[0]) < w - 90 && Yy(p[1]) > 14 && Yy(p[1]) < h - 14;
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = `<g fill="#17392d" stroke="#2f5a4a" stroke-width="1">${Object.values(MAP.states).flat().map(r => `<path d="${path(r)}"/>`).join('')}</g>
   <g fill="#2f8a6a" opacity=".62">${MAP.ghats.map(r => `<path d="${path(r)}"/>`).join('')}</g><g fill="#eaf4ee">
   ${PLACES.filter(inside).map(p => `<circle cx="${X(p[0])}" cy="${Yy(p[1])}" r="3"/><text x="${X(p[0]) + (p[3] ? -8 : 8)}" y="${Yy(p[1]) + 5}" font-size="15"${p[3] ? ' text-anchor="end"' : ''}>${p[2]}</text>`).join('')}
   ${[[76.98, 10.44, 'Anamalai Hills'], [77.5, 10.2, 'Palani Hills']].map(p => `<path d="M${X(p[0]) - 10} ${Yy(p[1]) + 7}l10 -17 10 17Z" fill="#a5efdb"/><text x="${X(p[0]) + 14}" y="${Yy(p[1]) + 5}" font-size="15" font-weight="600">${p[2]}</text>`).join('')}</g>
   ${[...spots.values()].map(p => { const r = Math.min(36, 15 + Math.sqrt(p.rows.length) * 2.4), t = `${p.rows[0].site || 'No site name'}: ${p.rows.length} pieces, ${count(p.rows, finalName).slice(0, 3).map(c => c[0]).join(', ')}`; return `<g tabindex="0" role="img" aria-label="${esc(t)}" data-t="${esc(t)}" style="cursor:pointer"><circle cx="${p.x}" cy="${p.y}" r="${r + 11}" fill="#ff7353" opacity=".28"/><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="#ff7353"/><text x="${p.x}" y="${p.y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#0c241c">${p.rows.length}</text></g>`; }).join('')}`;
  const base = [imports.length ? 'Coral circles show how many pieces came from each place.' : 'The coral pin was typed in to test the map. It is not where the bird was recorded.', 'Triangles: hills where the exam recordings were made (approximate).', off ? `${off} pieces are outside this map.` : '', none ? `${none} pieces have no location.` : ''].filter(Boolean).join(' ');
  $('#mapNote').textContent = base;
  s.querySelectorAll('g[data-t]').forEach(g => { const on = () => $('#mapNote').textContent = g.dataset.t; g.onpointerenter = on; g.onfocus = on; g.onclick = on; g.onpointerleave = () => $('#mapNote').textContent = base; });
}
let mapW = 0; const mapRO = new ResizeObserver(() => { const w = $('#map').clientWidth; if (w && w !== mapW) { mapW = w; drawMap(filtered()); } }); mapRO.observe($('#map'));

/* ---------- review queue ---------- */
function drawQueue() {
  const un = all().filter(r => r.unknown), open = un.filter(isOpen), done = un.length - open.length, q = $('#queue');
  $('#copyLabels').hidden = !done;
  q.innerHTML = (un.length ? `<p>${open.length} to check, ${done} named.</p>` : '<p class="empty">Nothing to check. All 8 pieces in this demo were close enough to an ID card. When you add your own results, the unsure ones will show up here.</p>'.replace(/ All 8.*?card\./, m => imports.length ? '' : m)) +
    `<datalist id="names">${EVERY.map(b => `<option value="${b.name}">`).join('')}</datalist>` +
    open.slice(0, 8).map((r, i) => `<form class="q" data-i="${i}"><div><strong>${esc(r.file)}</strong>, ${r.start} to ${r.start + 3} s<br>Closest: ${esc(birdBy[r.closest]?.name || r.closest)} (${r.sim.toFixed(3)})${soundOf(r.file) || !isLive(r) ? `<br><button type="button" class="btn line hearq">${soundOf(r.file) ? PLAY + 'Listen' : 'Choose the sound file'}</button>` : ''}</div><label>Which bird is it?<input id="lab${i}" list="names" required maxlength="80" autocomplete="off"></label><button class="btn dark">Save name</button></form>`).join('') +
    (open.length > 8 ? `<p>${open.length - 8} more after these.</p>` : '') + (done ? '<p><button class="btn line" id="undo">Undo last name</button></p>' : '');
  q.querySelectorAll('form').forEach(f => f.onsubmit = e => { e.preventDefault(); const r = open[f.dataset.i], name = f.querySelector('input').value.trim(); if (name) setLabel(keyOf(r), {name, file: r.file, start: r.start, at: Date.now()}); });
  q.querySelectorAll('.hearq').forEach(b => { const r = open[b.closest('form').dataset.i], s = soundOf(r.file); b.onclick = () => s ? s.then(y => playSound(y, Math.min(r.start, y.length / SR - .1), Math.min(r.start + 3, y.length / SR), null, null)) : askSound(r.file); });
  if (done) $('#undo').onclick = () => { const k = Object.keys(labels).filter(k => un.some(r => keyOf(r) === k)).sort((a, b) => labels[b].at - labels[a].at)[0]; setLabel(k, null); };
}
const idOf = k => { let h = 5381, g = 52711; for (const c of k) { h = (h * 33 ^ c.codePointAt(0)) >>> 0; g = (g * 31 + c.codePointAt(0)) >>> 0; } return h.toString(36) + g.toString(36); };
function setLabel(k, v) {
  if (v) labels[k] = v; else delete labels[k];
  keepHere(); drawAll();
  if (db) { const d = db.doc('labels/' + idOf(k)); fire(v ? d.set({key: k, ...v}) : d.delete()); }
}
const cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
$('#copyLabels').onclick = e => copy(e.currentTarget, 'file_name,clip_start_s,label\n' + Object.values(labels).map(l => [l.file, l.start, l.name].map(cell).join(',')).join('\n'));
function copy(b, t) { const o = b.textContent; navigator.clipboard.writeText(t).then(() => 'Copied', () => 'Copy was blocked').then(m => { b.textContent = m; setTimeout(() => b.textContent = o, 1600); }); }

/* ---------- adding results ---------- */
function parseCSV(t) {
  const out = [[]]; let c = '', q = false; t = t.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < t.length; i++) { const h = t[i];
    if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; }
    else if (h === '"') q = true; else if (h === ',') { out.at(-1).push(c); c = ''; } else if (h === '\n') { out.at(-1).push(c); c = ''; out.push([]); } else c += h; }
  out.at(-1).push(c); return out.filter(r => r.length > 1);
}
function addCSV(text, name) {
  const msg = m => $('#impMsg').textContent = m, t = parseCSV(text), head = (t.shift() || []).map(h => h.trim());
  const miss = ['file_name', 'clip_start_s', 'common_name', 'similarity'].filter(c => !head.includes(c));
  if (miss.length) return msg(`This file is missing these columns: ${miss.join(', ')}. Use the CSV made by the code in step 2.`);
  const have = new Set(imports.flatMap(i => i.rows).map(keyOf)), num = v => v === '' || v == null || !isFinite(v) ? null : +v; let same = 0, bad = 0; const rows = [];
  for (const l of t) { const o = Object.fromEntries(head.map((h, i) => [h, l[i] ?? ''])), start = num(o.clip_start_s), sim = num(o.similarity);
    if (start == null || sim == null) { bad++; continue; }
    const r = {start, sim, code: o.code || '', closest: o.closest_code || o.code || '', name: o.common_name, unknown: o.is_unknown ? +o.is_unknown === 1 : o.code === 'unknown', file: o.file_name, site: o.site || '', lat: num(o.lat), lon: num(o.lon), when: o.created_at || ''};
    if (have.has(keyOf(r))) { same++; continue; } have.add(keyOf(r)); rows.push(r); }
  if (!rows.length) return msg(same ? 'These results are already on the dashboard.' : 'No results found in this file.');
  for (let i = 0; i < rows.length; i += 800) { const one = {id: idOf(name + Date.now() + i), name, at: Date.now() + i, rows: rows.slice(i, i + 800)}; imports.push(one); if (db) saveImp(one); }
  const kept = db || here && keepHere();
  msg(`Added ${rows.length} results.${same ? ` Skipped ${same} already here.` : ''}${bad ? ` Skipped ${bad} rows without a time or score.` : ''}${kept ? here ? ' They are saved in this browser.' : '' : ' They stay until you close this page, because saving is not available here.'}`);
  drawImps(); drawAll();
}
const saveImp = o => db.doc('imports/' + o.id).set({name: o.name, at: o.at, rows: JSON.stringify(o.rows)}).catch(() => $('#impMsg').textContent = 'The results show now, but could not be saved for next time.');
function drawImps() {
  $('#impList').innerHTML = imports.map((m, i) => `<div class="imp"><span>${esc(m.name)}, ${m.rows.length} results</span><button class="btn line" data-r="${i}">Remove</button></div>`).join('');
  $$('#impList button').forEach(b => b.onclick = () => { const [m] = imports.splice(+b.dataset.r, 1); if (db) fire(db.doc('imports/' + m.id).delete()); keepHere(); $('#impMsg').textContent = `Removed ${m.name}.`; drawImps(); drawAll(); });
}
$('#openImport').onclick = () => { $('#impMsg').textContent = ''; drawImps(); $('#impD').showModal(); };
$('#copyCode').onclick = e => copy(e.currentTarget, $('#code').textContent);
$('#csv').onchange = async e => { const f = e.target.files[0]; if (f) addCSV(await f.text(), f.name); e.target.value = ''; };
$('#pasteGo').onclick = () => { addCSV($('#paste').value, 'Pasted results'); };
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));

// A live session saves itself while it runs: at the first answer, then after every tenth one, and at the end.
function liveLog(name) {
  let one = null, busy = false, again = false;
  const write = async () => { if (!one) return; if (here) return keepHere(); if (!db) return; if (busy) { again = true; return; } busy = true; do { again = false; await saveImp(one); } while (again); busy = false; };
  return {add(r) { if (!one || one.rows.length >= 900) { write(); imports.push(liveOne = one = {id: idOf(name + Date.now()), name, at: Date.now(), rows: []}); } one.rows.push(r); if (one.rows.length % 10 === 1) write(); drawAll(); }, done() { write(); liveOne = null; drawAll(); }};
}
// ID cards made on the Live page are kept in parts, because one saved item can hold only 256 KB.
const cardParts = [0, 1, 2, 3, 4, 5, 6, 7];
async function keepCards(p) {
  try {
    if (here) localStorage.setItem(KEY + '-cards', JSON.stringify(p));
    else if (db) { for (let i = 0; i < p.data.length; i++) await db.doc('cards/part' + i).set({i, n: p.data.length, data: p.data[i], ...(i ? {} : {codes: p.codes, names: p.names, from: p.from})}); } else throw 0;
    return 'Saved. You do not need to do this again' + (here ? ' in this browser.' : '.');
  } catch (e) { return 'The ID cards work now, but could not be saved for next time.'; }
}
function dropCards() { if (here) try { localStorage.removeItem(KEY + '-cards'); } catch (e) {} else if (db) cardParts.forEach(i => fire(db.doc('cards/part' + i).delete())); }
const readCards = async () => { // the parts, put back together
  if (here) return JSON.parse(localStorage.getItem(KEY + '-cards'));
  const parts = (await db.collection('cards').get()).docs.map(d => d.data()).sort((a, b) => a.i - b.i); return parts.length && parts.length === parts[0].n ? {codes: parts[0].codes, names: parts[0].names, from: parts[0].from, data: parts.map(x => x.data)} : null;
};

window.claude?.use?.('db').then(d => {
  if (!d) return; db = d; readCards().then(p => { if (p) self.EG.useCards ? self.EG.useCards(p) : self.EG.saved = p; }).catch(e => console.warn(e)); // live.js may load after this
  imports.forEach(saveImp);
  Object.entries(labels).forEach(([k, v]) => fire(db.doc('labels/' + idOf(k)).set({key: k, ...v})));
  const bad = e => console.warn(e);
  d.collection('imports').onSnapshot(s => { if (s.metadata?.fromCache && !s.docs.length) return; imports = s.docs.map(x => { const v = x.data(); let rows = []; try { rows = JSON.parse(v.rows).map(r => ({...r, start: +r.start, sim: +r.sim, lat: r.lat == null ? null : +r.lat, lon: r.lon == null ? null : +r.lon})); } catch (e) {} return {id: x.id, name: v.name, at: v.at, rows}; }).map(m => liveOne?.id === m.id ? liveOne : m).sort((a, b) => a.at - b.at); if (liveOne && !imports.includes(liveOne)) imports.push(liveOne); drawImps(); if (!document.activeElement?.closest('.q')) drawAll(); }, bad);
  d.collection('labels').onSnapshot(s => { if (s.metadata?.fromCache && !s.docs.length) return; labels = Object.fromEntries(s.docs.map(x => { const {key, ...v} = x.data(); return [key, v]; })); if (!document.activeElement?.closest('.q')) drawAll(); }, bad);
}).catch(() => {});

/* ---------- birds ---------- */
let kind = 'all';
const plateOrder = [birdBy.malpar1, ...reelBirds.filter(b => b.code !== 'malpar1'), ...BIRDS.filter(b => !PHOTOS[b.code]), ...OTHERS.filter(b => PHOTOS[b.code]), ...OTHERS.filter(b => !PHOTOS[b.code])];
function drawPlates() {
  const q = $('#bq').value.trim().toLowerCase(), l = plateOrder.filter(b => (kind === 'all' || b.endemic === (kind === 'endemic')) && [b.name, b.ta, b.code, b.sci].join(' ').toLowerCase().includes(q));
  const pics = l.filter(b => PHOTOS[b.code]), rest = l.filter(b => !PHOTOS[b.code]).sort((a, b) => a.name.localeCompare(b.name));
  $('#plates').innerHTML = pics.map(cardOf).join(''); $('#plates').hidden = !pics.length; $('#plates').classList.toggle('all', pics.length === 18);
  $('#plain').innerHTML = rest.map(b => `<button class="card line" data-c="${b.code}"><b>${esc(b.name)}</b><i>${esc(b.sci)}</i></button>`).join('') || (l.length ? '' : '<p>No bird matches that search.</p>');
  $('#bCount').textContent = `Showing ${l.length} of ${EVERY.length} birds`;
}
$('#bq').oninput = drawPlates;
const credit = (p, what) => `${what} by <a href="${esc(p.page)}">${esc(p.by)}</a>, ${p.licurl ? `<a href="${esc(p.licurl)}">${esc(p.lic)}</a>` : esc(p.lic)}`;
function openBird(e) {
  const c = e.target.closest('.card')?.dataset.c; if (!c) return; stop(); const b = birdBy[c], p = PHOTOS[c], n = all().filter(r => !isOpen(r) && finalName(r) === b.name).length;
  $('#birdIn').innerHTML = `<button class="x" data-close aria-label="Close">×</button><div class="pic">${p ? `<img src="img/${c}.webp" alt="${b.name}" style="object-position:${p.focus}">` : WAVE}</div><div class="txt"><h2>${b.name}</h2>${b.ta ? `<p class="ta" lang="ta">${b.ta}</p>` : ''}${CALLS[c] ? '<div class="hear"></div>' : ''}<dl><dt>Tamil name</dt><dd>${b.ta ? 'To be checked against a second list' : 'Not found yet'}</dd><dt>Scientific name</dt><dd><i>${b.sci}</i></dd><dt>Code in the data</dt><dd>${b.code}</dd><dt>Training recordings</dt><dd>${HAVE[c][0]}${HAVE[c][0] > 50 ? ', the best 50 are used' : ''}</dd><dt>Calls in the forest exam</dt><dd>${HAVE[c][1].toLocaleString('en-IN')}</dd><dt>On your dashboard</dt><dd>${n} ${n === 1 ? 'piece' : 'pieces'}</dd></dl>${ABOUT[c] ? `<p>${ABOUT[c]}</p>` : ''}<p><a class="btn dark" href="https://ebird.org/species/${b.code}">See it on eBird</a></p>${p ? `<p class="small">${credit(p, 'Photo')}, cropped.${CALLS[c] ? ' ' + credit(CALLS[c], 'Sound') + (CALLS[c].cut ? ', shortened and made louder.' : ', made louder.') : ''}</p>` : ''}</div>`;
  if (CALLS[c]) mount($('#birdIn .hear'), c, `<b>Hear its real call</b><span>${esc(CALLS[c].note)}</span>`);
  $('#birdD').showModal();
}
$('#plates').onclick = $('#plain').onclick = $('#reel').onclick = openBird; $('#birdD').onclose = stop;
$('#credIn').innerHTML = EVERY.filter(b => PHOTOS[b.code]).map(b => `<div>${b.name}: ${credit(PHOTOS[b.code], 'photo')}${CALLS[b.code] ? '; ' + credit(CALLS[b.code], 'sound') : ''}</div>`).join('') + SCENE.credits.map(c => `<div>${esc(c.name)}: ${credit(c, 'photo')}</div>`).join('') + '<div>All from Wikimedia Commons. Photos are cropped and resized, and the parakeet on the home page is also cut out from its background. Sounds are made louder, and the whistling-thrush song is shortened. Changed versions keep the same licence as the original.</div>';

/* ---------- results ---------- */

let grp = 'all', meas = 'all';
const pc = v => (v * 100).toFixed(1) + '%';
function seg(el, items, cur, go) { el.innerHTML = items.map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === cur}">${n}</button>`).join(''); el.onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); go(k); }; }
seg($('#segB'), [['all', `All ${EVERY.length}`], ['endemic', `Endemic ${BIRDS.length}`], ['other', `Other birds ${OTHERS.length}`]], kind, k => { kind = k; drawPlates(); }); drawPlates();
function drawBars() {
  $('#gNote').textContent = GROUPS[grp][1] + '.';
  const mx = Math.max(...METHODS.map(m => m[2][grp]));
  if (!$('#bars').children.length) $('#bars').innerHTML = METHODS.map(m => `<div class="bar"><div class="n">${m[0]}<small>${m[1]}</small></div><div class="b"><i></i><b></b></div></div>`).join('');
  [...$('#bars').children].forEach((r, i) => { const v = METHODS[i][2][grp]; r.classList.toggle('best', v === mx); const b = r.querySelector('i'); b.className = v === mx ? 'on' : ''; b.style.width = `calc((100% - 86px)*${v / .24})`; r.querySelector('b').textContent = pc(v); });
}
seg($('#segG'), Object.entries(GROUPS).map(([k, v]) => [k, v[0]]), grp, k => { grp = k; drawBars(); }); drawBars();
seg($('#segM'), Object.entries(FEW).map(([k, v]) => [k, v.seg]), meas, k => { meas = k; drawLine(); });
const KS = [5, 10, 30], SER = [['forest', 'Forest ID cards', '--coral'], ['mixed', 'Mixed ID cards', '--iris'], ['probe', 'Simple classifier', '--teal']];
function drawLine() {
  const d = FEW[meas], s = $('#line'), w = s.clientWidth, h = 380, fm = v => d.auc ? v.toFixed(3) : pc(v);
  $('#kT').textContent = d.title; $('#kS').textContent = d.say;
  $('#kTable').innerHTML = `<table><thead><tr><th>Method</th>${KS.map(k => `<th>${k} examples</th>`).join('')}</tr></thead><tbody><tr><td>Clean ID cards (no forest examples)</td><td colspan="3">${fm(d.base)}</td></tr>${SER.map(r => `<tr><td>${r[1]}</td>${d[r[0]].map(v => `<td>${fm(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if (!w) return;
  const lo = d.auc ? .4 : 0, hi = d.auc ? .7 : .25, small = w < 620, l = 46, r = small ? 14 : 190, X = k => l + 18 + (k - 5) / 25 * (w - l - r - 26), Yv = v => 16 + (hi - v) / (hi - lo) * (h - 62);
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const tk = d.auc ? [.4, .5, .6, .7] : [0, .05, .1, .15, .2, .25];
  const ends = SER.map(q => ({q, y: Yv(d[q[0]][2])})).concat({q: ['base', 'Clean ID cards'], y: Yv(d.base)}).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1].y + 21); });
  s.innerHTML = tk.map(t => `<line x1="${l}" x2="${w - r}" y1="${Yv(t)}" y2="${Yv(t)}" stroke="${d.auc && t === .5 ? '#eef6f0' : 'var(--line)'}"/><text class="ax" x="${l - 8}" y="${Yv(t) + 5}" text-anchor="end">${d.auc ? t.toFixed(1) : Math.round(t * 100) + '%'}</text>`).join('') +
    (d.auc ? `<text class="ax" x="${w - r}" y="${Yv(.5) - 7}" text-anchor="end">coin toss</text>` : '') +
    KS.map(k => `<text class="ax" x="${X(k)}" y="${h - 22}" text-anchor="middle">${k}</text>`).join('') + `<text class="ax" x="${w - r}" y="${h - 2}" text-anchor="end">forest examples per bird</text>` +
    `<line x1="${l}" x2="${w - r}" y1="${Yv(d.base)}" y2="${Yv(d.base)}" stroke="#ffffff" stroke-width="2"/>` +
    SER.map(q => `<path d="M${KS.map((k, i) => X(k) + ' ' + Yv(d[q[0]][i])).join('L')}" fill="none" stroke="var(${q[2]})" stroke-width="3"/>${KS.map((k, i) => `<circle cx="${X(k)}" cy="${Yv(d[q[0]][i])}" r="6" fill="var(${q[2]})" stroke="#0c241c" stroke-width="2"/>`).join('')}`).join('') +
    (small ? '' : ends.map(e => `<circle cx="${w - r + 16}" cy="${e.y}" r="5" fill="${e.q[2] ? `var(${e.q[2]})` : '#ffffff'}"/><text x="${w - r + 28}" y="${e.y + 5}">${e.q[1]}</text>`).join(''));
  let key = $('#key'); if (!key) { key = document.createElement('p'); key.id = 'key'; key.className = 'small'; s.after(key); }
  key.hidden = !small; key.innerHTML = [...SER, ['', 'Clean ID cards']].map(q => `<span style="white-space:nowrap;margin-right:14px"><i style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${q[2] ? `var(${q[2]})` : '#ffffff'};margin-right:6px"></i>${q[1]}</span>`).join(' ');
  const tip = $('#tip'); tip.hidden = true;
  s.onpointermove = s.onpointerdown = e => { const b = s.getBoundingClientRect(), x = e.clientX - b.left, i = KS.map(k => Math.abs(X(k) - x)).reduce((m, v, j, a) => v < a[m] ? j : m, 0);
    tip.hidden = false; tip.innerHTML = `<strong>${KS[i]} forest examples</strong><br>` + SER.map(q => `${q[1]}: ${fm(d[q[0]][i])}`).join('<br>') + `<br>Clean ID cards: ${fm(d.base)}`; tip.style.left = Math.max(0, Math.min(w - 235, X(KS[i]) + 14)) + 'px'; tip.style.top = '20px'; };
  s.onpointerleave = () => tip.hidden = true;
}
const lineRO = new ResizeObserver(drawLine); lineRO.observe($('.chart'));
$('#conf').innerHTML = [['EfficientNet', 59, 63], ['BirdNET + simple classifier', 59, 54]].map(c => `<div class="cf"><h3>${c[0]}: average confidence</h3><div class="bars">${[['Birds it learned', c[1], 'on'], ['Hidden birds', c[2], 'u']].map(r => `<div class="bar"><div class="n">${r[0]}</div><div class="b"><i class="${r[2]}" style="width:calc((100% - 60px)*${r[1] / 70})"></i><b>${r[1]}%</b></div></div>`).join('')}</div></div>`).join('');

const themeMO = new MutationObserver(() => drawLine()); themeMO.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

/* keep what the person typed when the page updates */
const byName = Object.fromEntries(EVERY.map(b => [b.name, b]));
self.EG = {$, esc, birdBy, byName, face, here, PLAY, STOP, WAVE, call, sounds, playSound, stop, parseCSV, liveLog, keepCards, dropCards};
const KEEP = ['q', 'fStat', 'bq', 'paste'];
const boot = d => { KEEP.forEach(i => { if (d?.[i]) $('#' + i).value = d[i]; }); drawPlates(); if (here) try { self.EG.useCards?.(JSON.parse(localStorage.getItem(KEY + '-cards'))); } catch (e) {} show(); };
addEventListener('DOMContentLoaded', () => {
window.claude?.hot?.snapshot?.(() => Object.fromEntries(KEEP.map(i => [i, $('#' + i).value])));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot();
});
}
