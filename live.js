// The Live page. Sound comes in, its picture flows across the screen, and every 3 seconds the ear (ear/ear.js) turns it into a fingerprint.
// The fingerprint is compared with the ID cards: 0.6291 or more gets the bird's name, anything lower is "Unknown?".
{
const {$, esc, birdBy, byName, face, here, PLAY, STOP, WAVE, call, sounds, playSound, stop, liveLog, keepCards, dropCards} = EG;
const SR = 48000, PIECE = 3 * SR, HOP = 800, PPS = SR / HOP, ROWS = 150, WIDE = 2700, N = 2048, RING = 1 << 18;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- the picture of the sound ---------- */
const mel = f => 2595 * Math.log10(1 + f / 700), inv = m => 700 * (10 ** (m / 2595) - 1), ring = new Float32Array(RING);
const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), win = new Float32Array(N), rev = new Uint16Array(N), re = new Float32Array(N), im = new Float32Array(N);
for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
for (let i = 0; i < N; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < 11; b++) r = r << 1 | i >> b & 1; rev[i] = r; }
const roll = document.createElement('canvas'), rg = roll.getContext('2d'), strip = rg.createImageData(1, ROWS), level = new Float32Array(WIDE * ROWS); roll.width = WIDE; roll.height = ROWS;
let bins = [], smooth = null, lows = null, floor = null, peak = -99, total = 0, cols = 0, cuts = 0, made = 0;
function aim(lo = 300, hi = 11000) { const a = mel(lo), z = mel(hi); bins = Array.from({length: ROWS}, (_, r) => inv(z - (z - a) * r / (ROWS - 1)) * N / SR); }
function column(c) { // one thin slice of the picture: which notes are loud right now
  const s = c * HOP - N / 2 + HOP / 2; for (let i = 0; i < N; i++) { re[rev[i]] = s + i < 0 ? 0 : ring[(s + i) & RING - 1] * win[i]; } im.fill(0);
  for (let len = 2; len <= N; len *= 2) for (let i = 0, h = len / 2, st = N / len; i < N; i += len) for (let j = 0; j < h; j++) { const a = cos[j * st], q = sin[j * st], p = i + j, o = p + h, tr = re[o] * a - im[o] * q, ti = re[o] * q + im[o] * a; re[o] = re[p] - tr; im[o] = im[p] - ti; re[p] += tr; im[p] += ti; }
  const x = c % WIDE, first = !floor, part = (c / 30 | 0) % 8 * ROWS; if (first) { smooth = new Float32Array(ROWS); floor = new Float32Array(ROWS); lows = new Float32Array(8 * ROWS).fill(200); } let top = -200;
  for (let r = 0; r < ROWS; r++) { const b = bins[r], i = b | 0, f = b - i, v = 10 * Math.log10((re[i] ** 2 + im[i] ** 2) * (1 - f) + (re[i + 1] ** 2 + im[i + 1] ** 2) * f + 1e-11); level[x * ROWS + r] = v; if (v > top) top = v; }
  peak = Math.max(peak - .05, top);
  for (let r = 0; r < ROWS; r++) { const v = level[x * ROWS + r]; smooth[r] = first ? v : smooth[r] + (v - smooth[r]) * .25;
    // The quietest moment of the last 4 seconds is the background. A fan sinks into it, a bird stands out from it.
    if (c % 30 === 0) lows[part + r] = 200; if (smooth[r] < lows[part + r]) lows[part + r] = smooth[r]; let low = 200; for (let k = r; k < 8 * ROWS; k += ROWS) if (lows[k] < low) low = lows[k]; floor[r] = low;
    const e = Math.max(0, Math.min(1, (v - Math.max(low + 11, peak - 46)) / 27)), k = r * 4; strip.data[k] = 70 + 185 * e * e; strip.data[k + 1] = 205 + 50 * e; strip.data[k + 2] = 180 + 58 * e; strip.data[k + 3] = 255 * e ** .7; }
  rg.putImageData(strip, x, 0);
}
function push(x) { // new sound arrives, at most one second at a time
  if (x.length > SR) { for (let i = 0; i < x.length; i += SR) push(x.subarray(i, i + SR)); return; }
  for (let i = 0; i < x.length; i++) ring[total + i & RING - 1] = x[i]; total += x.length;
  while (cols * HOP + N / 2 + HOP / 2 <= total) column(cols++); made = cols;
  while ((cuts + 1) * PIECE <= total) cut(cuts++);
}
function quiet(k) { // nothing stands out from the steady background in this piece
  const from = k * 180, to = Math.min(cols, from + 180), row = new Float32Array(to - from); let strong = 0;
  for (let r = 0; r < ROWS; r++) { for (let c = from; c < to; c++) row[c - from] = level[c % WIDE * ROWS + r]; const top = row.slice().sort()[row.length >> 1] + 12; for (const v of row) if (v > top) strong++; }
  return strong < 40;
}

/* ---------- the ear and the answers ---------- */
let ear = null, waking = null, asks = new Map(), head = null, cards = null, engine = '';
const half = u => { const s = u & 0x8000 ? -1 : 1, e = u >> 10 & 31, f = u & 1023; return e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * f / 1024; };
function wake() {
  return waking ||= new Promise((ok, no) => {
    ear = new Worker('ear/ear.js'); ear.onerror = e => no(new Error(e.message || 'The listening part could not start'));
    ear.onmessage = ({data: d}) => { if (d.type === 'load') ses?.wait?.(d.part); else if (d.type === 'ready') { engine = d.engine; ok(d.head); } else if (d.type === 'fail') no(new Error(d.why)); else { asks.get(d.id)?.(d); asks.delete(d.id); } };
  }).then(async b => {
    const names = await (await fetch('ear/head.json')).json(), u = new Uint16Array(b), n = names.other.length + names.birds.length;
    head = {...names, n, w: Float32Array.from(u.subarray(0, n * 1024), half), b: Float32Array.from(u.subarray(n * 1024), half)};
  }).catch(e => { waking = null; ear?.terminate(); throw e; });
}
let asked = 0; const ask = y => new Promise(ok => { const id = ++asked; asks.set(id, ok); ear.postMessage({id, y}); });
const NOT = {'Human vocal': 'Someone is talking', 'Human non-vocal': 'A person', Dog: 'A dog', Engine: 'An engine', Fireworks: 'Fireworks', Gun: 'A loud bang', Noise: 'Noise', 'Power tools': 'A machine', Siren: 'A siren'};
function judge(f) {
  const p = new Float32Array(head.n); for (let i = 0; i < head.n; i++) { let s = head.b[i]; for (let j = 0, o = i * 1024; j < 1024; j++) s += head.w[o + j] * f[j]; p[i] = 1 / (1 + Math.exp(-s)); }
  const m = head.other.length; let a = 0, b = m; for (let i = 1; i < m; i++) if (p[i] > p[a]) a = i; for (let i = m + 1; i < head.n; i++) if (p[i] > p[b]) b = i;
  const guess = {name: head.birds[b - m], p: p[b]}, r = {guess};
  // Speech: BirdNET gives people a small score, but no bird comes near it (checked on 12 speech pieces and 19 bird pieces).
  const human = Math.max(p[0], p[1]); if (human > .03 && human > 3 * p[b]) return {...r, kind: 'other', name: 'Someone is talking'};
  if (p[a] > .5 && p[a] > p[b]) return {...r, kind: 'other', name: NOT[head.other[a]] || head.other[a]};
  if (!cards) return {...r, kind: p[b] >= .25 ? 'bird' : 'unknown', name: guess.name, code: byName[guess.name]?.code || '', score: p[b]};
  let len = 0; for (const v of f) len += v * v; len = Math.sqrt(len) + 1e-8; let k = 0, best = -1;
  for (let i = 0; i < cards.codes.length; i++) { let s = 0; for (let j = 0, o = i * 1024; j < 1024; j++) s += cards.x[o + j] * f[j]; if (s > best) { best = s; k = i; } }
  const score = best / len; return {...r, kind: score < CUT ? 'unknown' : 'bird', name: cards.names[k], code: cards.codes[k], score};
}

/* ---------- one listening session ---------- */
let ses = null, shown = 0, last = 0, raf = 0, idle = true;
const stage = $('#stage'), cv = $('#lvC'), tags = $('#lvTags'), go = $('#lvGo'), feed = $('#lvFeed');
const say = (name, text, ta = '') => { $('#lvName').textContent = name; $('#lvTa').textContent = ta; $('#lvSay').textContent = text; };
const state = (t, on = false) => { $('#lvState').className = on ? 'lv-state on' : 'lv-state'; $('#lvState span').textContent = t; };
const pics = [$('#lvA'), $('#lvB')]; let pic = 0, picOf = '';
function photo(code) { if (code === picOf) return; picOf = code; pics[pic].classList.remove('on'); if (!code || !PHOTOS[code]) return; pic ^= 1; const i = pics[pic]; i.src = `img/${code}.webp`; i.style.objectPosition = PHOTOS[code].focus; i.classList.add('on'); }
function bar(b) { const e = $('#lvBar'); e.hidden = !b; if (!b) return; e.className = 'lv-bar ' + b.kind + (cards ? '' : ' bn'); e.style.setProperty('--w', Math.max(0, Math.min(1, b.score)) * 100 + '%'); e.querySelector('b').textContent = cards ? b.score.toFixed(3) : Math.round(b.score * 100) + '%'; e.querySelector('span').textContent = cards ? `similarity to the ${b.name} ID card. The mark is 0.629.` : `is how sure BirdNET is about ${b.name}.`; }
function begin(kind, file, view) {
  finish(); stop(); total = cols = cuts = made = 0; floor = null; peak = -99; shown = 0; idle = false; $('#lvIdle').textContent = ''; rg.clearRect(0, 0, WIDE, ROWS); aim(view?.lo, view?.hi); tags.innerHTML = ''; feed.innerHTML = '';
  const at = new Date(), pad = n => String(n).padStart(2, '0'), day = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  ses = {kind, file: file || `Live ${at.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'})}, ${at.toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit', second: '2-digit'})}`, at, when: `${day} ${pad(at.getHours())}:${pad(at.getMinutes())}:${pad(at.getSeconds())}`, list: [], n: {bird: 0, unknown: 0, quiet: 0, other: 0, late: 0}, tally: new Map(), calm: 0, open: 0};
  document.body.classList.add('on-air', 'had'); go.innerHTML = STOP + 'Stop'; feed.hidden = true; $('#lvEmpty').hidden = false; numbers(); photo(''); bar(); last = performance.now(); raf ||= requestAnimationFrame(frame); return ses;
}
async function cut(k) { // every 3 seconds: ask the ear
  const s = ses; if (!s) return; const y = new Float32Array(PIECE); for (let i = 0; i < PIECE; i++) y[i] = ring[k * PIECE + i & RING - 1];
  const b = {k, kind: 'wait', at: k * 3, y: new Int16Array(PIECE), up: 1e-4}; s.list[k] = b; for (const v of y) b.up = Math.max(b.up, Math.abs(v)); for (let i = 0; i < PIECE; i++) b.y[i] = y[i] / b.up * 32000; tag(b); s.checked = k + 1;
  if (s.kind === 'mic' && quiet(k)) b.kind = 'quiet'; else if (s.kind === 'mic' && s.open > 3) b.kind = 'late'; else {
    s.open++; const r = await ask(y); s.open--; Object.assign(b, r.f ? judge(r.f) : {kind: 'late'}); b.ms = r.ms;
  }
  s.n[b.kind]++; dress(b); if (s === ses) tell(b, s);
  if (b.kind === 'bird' || b.kind === 'unknown') { row(b, s); if (b.kind === 'bird') s.tally.set(b.name, (s.tally.get(b.name) || 0) + 1);
    if (cards) (s.log ||= liveLog(s.file)).add({start: b.at, sim: +b.score.toFixed(4), code: b.kind === 'bird' ? b.code : 'unknown', closest: b.code, name: b.kind === 'bird' ? b.name : 'Unknown?', unknown: b.kind === 'unknown', file: s.file, site: s.kind === 'mic' ? 'Live microphone' : '', lat: null, lon: null, when: s.when}); }
  const old = s.list[k - 120]; if (old) old.y = null; // keep about six minutes of sound to replay
  numbers(s); s.each?.();
}
function tell(b, s) {
  if (b.kind === 'bird') { s.calm = 0; const e = byName[b.name]; photo(e?.code || ''); say(b.name, cards ? (e?.endemic ? 'An endemic bird: it lives only in the Western Ghats.' : 'Heard just now.') + (b.guess.name !== b.name ? ` BirdNET alone would say ${b.guess.p >= .25 ? b.guess.name : 'nothing clear'}.` : '') : e?.endemic ? 'BirdNET’s own guess. This is one of the 18 endemic birds in the project.' : 'BirdNET’s own guess.', e?.ta || ''); bar(b); }
  else if (b.kind === 'unknown') { s.calm = 0; photo(''); say('Unknown?', cards ? `The closest ID card is ${b.name}, but it is not close enough. Listen to this piece yourself.` : 'There is a sound, but BirdNET is not sure which bird it is.'); bar(b); }
  else if (++s.calm > 1 || b.kind === 'other') { photo(''); bar(); b.kind === 'other' ? say(b.name, 'This is not a bird, so this piece is not counted.') : b.kind === 'late' ? say('Listening', 'This computer needs more than 3 seconds for each piece, so some pieces are skipped.') : say('Listening', 'It is quiet now. Steady sounds, like a fan, are ignored.'); }
}
function numbers(s = ses) {
  if (!s || s !== ses && ses) return; const n = s.n;
  $('#lvNums').innerHTML = [[clock(total / SR), 'listened'], [s.checked || 0, 'pieces checked'], [n.bird, 'named'], [n.unknown, '“Unknown?”']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  $('#lvTally').innerHTML = [...s.tally].sort((a, b) => b[1] - a[1]).map(([name, c]) => `<div class="who">${face(byName[name]?.code)}<div>${esc(name)}<small>${c} ${c === 1 ? 'piece' : 'pieces'}</small></div></div>`).join('') || '<p class="small">Each new bird shows up here once it is heard.</p>';
  $('#lvSkip').textContent = n.quiet + n.other + n.late ? `Skipped: ${[[n.quiet, 'quiet'], [n.other, 'not a bird'], [n.late, 'too late']].filter(x => x[0]).map(x => x.join(' ')).join(', ')}.` : '';
}
const thin = (y, by = 1) => { const o = new Float32Array(y.length * 2 / 3 | 0); for (let i = 0; i < o.length; i++) { const p = i * 1.5, j = p | 0; o[i] = (y[j] + ((y[j + 1] || 0) - y[j]) * (p - j)) * by; } return o; }; // 48,000 numbers a second down to the player's 32,000
const hearPiece = b => b.y && playSound(thin(b.y, .9 / 32000), 0, 3, null, null);
function tag(b) { const t = document.createElement('button'); t.className = 'tag wait'; t.style.left = `calc(${b.k * 3} * var(--px))`; t.innerHTML = '<span>Checking</span>'; b.el = t; t.onclick = () => ses || hearPiece(b); tags.append(t); while (tags.children.length > 24) tags.firstChild.remove(); }
function dress(b) { const e = byName[b.name], t = b.el; t.className = 'tag ' + b.kind; t.innerHTML = b.kind === 'bird' ? `${face(e?.code)}<span>${esc(b.name)}</span>` : b.kind === 'unknown' ? '<u>?</u><span>Unknown?</span>' : `<span>${b.kind === 'quiet' ? 'Quiet' : b.kind === 'late' ? 'Skipped' : esc(b.name)}</span>`; }
function row(b, s) {
  $('#lvEmpty').hidden = true; feed.hidden = false; const d = document.createElement('div'), e = byName[b.name]; d.className = 'lvrow';
  const t = s.kind === 'mic' ? new Date(+s.at + b.at * 1000).toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit', second: '2-digit'}) : `${clock(b.at)} to ${clock(b.at + 3)}`;
  d.innerHTML = `<button class="pp" aria-label="Play this piece">${PLAY}</button><div class="who">${b.kind === 'unknown' ? '<u>?</u>' : face(e?.code)}<div>${b.kind === 'unknown' ? 'Unknown?' : esc(b.name)}<small>${t}${b.kind === 'unknown' ? `, closest ${esc(b.name)}` : e?.endemic ? ', endemic' : ''}</small></div></div>` + (cards ? `<span class="sim"><i style="--w:${Math.max(0, b.score) * 100}%;--c:var(${b.kind === 'unknown' ? '--coral' : '--teal'})"></i>${b.score.toFixed(3)}</span>` : `<span class="sim">${Math.round(b.score * 100)}%</span>`);
  d.querySelector('.pp').onclick = () => { if (ses) return $('#lvNote').textContent = 'Press Stop first, then play this piece again.'; if (!b.y) return $('#lvNote').textContent = 'This piece is too old. Only the sound of the last 6 minutes is kept.'; hearPiece(b); };
  feed.prepend(d); while (feed.children.length > 80) feed.lastChild.remove();
}
function finish(note) { // stop, tidy up and save
  const s = ses; if (!s) return; ses = null; s.off?.(); if (s.kind === 'call') stop(); document.body.classList.remove('on-air'); go.innerHTML = 'Start listening'; if (s.log) { if (s.kind === 'mic' && s.list.length <= 120) { const all = new Float32Array(s.list.length * 96000); s.list.forEach((b, i) => b.y && all.set(thin(b.y, b.up / 32000), i * 96000)); sounds[s.file] = all; } s.log.done(); } numbers(s);
  if (note !== '') { state('Stopped'); photo(''); if (s.checked) { const saved = s.log ? ' The answers are on your dashboard.' : ''; $('#lvNote').textContent = note || `Checked ${s.checked} ${s.checked === 1 ? 'piece' : 'pieces'} of 3 seconds: ${s.n.bird} named, ${s.n.unknown} unknown.${saved}`; } }
}

/* ---------- drawing, 60 times a second ---------- */
function frame(now) {
  raf = 0; const dt = Math.min(.1, (now - last) / 1000), goal = total / SR; last = now; if ($('#v-live').hidden) return;
  shown += (goal - shown) * (1 - Math.exp(-dt * 9)); draw();
  if (ses || goal - shown > .01) raf = requestAnimationFrame(frame);
}
function draw() {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = w * d; cv.height = h * d; }
  const g = cv.getContext('2d'), px = Math.max(64, w / 17); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; stage.style.setProperty('--px', px + 'px'); tags.style.transform = `translate3d(${w - shown * px}px,0,0)`;
  let a = Math.max(0, (shown - w / px) * PPS), end = Math.min(made, shown * PPS); const sc = px / PPS * d, x0 = (w - shown * px) * d;
  while (a < end - .5) { const s = a % WIDE, n = Math.min(end - a, WIDE - s); g.drawImage(roll, s, 0, n, ROWS, x0 + a * sc, 0, n * sc, cv.height); a += n; }
}
const flowRO = new ResizeObserver(() => draw()); flowRO.observe(cv);

/* ---------- where the sound comes from ---------- */
async function ready() { // the first start downloads the ear, about 14 MB
  const s = ses; if (!head) { state('Loading BirdNET'); say('Getting ready', 'BirdNET is loading into this browser. It is about 14 MB, and only the first time is slow.'); s.wait = p => { state(`Loading BirdNET, ${Math.round(p * 100)}%`); $('#lvState').style.setProperty('--p', p * 100 + '%'); }; }
  try { await wake(); } catch (e) { console.warn(e); if (s === ses) { finish(''); state('Not started'); say('BirdNET could not load', 'Check the internet connection, then press Start again.'); } return false; }
  $('#lvState').style.removeProperty('--p'); return s === ses;
}
async function mic() {
  const no = m => { finish(''); state('Microphone is off'); say('No microphone', m); };
  let st; const s = begin('mic'); state('Asking for the microphone'); say('Allow the microphone', 'Your browser asks once. The sound stays in this browser and is not uploaded.');
  if (!navigator.mediaDevices?.getUserMedia) return no('This browser view does not give pages a microphone. Open the site in Chrome on a computer, or check a sound file instead.');
  try { st = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false}}); }
  catch (e) { return s === ses && no(e.name === 'NotFoundError' ? 'No microphone was found. Plug one in, then press Start again.' : 'If you just pressed Allow, press Start once more. If it is blocked, click the icon beside the web address, allow the microphone, and press Start again.'); }
  let ac = null; s.off = () => { st.getTracks().forEach(t => t.stop()); if (ac) ac.close().catch(() => {}); };
  if (s !== ses) return s.off(); if (!await ready()) return s.off();
  try {
    let src; try { ac = new AudioContext({sampleRate: SR}); src = ac.createMediaStreamSource(st); } catch (e) { ac?.close(); ac = new AudioContext(); src = ac.createMediaStreamSource(st); }
    await ac.audioWorklet.addModule('ear/tap.js'); await ac.resume(); const tap = new AudioWorkletNode(ac, 'tap'), mute = ac.createGain(); mute.gain.value = 0; src.connect(tap).connect(mute).connect(ac.destination);
    const step = ac.sampleRate / SR; let pos = 0, prev = 0, dead = 0;
    tap.port.onmessage = ({data: x}) => { if (s !== ses) return; dead = x.some(v => v) ? 0 : dead + 1; if (dead === 150) say('Only silence', 'The microphone is sending nothing at all. Check that it is not muted.');
      if (step === 1) return push(x); const o = []; for (; pos < x.length; pos += step) { const i = Math.floor(pos), a = i ? x[i - 1] : prev; o.push(a + (x[i] - a) * (pos - i)); } pos -= x.length; prev = x.at(-1); push(Float32Array.from(o)); };
    st.getAudioTracks()[0].onended = () => s === ses && finish();
    s.lock = await navigator.wakeLock?.request('screen').catch(() => null); const off = s.off; s.off = () => { off(); s.lock?.release().catch(() => {}); };
  } catch (e) { console.warn(e); return s === ses && no('The sound could not start in this browser. Try Chrome on a computer.'); }
  state('Listening', true); say('Listening', 'Play or wait for a bird sound. The first answer comes after 3 seconds.');
}
const at48 = async bytes => { const b = await new OfflineAudioContext(1, 1, SR).decodeAudioData(bytes), y = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < y.length; i++) y[i] += d[i] / b.numberOfChannels; } return y; };
async function replay(code) { // a real recording, played out loud at normal speed
  const c = CALLS[code], s = begin('call', code === 'niwpig1' ? 'XC122770 replay' : birdBy[code].name + ' call', c.view);
  state('Opening the recording'); say('Opening the call', c.note + '.');
  let y; try { [y] = await Promise.all([fetch(c.file).then(r => r.arrayBuffer()).then(at48), ready().then(ok => { if (!ok) throw 0; })]); } catch (e) { if (s === ses) { finish(''); state('Stopped'); say('This call could not open', 'Reload the page to try again.'); } return; }
  if (s !== ses) return; const loud = await call(code); if (s !== ses) return;
  state('Playing a real recording', true); say('Listening', `${c.note}. Recorded by ${c.by}.`);
  playSound(loud, 0, loud.length / 32000, t => { const n = Math.min(y.length, t * SR | 0); if (s === ses && n > total) push(y.subarray(total, n)); }, () => { if (s !== ses) return; if (y.length - total > SR / 2) return finish(); tail(y); const end = () => { if (s === ses && !s.open) finish(); }; s.each = end; end(); });
}
function tail(y) { push(y.subarray(total)); const left = y.length % PIECE; if (left >= SR) push(new Float32Array(PIECE - left)); } // a last bit longer than 1 second still counts, filled up with silence
async function check(f) { // your own file, checked as fast as this computer can
  const s = begin('file', f.name); state('Opening the file'); say('Opening the file', f.name);
  let y; try { y = await at48(await f.arrayBuffer()); } catch (e) { if (s === ses) { finish(''); state('Stopped'); say('This file could not open', 'Try a WAV or MP3 file. The file stays in this browser.'); } return; }
  const most = 20 * 60 * SR, long = y.length > most; if (long) y = y.slice(0, most); if (y.length < SR) { finish(''); state('Stopped'); return say('Too short', 'BirdNET needs at least 1 second of sound.'); }
  if (!await ready()) return; state('Checking the file', true); say('Checking', `${clock(y.length / SR)} long${long ? ' (first 20 minutes)' : ''}. Each answer shows up as soon as it is ready.`);
  sounds[f.name] = thin(y);
  const n = Math.floor(y.length / PIECE) + (y.length % PIECE >= SR ? 1 : 0);
  for (let k = 0; k < n && s === ses; k++) { const p = new Float32Array(PIECE); p.set(y.subarray(k * PIECE, (k + 1) * PIECE)); const done = new Promise(ok => s.each = ok); push(p); await done; state(`Checked ${k + 1} of ${n} pieces`, true); }
  if (s === ses) finish(`Checked all ${n} pieces of ${f.name}: ${s.n.bird} named, ${s.n.unknown} unknown.${s.log ? ' The answers are on your dashboard.' : ''}`);
}
go.onclick = () => ses ? finish() : mic();
// The clearest calls come first. On these recordings, BirdNET alone rarely gets the last four right.
const ORDER = ['barfly1', 'malwoo1', 'bkcbul1', 'crbsun2', 'mawthr1', 'whbtre1', 'maghor2', 'crfbar1', 'niwpig1', 'plaflo1', 'rufbab3', 'wbbfly1'], place = c => (ORDER.indexOf(c) + 99) % 99;
const songs = Object.keys(CALLS).sort((a, b) => place(a) - place(b)), gap = (4 - songs.length % 4) % 4; // the first tiles are wider, so the wall has no holes
$('#lvPicks').innerHTML = songs.map((c, i) => `<button data-c="${c}" class="${i < gap ? 'wide' : ''}${PHOTOS[c] ? '' : ' np'}">${PHOTOS[c] ? `<img src="img/${c}.webp" alt="" loading="lazy" style="object-position:${PHOTOS[c].focus}">` : WAVE}<em>${PLAY}</em><b>${birdBy[c].name}</b></button>`).join('');
$('#lvPicks').onclick = e => { const b = e.target.closest('button'); if (b) replay(b.dataset.c); };
$('#lvFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) check(f); };
stage.ondragover = e => { e.preventDefault(); stage.classList.add('drag'); }; stage.ondragleave = () => stage.classList.remove('drag');
stage.ondrop = e => { e.preventDefault(); stage.classList.remove('drag'); const f = e.dataTransfer.files[0]; if (f) check(f); };

/* ---------- ID cards: made once from the Week 3 files, right here ---------- */
function readNpy(buf) { // a .npy file is a short text header, then plain numbers
  const v = new DataView(buf), u = new Uint8Array(buf); if (u[0] !== 0x93 || String.fromCharCode(...u.subarray(1, 6)) !== 'NUMPY') throw new Error('train_emb.npy is not a NumPy file');
  const n = u[6] > 1 ? v.getUint32(8, true) : v.getUint16(8, true), at = (u[6] > 1 ? 12 : 10) + n, h = new TextDecoder().decode(u.subarray(at - n, at)), type = /'descr':\s*'([^']+)'/.exec(h)?.[1], shape = /'shape':\s*\(([^)]*)\)/.exec(h)?.[1].split(',').map(Number).filter(Boolean);
  if (/True/.test(/'fortran_order':\s*(\w+)/.exec(h)?.[1]) || shape?.at(-1) !== 1024) throw new Error('train_emb.npy does not hold rows of 1,024 numbers');
  const body = buf.slice(at), x = type === '<f4' ? new Float32Array(body) : type === '<f8' ? Float32Array.from(new Float64Array(body)) : type === '<f2' ? Float32Array.from(new Uint16Array(body), half) : null; if (!x) throw new Error(`train_emb.npy has numbers of type ${type}, which this page cannot read`);
  return {x, rows: x.length / 1024};
}
async function makeCards(files) {
  let emb = null, tab = null, plan = null, names = null;
  for (const f of files) { const b = await f.arrayBuffer(); if (new Uint8Array(b, 0, Math.min(1, b.byteLength))[0] === 0x93) { emb = readNpy(b); continue; }
    const t = EG.parseCSV(new TextDecoder().decode(b)), h = (t.shift() || []).map(x => x.trim()), col = c => { const i = h.indexOf(c); return i < 0 ? null : t.map(r => r[i]); };
    if (col('common_name') && col('primary_label')) names = Object.fromEntries(col('primary_label').map((c, i) => [c, col('common_name')[i]])); else if (col('endemic') && col('code')) plan = col('code'); else if (col('code')) tab = col('code'); }
  const miss = [[emb, 'train_emb.npy'], [tab, 'train_emb_table.csv'], [names, 'species_counts.csv']].filter(x => !x[0]).map(x => x[1]); if (miss.length) throw new Error(`Please choose these together: ${miss.join(', ')}`);
  if (emb.rows !== tab.length) throw new Error(`The two train files do not match: ${emb.rows.toLocaleString('en-IN')} fingerprints but ${tab.length.toLocaleString('en-IN')} table rows`);
  const codes = [...new Set(tab)].sort(), idx = Object.fromEntries(codes.map((c, i) => [c, i])), x = new Float64Array(codes.length * 1024);
  tab.forEach((c, r) => { let s = 0; const o = r * 1024; for (let j = 0; j < 1024; j++) s += emb.x[o + j] ** 2; s = Math.sqrt(s) + 1e-8; const p = idx[c] * 1024; for (let j = 0; j < 1024; j++) x[p + j] += emb.x[o + j] / s; });
  return {codes, names: codes.map(c => names[c] || birdBy[c]?.name || c), from: tab.length, x: unit(x)};
}
function unit(x) { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i += 1024) { let s = 0; for (let j = 0; j < 1024; j++) s += x[i + j] ** 2; s = Math.sqrt(s) || 1; for (let j = 0; j < 1024; j++) o[i + j] = x[i + j] / s; } return o; }
// ID cards travel as text: each number is squeezed to 16 bits.
const pack = c => ({codes: c.codes, names: c.names, from: c.from, data: Array.from({length: Math.ceil(c.codes.length / 40)}, (_, k) => { const x = c.x.subarray(k * 40960, (k + 1) * 40960), u = new Uint8Array(Int16Array.from(x, v => Math.round(v * 32767)).buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); })});
const unpack = p => { const all = p.data.map(t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Int16Array(u.buffer); }), x = new Float32Array(p.codes.length * 1024); let o = 0; for (const a of all) { x.set(a, o); o += a.length; } return {codes: p.codes, names: p.names, from: p.from, x: unit(x)}; };
function showCards(note) {
  $('#cdNo').hidden = $('#lvHard').hidden = !!cards; $('#cdYes').hidden = !cards; if (cards) $('#cdYes p').textContent = `${cards.codes.length} ID cards are ready, made from ${(cards.from || 0).toLocaleString('en-IN')} training pieces. Names now come from EchoGhats, and each answer is saved to your dashboard.`; if (note != null) $('#cdMsg').textContent = note;
}
EG.useCards = p => { try { cards = p && p.codes?.length ? unpack(p) : null; } catch (e) { console.warn(e); } showCards(); };
if (EG.saved) EG.useCards(EG.saved);
$('#cdFiles').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; $('#cdMsg').textContent = 'Making the ID cards'; try { const c = await makeCards(f); finish(); cards = c; showCards(''); $('#cdMsg').textContent = await keepCards(pack(c)); } catch (x) { $('#cdMsg').textContent = x.message + '.'; } };
$('#cdSave').hidden = !here; // claude.ai does not let a page start a download
$('#cdSave').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(pack(cards))], {type: 'application/json'})); a.download = 'cards.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('#cdDrop').onclick = () => { finish(); cards = null; dropCards(); showCards('ID cards removed. Names come from BirdNET again.'); };
fetch('ear/cards.json').then(r => r.json()).then(p => { if (p?.codes?.length && !cards) { EG.useCards(p); $('#cdDrop').hidden = $('#cdSave').hidden = true; } }).catch(() => {});

/* ---------- opening the page ---------- */
EG.openLive = () => {
  if (!idle || total) { last = performance.now(); raf ||= requestAnimationFrame(frame); return; }
  const c = CALLS.mawthr1 ? 'mawthr1' : songs[0]; if (!c || made) return draw(); // before the first start: a real song, standing still
  fetch(CALLS[c].file).then(r => r.arrayBuffer()).then(at48).then(y => {
    if (!idle) return; aim(CALLS[c].view?.lo || 900, CALLS[c].view?.hi || 6500); ring.fill(0);
    for (let i = 0; i < y.length; i += SR) { const x = y.subarray(i, i + SR); for (let j = 0; j < x.length; j++) ring[total + j & RING - 1] = x[j]; total += x.length; while (cols * HOP + N / 2 + HOP / 2 <= total) column(cols++); }
    made = cols; shown = made / PPS; total = cols = 0; draw(); $('#lvIdle').textContent = `The moving picture shows a real ${birdBy[c].name} song for now. Press Start to see your own sound.`;
  }).catch(e => console.warn(e));
};
showCards(); numbers({n: {bird: 0, unknown: 0, quiet: 0, other: 0, late: 0}, tally: new Map()});
}
