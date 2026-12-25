import { Actor, COLOURS, face, portrait } from '/cast.js';
import { BY_HAND, FEELINGS, LANGUAGES, WORDS } from '/languages.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), actor = new Actor($('#actor')), flood = $('#flood'), bubble = $('#bubble');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const box = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: play still works */ } } };
const session = box.get('session') || [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
box.set('session', session);

const NAMES = { happy: 'Happy', sad: 'Sad', angry: 'Angry', fear: 'Scared', confused: 'Confused' };
let lang = Object.hasOwn(LANGUAGES, box.get('lang', '')) ? box.get('lang') : 'te';
const low = (e) => NAMES[e].toLowerCase(), native = (e) => LANGUAGES[lang].feelings?.[FEELINGS.indexOf(e)] || '';
const challenge = new URLSearchParams(location.search).get('clip');
let usedChallenge = false, run = [], screen = 0, stopHome = 0, words = {};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

async function api(path, body) {
  let r;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); }
  catch { throw new Error('No internet connection. Check it and try again.'); }
  const o = await r.json().catch(() => ({ error: 'Something failed on our side. Try again in a minute.' }));
  if (!r.ok) throw new Error(o.error);
  return o;
}
// Instructions appear in the player's language once Sarvam Translate has written them, with English beside them.
async function loadWords() { const l = LANGUAGES[lang].ui || lang; try { words = l === 'en' ? {} : BY_HAND[l] || await api('words?lang=' + l); } catch { words = {}; } }
let ready = null; // languages that have voices
async function loadReady() { try { ready = (await api('ready')).ready; } catch { ready = null; } if (ready?.length && !ready.includes(lang)) lang = ready.includes('en') ? 'en' : ready[0]; }
const t = (k) => esc(words[k] || WORDS[k]);
const both = (k) => (words[k] ? `${esc(words[k])}<br><small class="note">${WORDS[k]}</small>` : WORDS[k]);
const picked = (k) => (words[k] ? `${esc(words[k])}<small>${WORDS[k]}</small>` : WORDS[k]);

function paint(feeling) { flood.classList.remove('on'); if (!feeling) return; flood.style.setProperty('--feel', COLOURS[feeling]); void flood.offsetWidth; flood.classList.add('on'); }
function show(html, staged = true) {
  screen++; clearInterval(stopHome); sound.stop(); actor.level = () => 0; bubble.hidden = true;
  document.body.classList.toggle('staged', staged); $('#show').hidden = !staged; main.innerHTML = html; scrollTo(0, 0);
}
const nav = (name) => $$('nav button').forEach((b) => (b.dataset.go === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
function fail(e, again) {
  $('.msg')?.remove(); const m = document.createElement('div'); m.className = 'msg'; m.setAttribute('role', 'alert'); m.textContent = e.message; main.append(m);
  if (again) { const b = document.createElement('button'); b.className = 'quiet'; b.textContent = 'Try again'; b.onclick = again; m.append(b); }
  m.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
const setLang = async (l) => { lang = l; box.set('lang', l); await loadWords(); };
const open = (k) => !ready || ready.includes(k);
const chips = () => { const soon = Object.entries(LANGUAGES).filter(([k]) => !open(k)); return `<div class="langs" role="group" aria-label="Language">${Object.entries(LANGUAGES).filter(([k]) => open(k)).map(([k, v]) => `<button data-lang="${k}" aria-pressed="${k === lang}">${v.name}</button>`).join('')}</div>${soon.length ? `<p class="note soon">Coming next: ${soon.map(([, v]) => v.english).join(', ')}.</p>` : ''}`; };
const picker = (all) => `<label for="lang"><h3>Language</h3></label><select id="lang">${all ? '<option value="all">All languages</option>' : ''}${Object.entries(LANGUAGES).filter(([k]) => all || open(k)).map(([k, v]) => `<option value="${k}">${v.name === v.english ? v.name : `${v.name} (${v.english})`}</option>`).join('')}</select>`;

// ---- sound: the clip plays normally while its loudness, measured once, moves the character
const envelope = (buf) => { const d = new DataView(buf), step = 320, out = []; for (let i = 44; i + step * 2 <= buf.byteLength; i += step * 2) { let s = 0; for (let j = 0; j < step; j++) { const v = d.getInt16(i + j * 2, true) / 32768; s += v * v; } out.push(Math.sqrt(s / step)); } const top = Math.max(.01, ...out); return out.map((v) => v / top); };
const sound = {
  audio: new Audio(), env: [], button: null,
  stop() { this.audio.pause(); this.button?.classList.remove('on'); this.button = null; },
  async load(id) { const r = await fetch('/api/audio?id=' + id); if (!r.ok) throw new Error('This voice could not be loaded. Try again.'); const buf = await r.arrayBuffer(); return { url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })), env: envelope(buf) }; }
};
/** Turns a .play button into a player. */
function player(btn, clip, onPlay) {
  const size = 34, bars = $('.bars', btn);
  bars.innerHTML = Array.from({ length: size }, (_, i) => { const a = Math.floor((i / size) * clip.env.length), b = Math.max(a + 1, Math.floor(((i + 1) / size) * clip.env.length)); return `<i style="height:${Math.round(10 + 90 * Math.max(...clip.env.slice(a, b), 0))}%"></i>`; }).join('');
  const tick = () => {
    if (sound.button !== btn) return;
    const at = sound.audio.currentTime, frac = at / (clip.env.length * .02); [...bars.children].forEach((b, i) => b.classList.toggle('past', i / size < frac)); requestAnimationFrame(tick);
  };
  btn.onclick = async () => {
    if (sound.button === btn) return sound.stop();
    sound.stop(); onPlay?.(); sound.button = btn; btn.classList.add('on'); sound.audio.src = clip.url;
    sound.audio.onended = () => { sound.stop(); [...bars.children].forEach((b) => b.classList.remove('past')); };
    actor.level = () => (sound.button === btn ? clip.env[Math.floor(sound.audio.currentTime / .02)] || 0 : 0);
    try { await sound.audio.play(); tick(); } catch { sound.stop(); /* the browser wants a tap first */ }
  };
  return btn.onclick;
}
const playBtn = (id, text) => `<button class="play" id="${id}" aria-label="${text}"><b></b><span class="bars" aria-hidden="true"></span></button>`;
function burst(colour) {
  if (calm()) return; const bits = $('#bits');
  for (let i = 0; i < 26; i++) { const b = document.createElement('i'); b.style.background = i % 3 ? '#fff' : colour; bits.append(b); const a = (i / 26) * 6.283, d = 130 + Math.random() * 150; b.animate([{ transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-40px) scaleY(.3)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-${d}px) scaleY(${1 + Math.random()})`, opacity: 1, offset: .6 }, { transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-${d + 40}px) scaleY(.2)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => b.remove(); }
}
async function share(text, url, file) {
  if (file && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ text: `${text} ${url}`, files: [file] }); } catch { /* closed */ } return; }
  if (navigator.share) { try { await navigator.share({ text, url }); } catch { /* closed */ } return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener');
}

const PICS = {
  listen: '<path d="M14 30v-4a18 18 0 0 1 36 0v4" fill="none" stroke="#16243b" stroke-width="5"/><rect x="8" y="28" width="13" height="20" rx="6" fill="#16243b"/><rect x="43" y="28" width="13" height="20" rx="6" fill="#16243b"/>',
  guess: '<circle cx="32" cy="32" r="24" fill="#16243b"/><path d="M25 26a7.5 7.5 0 1 1 10 7q-3 1.5-3 5" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="3" fill="#fff"/>',
  find: '<circle cx="28" cy="28" r="17" fill="none" stroke="#16243b" stroke-width="6"/><path d="M41 41l14 14" stroke="#16243b" stroke-width="7" stroke-linecap="round"/>'
};
const pic = (k) => `<svg viewBox="0 0 64 64" aria-hidden="true">${PICS[k]}</svg>`;
function howTo() {
  const d = $('#help'); d.showModal(); $('#shut').focus();
}
function home() {
  nav('');
  show(`<h1>Can you feel what an AI voice feels?</h1><p class="lead">A quick listening game. Hear a voice, guess its feeling, then find out if it was a real person or an AI.</p>
    <ol class="how" id="how"><li>${pic('listen')}<b>Listen</b><span>Hear one short line.</span></li><li>${pic('guess')}<b>Guess</b><span>Pick the feeling, then person or AI.</span></li><li>${pic('find')}<b>Discover</b><span>See the answer and how others did.</span></li></ol>
    <button class="go" id="g">Play now, 5 voices</button><p class="note under">Free. No sign-up. About two minutes.</p><h3>Play in</h3>${chips()}
    <button class="quiet" id="a">Record your own voice and challenge a friend</button>
    <section class="why"><h2>Why play?</h2><p>AI voices are learning to sound happy, sad or scared. Machines can’t tell us if that works. Your ears can.</p><p><b>What happens to your answers?</b> They join everyone else’s, without your name, and show where AI voices feel real and where they don’t.</p><button class="link" id="r">See the results so far</button></section>`);
  $$('[data-lang]').forEach((b) => { b.onclick = () => { $$('[data-lang]').forEach((x) => x.setAttribute('aria-pressed', x === b)); setLang(b.dataset.lang); }; });
  $('#g').onclick = startGuess; $('#a').onclick = act; $('#r').onclick = () => map();
  // The whole idea without a word of explanation: the line never changes, the feeling does.
  bubble.textContent = '“Who told you this?”'; bubble.hidden = false;
  let i = 0; const step = () => { const e = FEELINGS[i % 5]; actor.set(i % 2 ? 'person' : 'bulbul', e, `${i % 2 ? 'A person' : 'A bulbul bird'} looking ${low(e)}`); paint(e); i++; };
  step(); if (!calm()) stopHome = setInterval(step, 2300);
}

const startGuess = () => { run = []; guess(); };
const dots = () => `<div class="dots" role="img" aria-label="Voice ${run.length + 1} of 5">${[0, 1, 2, 3, 4].map((i) => `<i class="${i === run.length ? 'now' : ''}" ${run[i] ? `style="background:${COLOURS[run[i].emotion]}"` : ''}></i>`).join('')}</div>`;
async function guess() {
  nav('guess'); show('<p>Finding a voice…</p>'); actor.set('hidden', 'still', 'A hidden speaker'); paint(null);
  const here = screen; let r, clip;
  try {
    const q = new URLSearchParams({ lang, session });
    if (challenge && !usedChallenge) { q.set('clip', challenge); usedChallenge = true; }
    r = await api('round?' + q);
    if (!r.done) clip = await sound.load(r.id);
  } catch (e) { if (here === screen) fail(e, guess); return; }
  if (here !== screen) return;
  if (r.done) {
    if (run.length) return finish();
    show(`<h2>No new voices here yet</h2><p>You have heard them all in this language, or none are ready. Act a line yourself, or pick another language.</p>${chips()}<button class="go" id="a">Act a line</button>`);
    actor.set('person', 'confused'); $$('[data-lang]').forEach((b) => { b.onclick = async () => { await setLang(b.dataset.lang); startGuess(); }; }); $('#a').onclick = act; return;
  }
  if (Object.hasOwn(LANGUAGES, r.lang) && r.lang !== lang) { await setLang(r.lang); if (here !== screen) return; }
  show(`${dots()}<p class="say">${esc(r.text)}</p>${r.roman ? `<p class="note">${esc(r.roman)}</p>` : ''}${playBtn('v', 'Play the voice')}
    <h3 class="q"><i>1</i><span>${picked('feelQ')}</span></h3><div class="faces" role="group" aria-label="Feeling">${FEELINGS.map((e) => `<button data-e="${e}" aria-pressed="false">${face(e)}<b>${NAMES[e]}</b><span>${native(e)}</span></button>`).join('')}</div>
    <h3 class="q"><i>2</i><span>${picked('whoQ')}</span></h3><div class="two" role="group" aria-label="Speaker"><button data-h="1" aria-pressed="false">${portrait('person', 'still')}<span>${picked('person')}</span></button><button data-h="0" aria-pressed="false">${portrait('bulbul', 'still')}<span>${picked('ai')}</span></button></div>
    <button class="go" id="ok" disabled>First, pick a feeling</button>`);
  player($('#v'), clip)();
  let e = null, h = null; const check = () => { const b = $('#ok'); b.disabled = !(e && h !== null); b.innerHTML = !e ? 'First, pick a feeling' : h === null ? 'Now pick who spoke' : t('reveal'); };
  $$('[data-e]').forEach((b) => { b.onclick = () => { e = b.dataset.e; $('.faces').classList.add('picked'); $$('[data-e]').forEach((x) => x.setAttribute('aria-pressed', x === b)); navigator.vibrate?.(8); check(); }; });
  $$('[data-h]').forEach((b) => { b.onclick = () => { h = b.dataset.h === '1'; $$('[data-h]').forEach((x) => x.setAttribute('aria-pressed', x === b)); navigator.vibrate?.(8); check(); }; });
  const ok = $('#ok');
  ok.onclick = async () => { ok.disabled = true; try { const v = await api('vote', { id: r.id, session, guess: e, saysHuman: h }); if (main.contains(ok)) reveal(r, clip, e, h, v); } catch (x) { if (main.contains(ok)) { fail(x); check(); } } };
}
function reveal(r, clip, e, h, v) {
  const felt = e === v.emotion, human = v.source === 'human', knew = h === human;
  run.push({ felt, knew, human, emotion: v.emotion });
  const verdict = felt && knew ? 'You read it perfectly.' : felt ? `You felt it, but ${human ? 'that was a real person' : 'the AI fooled you'}.` : knew ? `You heard ${low(e)}, but you knew who it was.` : `You heard ${low(e)}, and ${human ? 'took a person for the AI' : 'the AI passed as a person'}.`;
  show(`<h1>${human ? 'A person' : 'Bulbul'}, acting ${low(v.emotion)}</h1><p>${verdict} ${v.crowd.total > 1 ? `${v.crowd.right} of ${v.crowd.total} listeners felt this one.` : 'You are the first to hear this one.'} Your guess now counts in the results.</p>
    <h3>${t('again')}</h3>${playBtn('v', 'Hear it again')}${v.other ? `<h3>Same line, same feeling, ${human ? 'from Bulbul' : 'from a person'}</h3>${playBtn('o', 'Hear the other voice')}` : ''}<button class="go" id="n">${run.length < 5 ? t('next') : 'See your score'}</button>`);
  const me = human ? 'person' : 'bulbul', other = human ? 'bulbul' : 'person', here = screen;
  actor.set(me, v.emotion, `${human ? 'A person' : 'A bulbul bird'} looking ${low(v.emotion)}`); paint(v.emotion);
  if (felt && knew) burst(COLOURS[v.emotion]); navigator.vibrate?.(felt ? [15, 60, 25] : 30);
  main.focus({ preventScroll: true });
  player($('#v'), clip, () => actor.set(me, v.emotion));
  if (v.other) sound.load(v.other).then((c) => { if (here === screen) player($('#o'), c, () => actor.set(other, v.emotion)); }).catch(() => { if (here === screen) $('#o').hidden = true; });
  $('#n').onclick = run.length < 5 ? guess : finish;
}
function finish() {
  const n = run.length, felt = run.filter((x) => x.felt).length, knew = run.filter((x) => x.knew).length, ai = run.filter((x) => !x.human).length, fooled = run.filter((x) => !x.human && !x.knew).length;
  show(`<h1>You felt ${felt} of ${n}</h1><div class="strip" role="img" aria-label="${felt} of ${n} feelings right">${run.map((x) => `<span class="${x.felt ? '' : 'miss'}">${face(x.emotion)}</span>`).join('')}</div>
    <p>You knew who was speaking ${knew} of ${n} times. ${!ai ? '' : fooled ? `Bulbul passed as a person ${fooled === 1 ? 'once' : `${fooled} times`}.` : 'Bulbul never fooled you.'}</p><button class="go" id="s">Share your score</button><button class="quiet" id="m">Play five more</button><button class="quiet" id="a">Act a line yourself</button>`);
  actor.set(fooled ? 'bulbul' : 'person', felt * 2 >= n ? 'happy' : 'confused'); paint(felt * 2 >= n ? 'happy' : 'confused'); if (felt === n) burst('#ffcb3d');
  let card = null; scoreCard(felt, n, fooled).then((f) => { card = f; }).catch(() => { /* the text share still works */ });
  $('#s').onclick = () => share(`I felt ${felt} of ${n} feelings in Bulbul vs Bharat. Can you tell a person from an AI voice?`, location.origin, card);
  $('#m').onclick = startGuess; $('#a').onclick = act;
}
/** A Story-sized picture of the score, drawn on the player's own phone. */
async function scoreCard(felt, n, fooled) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
  const pic = (svg, w, h) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)); });
  await document.fonts.load('800 100px Anek');
  g.fillStyle = COLOURS.still; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#16243b'; g.textAlign = 'center';
  g.font = '800 72px Anek, sans-serif'; g.fillText('Bulbul vs Bharat', 540, 250);
  g.drawImage(await pic(portrait('bulbul', fooled ? 'happy' : 'sad'), 520, 580), 20, 360); g.drawImage(await pic(portrait('person', fooled ? 'confused' : 'happy'), 520, 580), 540, 360);
  g.font = '800 180px Anek, sans-serif'; g.fillText(`I felt ${felt} of ${n}`, 540, 1160);
  for (const [i, x] of run.entries()) { g.globalAlpha = x.felt ? 1 : .3; g.drawImage(await pic(face(x.emotion), 170, 170), 540 - n * 95 + i * 190 + 10, 1240); } g.globalAlpha = 1;
  g.font = '600 58px Anek, sans-serif'; g.fillText(fooled ? 'And the AI fooled me.' : 'And the AI never fooled me.', 540, 1520); g.fillText('Can you tell who is real?', 540, 1600); g.font = '800 54px Anek, sans-serif'; g.fillText(location.host, 540, 1700);
  return new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'my-score.png', { type: 'image/png' });
}

// Any phone format becomes 16 kHz mono WAV here, because browsers record in different formats.
async function toWav(blob) {
  const C = window.AudioContext || window.webkitAudioContext, c = new C(), a = await c.decodeAudioData(await blob.arrayBuffer()); c.close();
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(a.duration * 16000)), 16000), s = off.createBufferSource(); s.buffer = a; s.connect(off.destination); s.start();
  const x = (await off.startRendering()).getChannelData(0), d = new DataView(new ArrayBuffer(44 + x.length * 2)), put = (o, w) => [...w].forEach((ch, i) => d.setUint8(o + i, ch.charCodeAt(0)));
  put(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); put(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); put(36, 'data'); d.setUint32(40, x.length * 2, true);
  x.forEach((v, i) => d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return d.buffer;
}
const base64 = (buf) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(new Blob([buf])); });

async function act() {
  nav('act'); show('<p>Choosing a line…</p>'); actor.set('person', 'still'); paint(null);
  const here = screen; let l;
  try { l = await api('line?lang=' + lang); } catch (e) { if (here === screen) fail(e, act); return; }
  if (here !== screen) return;
  show(`<h3 style="margin-top:0">Say this as if you are ${low(l.emotion)}${native(l.emotion) ? ` (${native(l.emotion)})` : ''}</h3><p class="say">${esc(l.text)}</p>${l.roman ? `<p class="note">${esc(l.roman)}</p>` : ''}
    <button class="go red" id="rec">${t('record')}</button><div id="after" hidden>${playBtn('mine', 'Hear your recording')}
    <label class="check"><input type="checkbox" id="adult"><span>${both('adult')}</span></label><label class="check"><input type="checkbox" id="consent"><span>${both('consent')}</span></label>
    <button class="go" id="send" disabled>${t('send')}</button></div><button class="quiet" id="other">${t('another')}</button>${picker()}`);
  actor.set('person', l.emotion, `A person looking ${low(l.emotion)}`); paint(l.emotion);
  $('#lang').value = lang; $('#lang').onchange = async (e) => { await setLang(e.target.value); act(); }; $('#other').onclick = act;
  const mine = screen, btn = $('#rec'), send = $('#send'); let rec = null, wav = null, timer;
  const ready = () => { send.disabled = !(wav && $('#adult').checked && $('#consent').checked); }; $('#adult').onchange = $('#consent').onchange = ready;
  btn.onclick = async () => {
    if (rec?.state === 'recording') return rec.stop();
    $('.msg')?.remove(); sound.stop(); let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { return fail(new Error('The microphone is blocked. Allow it for this site. If you came from Instagram or WhatsApp, open this page in Chrome or Safari.')); }
    if (mine !== screen) return stream.getTracks().forEach((x) => x.stop());
    const C = window.AudioContext || window.webkitAudioContext, ctx = new C(), an = ctx.createAnalyser(), data = new Float32Array(an.fftSize = 1024); ctx.createMediaStreamSource(stream).connect(an);
    actor.level = () => { an.getFloatTimeDomainData(data); let s = 0; for (const v of data) s += v * v; return Math.min(1, Math.sqrt(s / data.length) * 5); };
    const parts = []; rec = new MediaRecorder(stream); rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = async () => {
      clearTimeout(timer); stream.getTracks().forEach((x) => x.stop()); ctx.close(); if (mine !== screen) return; actor.level = () => 0; btn.innerHTML = t('redo');
      try { wav = await toWav(new Blob(parts, { type: rec.mimeType })); if (mine !== screen) return; player($('#mine'), { url: URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })), env: envelope(wav) }); $('#after').hidden = false; ready(); }
      catch { fail(new Error('This recording could not be read. Record it again.')); }
    };
    rec.start(); btn.innerHTML = t('stop'); timer = setTimeout(() => rec.state === 'recording' && rec.stop(), 7500);
  };
  send.onclick = async () => {
    send.disabled = true; send.textContent = 'Checking your line…';
    try { const out = await api('perform', { session, lineId: l.id, emotion: l.emotion, audio: await base64(wav), adult: $('#adult').checked, consent: $('#consent').checked }); box.set('mine', [...box.get('mine', []), out]); if (mine === screen) sent(out); }
    catch (e) { if (mine === screen) { fail(e); send.innerHTML = t('send'); ready(); } }
  };
}
function sent({ id }) {
  show(`<h1>You are in the game</h1><p>Send the link to a friend. They must guess what you were feeling, and whether it was you or the AI.</p><button class="go" id="c">Challenge a friend</button><button class="quiet" id="m">Act another line</button><button class="quiet" id="d">Delete this recording</button>`);
  actor.set('person', 'happy'); paint('happy'); burst('#ffcb3d');
  $('#c').onclick = () => share('What was I feeling? And was it me or an AI?', `${location.origin}/?clip=${id}`); $('#m').onclick = act; $('#d').onclick = () => erase([id], act);
}
async function erase(ids, then) { const mine = box.get('mine', []); try { for (const c of mine.filter((x) => ids.includes(x.id))) await api('delete', c); box.set('mine', mine.filter((x) => !ids.includes(x.id))); then(); } catch (e) { fail(e); } }

async function map(which = 'all') {
  nav('map'); show('<p>Counting guesses…</p>', false); const here = screen; let s;
  try { s = await api('stats'); } catch (e) { if (here === screen) fail(e, () => map(which)); return; }
  if (here !== screen) return;
  const v = which === 'all' ? s.all : s.langs[which], pct = (x) => Math.round(x * 100);
  const title = { open: 'How far is AI from human feeling?', close: 'Too close to call', human: 'People still feel more real', bulbul: 'Bulbul is ahead of people' }[s.verdict];
  const words2 = (b, h) => (b.share === null || h.share === null ? [b.share === null ? `Bulbul needs ${s.minGuesses - b.n} more guesses.` : `Bulbul ${pct(b.share)}%.`, h.share === null ? `People need ${s.minGuesses - h.n} more guesses.` : `People ${pct(h.share)}%.`].join(' ') : `Bulbul ${pct(b.share)}%, people ${pct(h.share)}%. ${b.share === h.share ? 'Level.' : `${Math.abs(pct(b.share) - pct(h.share))} points ${b.share > h.share ? 'ahead' : 'behind'}.`}`);
  show(`<h1>${title}</h1><p>${s.guesses} ${s.guesses === 1 ? 'guess' : 'guesses'} so far. Each marker shows how often listeners felt what the speaker meant. The dashed line is pure luck, 20%.</p>${picker(true)}
    <section style="margin-top:20px">${v.bulbul.cells.map((b, i) => { const h = v.human.cells[i]; return `<div class="gap">${face(b.emotion)}<h3>${NAMES[b.emotion]}</h3><div><div class="rail" aria-hidden="true"><i class="chance"></i>${b.share !== null && h.share !== null ? `<i class="between" data-l="${Math.min(b.share, h.share) * 100}" data-w="${Math.abs(b.share - h.share) * 100}"></i>` : ''}${h.share === null ? '' : `<span class="pin" data-l="${h.share * 100}">${portrait('person', b.emotion)}</span>`}${b.share === null ? '' : `<span class="pin" data-l="${b.share * 100}">${portrait('bulbul', b.emotion)}</span>`}</div><p class="note" style="margin:0">${words2(b, h)}</p></div></div>`; }).join('')}</section>
    ${v.bulbul.thoughtHuman === null ? '' : `<p>Listeners took Bulbul for a person ${pct(v.bulbul.thoughtHuman)}% of the time.</p>`}
    ${s.rematches.length ? `<h2 style="margin-top:28px">Rematches</h2><p>When people win a feeling, Bulbul tries it again in other ways. Your guesses decide which way works.</p>${s.rematches.map((r) => { const best = r.takes.every((x) => x.share !== null) ? r.takes.reduce((a, b) => (b.share > a.share ? b : a)) : null; return `<div class="gap">${face(r.emotion)}<h3>${NAMES[r.emotion]}, ${LANGUAGES[r.lang].english}</h3><p class="note" style="margin:0">${r.takes.map((x) => `${x.name}: ${x.share === null ? `needs ${s.minGuesses - x.n}` : pct(x.share) + '%'}`).join('. ')}.${best ? ` Leading: ${best.name}.` : ''}</p></div>`; }).join('')}` : ''}
    ${s.report ? `<div class="report"><h3 style="margin-top:0">What the guesses say</h3>${s.report.text.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}<p class="note">Written by Sarvam 105B from ${s.report.guesses} guesses.</p></div>` : ''}
    <button class="go" id="g">Add your guesses</button><p class="note">This is a public game, not a controlled study. <a href="/api/data">Download every guess</a> as open data, with no names and no audio.</p>`, false);
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-l]', main).forEach((x) => { x.style.left = x.dataset.l + '%'; if (x.dataset.w) x.style.width = x.dataset.w + '%'; })));
  $('#lang').value = which; $('#lang').onchange = (e) => map(e.target.value); $('#g').onclick = startGuess;
}
function about() {
  nav(''); const mine = box.get('mine', []);
  show(`<h1>How it works</h1><p>AI voices are usually scored by other machines. But only people can say whether a voice makes them feel something. This game asks them, and has real people act the same lines, so the AI is compared with human acting and not with perfection.</p>
    <h3>What each Sarvam tool does</h3><p><b>Sarvam’s latest TTS model</b> plays Bulbul and acts each line in five feelings. <b>Saaras</b> hears what a player recorded. <b>Prism</b> checks that the player said the given line, and rejects lines whose words already give the feeling away. <b>Sarvam Translate</b> writes the instructions in eight languages and turns every line back into English, so we can check it. <b>Sarvam 105B</b> explains the results, using only the numbers we counted.</p>
    <h3>Keeping it fair</h3><p>Every clip gets the same volume, trimming and sound quality. Your guess is saved before you see the answer. Background noise can hint that a voice is human, so trust the feeling results more than the “who spoke” results.</p>
    <h3>Your voice and privacy</h3><p>You must be 18 or older to record. We keep your recording, its line and its feeling, without your name. It is used only in this game and its hackathon report. Recordings go to Sarvam to check the words. You can delete yours at any time from the phone you used.</p>
    ${mine.length ? `<button class="quiet" id="d">Delete my ${mine.length === 1 ? 'recording' : `${mine.length} recordings`}</button>` : ''}<button class="go" id="g">Guess five voices</button>`, false);
  if (mine.length) $('#d').onclick = () => erase(mine.map((x) => x.id), about); $('#g').onclick = () => { history.replaceState(null, '', '/'); startGuess(); };
}
$$('nav button').forEach((b) => { b.onclick = () => { if (location.hash) history.replaceState(null, '', '/'); ({ guess: startGuess, act, map: () => map() })[b.dataset.go](); }; });
addEventListener('hashchange', () => (location.hash === '#about' ? about() : home()));
$('#shut').onclick = () => $('#help').close(); $('#helpBtn').onclick = howTo; $('#help').onclick = (e) => { if (e.target.id === 'help') e.target.close(); };
loadReady().then(loadWords).then(() => { if (screen === 0) (location.hash === '#about' ? about : challenge ? startGuess : home)(); });
