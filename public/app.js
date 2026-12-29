import { enter3d, Actor, COLOURS, face, portrait } from '/cast.js';
import { ABOUT, FEELINGS, LANGUAGES, UI } from '/languages.js';
import { agentFactory, linkNumbers, stopTune } from '/agents.js';
import { callCard, coachCard, feltCard, quickCard, recipeCard, reportCard, voiceCheckup } from '/report.js';
import { studio } from '/studio.js';
import { live } from '/live.js';
import { teacher } from '/teach.js';
import { CUP, arcade } from '/games.js';
import { sayIt } from '/sayit.js';
import { bulbulLive } from '/quiz.js';
import { kidsZone } from '/kids.js';
import { takeBreak } from '/reset.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), actor = new Actor($('#actor')), flood = $('#flood'), bubble = $('#bubble');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const box = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: play still works */ } } };
const session = box.get('session') || [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
box.set('session', session);

const NAMES = { happy: 'Happy', sad: 'Sad', angry: 'Angry', fear: 'Scared', confused: 'Confused' };
/** The reasons the server counts, and the words shown for them. */
const REASONS = { robotic: 'robotic', feeling: 'feelingOff', pauses: 'pauses', words: 'words', emphasis: 'emphasis', perfect: 'perfect', other: 'other' };
const known = (l) => (Object.hasOwn(LANGUAGES, l || '') ? l : null);
// First visit: the phone's own language if the game has it, otherwise English. The language button is on every screen.
const mine = () => (navigator.languages || []).map((l) => l.slice(0, 2).toLowerCase().replace(/^or$/, 'od')).find(known);
let lang = known(box.get('lang', '')) || mine() || 'en';
let view = () => home(), key = home; // what to open again after the language changes, and the name of that screen
const look = (f, name = f) => { view = f; key = name; };
const ui = () => LANGUAGES[lang].ui || lang;
const t = (k) => esc(UI[ui()][k]);
/** The player's language, with small English beneath for people who speak a language but do not read it. */
const two = (k) => t(k) + (ui() === 'en' ? '' : `<small>${esc(UI.en[k])}</small>`);
const feel = (e) => esc(LANGUAGES[lang].feelings?.[FEELINGS.indexOf(e)] || NAMES[e]);
const feel2 = (e) => (ui() === 'en' ? `<b>${NAMES[e]}</b>` : `<b>${feel(e)}</b><span>${NAMES[e]}</span>`);
const challenge = new URLSearchParams(location.search).get('clip');
let games = null, zones = null, usedChallenge = false, run = [], screen = 0, stopHome = 0;
const heard = new Set(box.get('heard', []));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

async function api(path, body) {
  let r;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); }
  catch { throw new Error('No internet connection. Check it and try again.'); }
  const o = await r.json().catch(() => ({ error: 'Something failed on our side. Try again in a minute.' }));
  if (!r.ok) throw Object.assign(new Error(o.error), { status: r.status });
  return o;
}
let ready = null; // languages that have voices
const open = (k) => !ready || ready.includes(k);
let spoken = []; // languages with a spoken guide
async function loadReady() { try { const r = await api('ready'); ready = r.ready; spoken = r.guide || []; document.body.classList.toggle('nocalls', !r.calls); } catch { ready = null; } if (ready?.length && !ready.includes(lang)) lang = ready.includes('en') ? 'en' : ready[0]; }
/** Everything outside the main area follows the language too. */
function frame() {
  document.documentElement.lang = ui() === 'od' ? 'or' : ui();
  for (const [k, s] of Object.entries({ guess: 'navPlay', say: 'syN', teach: 'tcN', agents: 'navAgents' })) $(`nav [data-go=${k}] span`).innerHTML = t(s);
  $('#helpBtn').setAttribute('aria-label', UI[ui()].how); $('#topBtn').innerHTML = CUP; $('#topBtn').setAttribute('aria-label', UI[ui()].gmBoard);
  $('#ht').innerHTML = t('how'); $('#steps').innerHTML = ['s1', 's2', 's3', 's4'].map((k) => `<li>${two(k)}</li>`).join(''); $('#who').innerHTML = two('name'); $('#shut').innerHTML = t('ok');
  $('#langBtn').innerHTML = `${GLOBE}<b>${LANGUAGES[lang].name}</b>`; $('#langBtn').setAttribute('aria-label', `Language: ${LANGUAGES[lang].english}. Change language`);
}
const FACE = '<svg class="globe" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4.5"/><path d="M3.5 21c.6-4.6 4-7 8.5-7s7.9 2.4 8.5 7" stroke-linecap="round"/></g></svg>', GLOBE = '<svg class="globe" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.8 9h18.4M2.8 15h18.4"/></g></svg>';
/** The language list. English first, and every name also in English, so nobody gets stuck in a script they cannot read. */
function pickLang() {
  const d = $('#langBox'), order = Object.entries(LANGUAGES).sort((a, b) => (b[0] === 'en') - (a[0] === 'en') || Boolean(a[1].ui) - Boolean(b[1].ui));
  $('#langT').innerHTML = two('lang');
  $('#langList').innerHTML = order.map(([k, v]) => `<button data-pick="${k}" aria-pressed="${k === lang}" ${open(k) ? '' : 'disabled'}>${v.name}${v.name === v.english ? '' : `<small>${v.english}</small>`}</button>`).join('');
  $$('[data-pick]', d).forEach((b) => { b.onclick = () => { d.close(); if (b.dataset.pick === lang) return; setLang(b.dataset.pick); trail.same = true; view(); }; });
  d.showModal(); $('[aria-pressed=true]', d)?.focus();
}
/** Who is playing: the name, and a clean start for someone else on the same phone. */
function whoPlays(fresh = false) {
  const d = $('#meBox'), shut = () => { d.close(); d.innerHTML = ''; }; d.innerHTML = `<h2 id="meT">${t('plY')}</h2><form id="mf"><div><label for="meL">${t('lang')}</label><select id="meL">${Object.entries(LANGUAGES).filter(([k]) => open(k)).sort((a, b) => (b[0] === 'en') - (a[0] === 'en')).map(([k, v]) => `<option value="${k}" ${k === lang ? 'selected' : ''}>${v.name === v.english ? v.name : `${v.name} (${v.english})`}</option>`).join('')}</select></div>${games.nameField()}<button class="go">${t('gmSave')}</button></form>${box.get('nick', '') && !fresh ? `<div class="newbie"><p class="note">${t('plC')}</p><button class="quiet" id="newP">${t('plN')}</button></div>` : ''}`;
  d.onclick = (e) => { if (e.target === d) shut(); }; $('#mf').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#mf .go'), l = $('#meL').value, name = $('#mynick').value.trim(); b.disabled = true;
    try { if (name.length > 1) { box.set('nickAt', 0); await games.keepName(name); } shut(); if (l !== lang) setLang(l); trail.same = true; view(); } catch (err) { b.disabled = false; $('.myname small', d).textContent = err.message; }
  };
  if ($('#newP')) $('#newP').onclick = () => { const keep = ['lang', 'vol']; try { Object.keys(localStorage).forEach((k) => { if (!keep.includes(k)) localStorage.removeItem(k); }); sessionStorage.setItem('fresh', '1'); } catch { /* private mode: there is nothing to clear */ } location.href = '/'; };
  d.showModal();
}
const setLang = (l) => { lang = l; box.set('lang', l); frame(); };

function paint(feeling) { flood.classList.remove('on'); if (!feeling) return; flood.style.setProperty('--feel', COLOURS[feeling]); void flood.offsetWidth; flood.classList.add('on'); }
// ---- the Back button. Every screen is one step, so Back goes to the screen before and not out of the game. Someone who came
// through a friend's link lands on the first screen when they go back.
const trail = { views: [], at: 0, shown: null, name: null, same: false, moving: false, hash: location.hash };
function remember() {
  if (trail.shown === view) return; const first = trail.shown === null, same = trail.same || trail.name === key; trail.shown = view; trail.name = key; trail.same = false;
  if (trail.moving) { trail.moving = false; trail.views[trail.at] = view; return; }
  if (first) { trail.views = [home]; history.replaceState({ at: 0 }, ''); if (key === home) { trail.hash = location.hash; return; } }
  else if (same) { trail.views[trail.at] = view; if (!trail.landed) return; }
  // A tapped link such as #about has already made its own step in the browser.
  trail.at++; trail.views.length = trail.at; trail.views[trail.at] = view; history[trail.landed ? 'replaceState' : 'pushState']({ at: trail.at }, ''); trail.landed = false; trail.hash = location.hash;
}
addEventListener('popstate', (e) => { const at = e.state?.at; if (!Number.isInteger(at)) return; trail.hash = location.hash; if (at === trail.at) return; trail.at = at; trail.moving = true; $$('dialog[open]').forEach((d) => d.close()); if (!at && location.hash) history.replaceState(history.state, '', '/'); (trail.views[at] || home)(); });
function show(html, staged = true) {
  remember();
  screen++; games?.leave(); zones?.leave(); stopTune(); document.body.classList.remove('gaming', 'airing', 'kids'); clearInterval(stopHome); sound.stop(); actor.level = () => 0; bubble.hidden = true;
  document.body.classList.remove('talking', 'lesson'); document.body.classList.toggle('staged', staged); document.body.classList.toggle('home', html.startsWith('<div class="rowwrap"')); $('#show').hidden = !staged; main.innerHTML = html; scrollTo(0, 0);
}
const nav = (name) => $$('nav button').forEach((b) => (b.dataset.go === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
function fail(e, again) {
  $('.msg')?.remove(); const m = document.createElement('div'); m.className = 'msg'; m.setAttribute('role', 'alert'); m.textContent = e.message; main.append(m);
  if (again) { const b = document.createElement('button'); b.className = 'quiet'; b.textContent = 'Try again'; b.onclick = again; m.append(b); }
  m.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
const chips = () => `<div class="langs" role="group" aria-label="${t('lang')}">${Object.entries(LANGUAGES).sort((a, b) => open(b[0]) - open(a[0]) || Boolean(a[1].ui) - Boolean(b[1].ui)).map(([k, v]) => `<button data-lang="${k}" aria-pressed="${k === lang}" ${open(k) ? '' : 'disabled title="Voices coming soon"'}>${v.name}</button>`).join('')}</div>`;
const onChips = (then) => $$('[data-lang]').forEach((b) => { b.onclick = () => { setLang(b.dataset.lang); then(); }; });
const picker = (all) => `<label for="lang"><h3>${t('lang')}</h3></label><select id="lang">${all ? '<option value="all">All languages</option>' : ''}${Object.entries(LANGUAGES).filter(([k]) => all || open(k)).map(([k, v]) => `<option value="${k}">${v.name === v.english ? v.name : `${v.name} (${v.english})`}</option>`).join('')}</select>`;

// ---- sound: the clip plays normally while its loudness, measured once, moves the character
const envelope = (buf) => { const d = new DataView(buf), step = 320, out = []; for (let i = 44; i + step * 2 <= buf.byteLength; i += step * 2) { let s = 0; for (let j = 0; j < step; j++) { const v = d.getInt16(i + j * 2, true) / 32768; s += v * v; } out.push(Math.sqrt(s / step)); } const top = Math.max(.01, ...out); return out.map((v) => v / top); };
const sound = {
  audio: new Audio(), env: [], button: null, others: [], line: 'BroadcastChannel' in window ? new BroadcastChannel('bulbul-voice') : null,
  /** Only one voice speaks at a time, also when the site is open in two tabs: whoever starts asks the other tab to be quiet. */
  claim() { this.line?.postMessage('quiet'); },
  /** A second player for the Kids Zone, the breaks and the quiz. It follows the same rule. */
  extra() { const a = new Audio(); a.addEventListener('play', () => this.claim()); this.others.push(a); return a; },
  stop() { this.audio.pause(); this.button?.classList.remove('on'); this.button = null; },
  async load(id) { const r = await fetch('/api/audio?id=' + id); if (!r.ok) throw new Error('This voice could not be loaded. Try again.'); const buf = await r.arrayBuffer(); return { url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })), env: envelope(buf) }; }
};
sound.audio.addEventListener('play', () => sound.claim()); if (sound.line) sound.line.onmessage = () => { sound.stop(); sound.others.forEach((a) => a.pause()); games?.hush(); };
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
    games?.hush(); actor.level = () => (sound.button === btn ? clip.env[Math.floor(sound.audio.currentTime / .02)] || 0 : 0);
    try { await sound.audio.play(); tick(); } catch { sound.stop(); /* the browser wants a tap first */ }
  };
  return btn.onclick;
}
const playBtn = (id, text) => `<button class="play" id="${id}" aria-label="${text}"><b></b><span class="bars" aria-hidden="true"></span></button>`;
function burst(colour) {
  if (calm()) return; if (actor.stage) return actor.stage.celebrate(colour); const bits = $('#bits');
  for (let i = 0; i < 26; i++) { const b = document.createElement('i'); b.style.background = i % 3 ? '#fff' : colour; bits.append(b); const a = (i / 26) * 6.283, d = 130 + Math.random() * 150; b.animate([{ transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-40px) scaleY(.3)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-${d}px) scaleY(${1 + Math.random()})`, opacity: 1, offset: .6 }, { transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-${d + 40}px) scaleY(.2)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => b.remove(); }
}
/** One small count for the owner's dashboard, without a name or an address. */
const tell = (event) => api('vote', { event, lang, wide: innerWidth > 899, session }).catch(() => { /* never in the player's way */ });
async function share(text, url, file) {
  tell('share');
  if (file && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ text: `${text} ${url}`, files: [file] }); } catch { /* closed */ } return; }
  if (navigator.share) { try { await navigator.share({ text, url }); } catch { /* closed */ } return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener');
}

/** The host explains the game aloud. One voice, recorded once and dubbed into every language. */
const guides = {};
async function hearGuide() {
  const b = $('#how'), l = ui(), here = screen; if (sound.button === b) return sound.stop();
  clearInterval(stopHome); sound.stop(); b.disabled = true;
  try {
    const c = (guides[l] ||= await fetch('/api/audio?v=2&guide=' + l).then(async (r) => { if (!r.ok) throw new Error('The guide could not be loaded. Try again.'); const f = await r.blob(); let env = [0]; try { env = envelope(await toWav(f)); } catch { /* the voice still plays */ } return { url: URL.createObjectURL(f), env }; }));
    if (here !== screen) return; b.disabled = false; bubble.hidden = true; actor.set('bulbul', 'happy', 'The bulbul explains how to play'); paint('happy');
    sound.button = b; b.classList.add('on'); sound.audio.src = c.url; sound.audio.onended = () => sound.stop();
    actor.level = () => (sound.button === b ? c.env[Math.floor(sound.audio.currentTime / .02)] || 0 : 0);
    await sound.audio.play();
  } catch (e) { if (here === screen) { b.disabled = false; sound.stop(); fail(e); } }
}
const examples = {}; // one line in five feelings, per language
const example = async (l) => (examples[l] ||= await api('sample?lang=' + l));
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
/** Installing the site like an app. Android and computers offer it through the browser. An iPhone needs two taps in its own menu, so the page says which. */
const install = { ask: null, own: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, apple: () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  card() { return this.own() ? '' : `<div class="getapp" id="getapp" ${this.ask || this.apple() ? '' : 'hidden'}><img src="/icon-192.png" alt="" width="56" height="56"><div><b>${t('inA')}</b>${this.apple() ? `<small>${t('inB')}</small>` : ''}</div>${this.apple() ? '' : `<button class="go" id="inst">${t('inA')}</button>`}</div>`; },
  open() { const b = $('#inst'); if (b) b.onclick = async () => { const a = install.ask; if (!a) return; install.ask = null; a.prompt(); await a.userChoice.catch(() => {}); $('#getapp')?.remove(); }; } };
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install.ask = e; const c = $('#getapp'); if (c) c.hidden = false; });
/** The first screen is a game: one line, three voices, three faces. It explains itself in the time it takes to tap once. */
async function home() {
  nav(''); look(home);
  show(`<div class="rowwrap"><button class="langpill" id="pick">${GLOBE}<span>${LANGUAGES[lang].name}</span><em>${ui() === 'en' ? 'Change language' : `${t('lang')}<small>Change language</small>`}</em></button><button class="langpill me" id="me">${FACE}<span>${esc(box.get('nick', '')) || t('plY')}</span></button></div><h1><span>${t('hmH')}</span> <span>${t('head1')}</span></h1><p class="lead">${t('hmL')}</p>
    <div id="mini"><button class="go" id="mgo">${PLAY}${t('listen')}</button></div>
    <nav class="doors" aria-label="Bulbul">${[['games', '🎮', 'gmT'], ['quiz', '🏆', 'qzMake'], ['kids', '🥭', 'kdT'], ['rest', '🌿', 'rsT']].map(([k, i, n]) => `<button data-door="${k}"><i aria-hidden="true">${i}</i>${t(n)}</button>`).join('')}</nav>
    <section class="arc"><h2>${t('gmT')}</h2>${games.tale()}${games.star()}<div class="agents row">${games.tiles()}</div>${games.card()}<button class="quiet" id="all">${t('gmMore')}</button></section>
    ${zones.quiz()}
    ${install.card()}${say.card()}
    <section class="second"><h2><span>${t('tcH1')}</span> <span>${t('tcH2')}</span></h2><p>${t('tcL')}</p><button class="quiet" id="tch">${t('tcT')}</button></section>
    <section class="meet"><h2>${t('agNew')}</h2><div class="agents row">${agents.strip(8)}</div><button class="quiet" id="ag">${t('agAll')}</button></section>
    <section class="why"><h2>${t('why')}</h2><div class="reasons">${['😂', '🧒', '🍎', '💼', '👂'].map((e, n) => `<div><i aria-hidden="true">${e}</i><b>${t(`y${n + 1}`)}</b><p>${t(`y${n + 1}t`)}</p></div>`).join('')}</div><p class="note">${t('whyText')} ${t('name')}</p><button class="quiet" id="res">${t('navResults')}</button>${spoken.includes(ui()) ? `<button class="quiet hearit" id="how"><b></b>${t('guide')}</button>` : ''}</section>`);
  $('#pick').onclick = pickLang; $('#me').onclick = () => whoPlays(); install.open(); $$('[data-door]').forEach((b) => { b.onclick = () => (b.dataset.door === 'games' ? games.hub() : zones.go(b.dataset.door)); }); if ($('#how')) $('#how').onclick = hearGuide; $('#res').onclick = () => map(); $('#all').onclick = games.hub;
  $('#tch').onclick = lessons.start; games.open(); say.openCard(); zones.open(); $('#ag').onclick = agents.gallery; $$('.meet [data-agent]').forEach((b) => { b.onclick = () => agents.talk(b.dataset.agent); });
  actor.set('bulbul', 'still', 'A bulbul bird, ready to speak'); paint(null); mini();
}
/** Three voices with the same words. The bird keeps a straight face until you answer. */
async function mini() {
  const here = screen, l = lang, alive = () => here === screen, clips = {}, score = [], mouth = document.createElement('i'); let s = null, busy = false;
  const order = [...FEELINGS.filter((e) => e !== 'confused')].sort(() => Math.random() - .5).slice(0, 3), load = (e) => (clips[e] ||= sound.load(s.clips[e]).catch((x) => { delete clips[e]; throw x; }));
  const first = example(l).then((r) => { s = r; if (alive() && r.line) { bubble.textContent = r.line.text; bubble.hidden = false; load(order[0]).catch(() => {}); } return r; }); first.catch(() => { /* asked again on the tap */ });
  const dots = () => `<span class="minidots" role="img" aria-label="${score.length} / 3">${[0, 1, 2].map((i) => `<i class="${score[i] === undefined ? '' : score[i] ? 'yes' : 'no'}"></i>`).join('')}</span>`;
  $('#mgo').onclick = async () => { const b = $('#mgo'); if (busy) return; busy = true; b.disabled = true; try { if (!s) { delete examples[l]; s = await (s ? s : first.catch(() => example(l))); } if (!alive()) return; if (!s.line) return games.hub(); await round(0); } catch (e) { if (alive()) { b.disabled = false; fail(e); } } finally { busy = false; } };
  async function round(i) {
    const e = order[i], c = await load(e); if (!alive()) return; if (order[i + 1]) load(order[i + 1]).catch(() => {}); heard.add(s.clips[e]); box.set('heard', [...heard].slice(-80));
    const others = FEELINGS.filter((x) => x !== e && x !== 'confused').sort(() => Math.random() - .5).slice(0, 2), three = [e, ...others].sort((a, b) => FEELINGS.indexOf(a) - FEELINGS.indexOf(b)), hear = () => { actor.set('bulbul', 'still', 'The bulbul speaks with a straight face'); paint(null); speak(mouth, c); };
    $('#mini').innerHTML = `<div class="minitop"><button class="replay" id="rep" aria-label="${t('again')}">${PLAY}</button><h2 id="mq" aria-live="polite">${t('feelQ')}</h2>${dots()}</div><div class="minifaces">${three.map((x) => `<button data-m="${x}">${face(x)}${feel2(x)}</button>`).join('')}</div>`;
    hear(); $('#rep').onclick = hear; let done = false;
    $$('[data-m]').forEach((b) => { b.onclick = () => {
      if (done) return; done = true; const ok = b.dataset.m === e; score.push(ok); navigator.vibrate?.(ok ? [15, 60, 25] : 30); $$('[data-m]').forEach((o) => { o.classList.add(o.dataset.m === e ? 'yes' : o === b ? 'no' : 'dim'); });
      const q = $('#mq'); q.innerHTML = ok ? t('hmY') : `${t('hmA')}: ${feel(e)}`; q.classList.toggle('won', ok); $('.minidots').outerHTML = dots(); $('#rep').onclick = null;
      actor.set('bulbul', e, `The bulbul looks ${NAMES[e].toLowerCase()}`); paint(e); speak(mouth, c); if (ok) burst(COLOURS[e]);
      const len = Math.max(1700, Math.min(3600, c.env.length * 20 + 500)); setTimeout(() => { if (alive()) (i < 2 ? round(i + 1) : end()); }, len);
    }; });
  }
  function end() {
    const n = score.filter(Boolean).length; tell('mini'); sound.stop(); actor.set('bulbul', n > 1 ? 'happy' : 'confused', 'The bulbul'); paint(n > 1 ? 'happy' : 'confused'); if (n === 3) burst(COLOURS.happy);
    $('#mini').innerHTML = `<div class="minitop"><h2>${t('hmS').replace('{n}', n)}</h2>${dots()}</div><button class="go" id="mp">${t('hmG')}</button>`; $('#mp').onclick = games.hub;
  }
}
/** Plays a clip and moves the character with it, without a player bar. */
function speak(key, clip) { sound.stop(); games?.hush(); sound.button = key; sound.audio.src = clip.url; sound.audio.onended = () => sound.stop(); actor.level = () => (sound.button === key ? clip.env[Math.floor(sound.audio.currentTime / .02)] || 0 : 0); sound.audio.play().catch(() => sound.stop()); }

const startGuess = () => { run = []; guess(); };
const dots = () => `<div class="dots" role="img" aria-label="${run.length + 1} / 5">${[0, 1, 2, 3, 4].map((i) => `<i class="${i === run.length ? 'now' : ''}" ${run[i] ? `style="background:${COLOURS[run[i].emotion]}"` : ''}></i>`).join('')}</div>`;
async function guess() {
  nav('guess'); look(guess, 'guess'); show(`<p>${t('loading')}</p>`); actor.set('hidden', 'still', 'A hidden speaker'); paint(null);
  const here = screen; let r, clip;
  try {
    const q = new URLSearchParams({ lang, session, heard: [...heard].join(',') });
    if (challenge && !usedChallenge) { q.set('clip', challenge); usedChallenge = true; }
    r = await api('round?' + q);
    if (!r.done) clip = await sound.load(r.id);
  } catch (e) { if (here === screen) fail(e, guess); return; }
  if (here !== screen) return;
  if (r.done) {
    if (run.length) return finish();
    show(`<h2>${t('empty')}</h2>${chips()}<button class="go" id="a">${t('recordToo')}</button>`);
    actor.set('person', 'confused'); onChips(startGuess); $('#a').onclick = act; return;
  }
  if (known(r.lang) && r.lang !== lang) { lang = r.lang; frame(); } // a friend's clip: follow it, but keep the player's own choice saved
  show(`${dots()}<p class="say">${esc(r.text)}</p>${r.roman ? `<p class="note">${esc(r.roman)}</p>` : ''}${playBtn('v', UI[ui()].listen)}<div id="ask"></div>`);
  player($('#v'), clip)();
  const now = screen, ask = $('#ask'); let e = null;
  // One question at a time. A tap answers it and brings the next one.
  const first = () => {
    ask.innerHTML = `<h2 class="q" tabindex="-1">${two('feelQ')}</h2><div class="faces big" role="group" aria-label="${t('feelQ')}">${FEELINGS.map((x) => `<button data-e="${x}">${face(x)}${feel2(x)}</button>`).join('')}</div>`;
    $$('[data-e]', ask).forEach((b) => { b.onclick = () => { e = b.dataset.e; navigator.vibrate?.(8); second(); }; });
  };
  const second = () => {
    ask.innerHTML = `<button class="chosen" id="back" aria-label="${t('you')}: ${feel(e)}">${face(e)}<span>${t('you')}: <b>${feel(e)}</b></span><i aria-hidden="true">✎</i></button><h2 class="q" tabindex="-1">${two('whoQ')}</h2><div class="two" role="group" aria-label="${t('whoQ')}"><button data-h="1">${portrait('person', 'still')}<span>${two('person')}</span></button><button data-h="0">${portrait('bulbul', 'still')}<span>AI<small>Bulbul</small></span></button></div>`;
    $('.q', ask).focus({ preventScroll: true }); ask.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); $('#back').onclick = first;
    $$('[data-h]', ask).forEach((b) => { b.onclick = () => { navigator.vibrate?.(8); third(b.dataset.h === '1'); }; });
  };
  // Two quick taps before the answer is shown, so the answer cannot colour them. Both can be skipped.
  const third = (h) => {
    const q = ['natural', 'clear', 'stress'][Math.floor(Math.random() * 3)], said = {};
    ask.innerHTML = `<div class="said"><span class="chosen still">${face(e)}<b>${feel(e)}</b></span><span class="chosen still">${portrait(h ? 'person' : 'bulbul', 'still')}<b>${h ? t('person') : 'AI'}</b></span></div>
      <h2 class="q" tabindex="-1">${two(q)}</h2><div class="pick three" role="group" aria-label="${t(q)}">${['yes', 'partly', 'no'].map((k) => `<button data-r="${k}" aria-pressed="false">${two(k)}</button>`).join('')}</div>
      <h2 class="q">${two('sureQ')}</h2><div class="pick" role="group" aria-label="${t('sureQ')}">${['sure', 'unsure'].map((k) => `<button data-s="${k}" aria-pressed="false">${two(k)}</button>`).join('')}</div>
      <button class="link" id="skip">${t('skip')}</button>`;
    $('.q', ask).focus({ preventScroll: true }); ask.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    const done = async () => {
      $$('button', ask).forEach((x) => { x.disabled = true; });
      try { const v = await api('vote', { id: r.id, session, guess: e, saysHuman: h, sure: said.sure, rate: said.rate && [q, said.rate] }); if (now === screen) reveal(clip, e, h, v, r.id); } catch (x) { if (now === screen) { third(h); fail(x); } }
    };
    const tap = (set, key, value) => $$(`[data-${set}]`, ask).forEach((b) => { b.onclick = () => { navigator.vibrate?.(8); said[key] = value(b); $$(`[data-${set}]`, ask).forEach((x) => x.setAttribute('aria-pressed', x === b)); if (said.rate && said.sure !== undefined) done(); }; });
    tap('r', 'rate', (b) => b.dataset.r); tap('s', 'sure', (b) => b.dataset.s === 'sure'); $('#skip').onclick = done;
  };
  first();
}
function reveal(clip, e, h, v, id) {
  const felt = e === v.emotion, human = v.source === 'human', knew = h === human;
  run.push({ felt, knew, human, emotion: v.emotion });
  const row = (art, label, truth, ok, said) => `<li class="${ok ? 'yes' : 'no'}">${art}<span><small>${label}</small><b>${truth}</b>${ok ? '' : `<small>${t('you')}: ${said}</small>`}</span><i aria-hidden="true">${ok ? '✓' : '✗'}</i></li>`;
  show(`${dotsDone()}<h1>${t(felt && knew ? 'both' : felt || knew ? 'one' : 'none')}</h1><ul class="answer">${row(face(v.emotion), t('feeling'), feel(v.emotion), felt, feel(e))}${row(portrait(human ? 'person' : 'bulbul', 'still'), t('speaker'), human ? t('person') : 'AI', knew, h ? t('person') : 'AI')}</ul>
    ${v.crowd.total > 1 ? `<p class="note">${t('others')}: ${v.crowd.right} / ${v.crowd.total}</p>` : ''}
    ${v.from === 'subesco' ? '<p class="note">Voice: a professional actor, from the open SUBESCO corpus, <a href="https://doi.org/10.5281/zenodo.4526477">CC BY 4.0</a>.</p>' : ''}
    ${!human || !h ? `<section id="why" class="whybox"><h3>${two('whyQ')}</h3><div class="ticks">${Object.entries(REASONS).map(([k, w]) => `<button data-w="${k}" aria-pressed="false">${t(w)}</button>`).join('')}</div><div id="more" hidden><input id="note" maxlength="200" placeholder="${t('note')}" aria-label="${t('note')}"><button class="quiet" id="tell">${t('sendWhy')}</button></div></section>` : ''}
    <button class="go stay" id="n">${t(run.length < 5 ? 'next' : 'see')}</button><h3>${t('again')}</h3>${playBtn('v', UI[ui()].again)}${v.other ? `<div id="cmp"><h3>${t(human ? 'cmpAi' : 'cmpPerson')}</h3>${playBtn('o', UI[ui()][human ? 'cmpAi' : 'cmpPerson'])}</div>` : ''}`);
  const me = human ? 'person' : 'bulbul', other = human ? 'bulbul' : 'person', here = screen;
  actor.set(me, v.emotion, `${human ? 'A person' : 'The AI'} acting ${NAMES[v.emotion].toLowerCase()}`); paint(v.emotion);
  if (felt && knew) burst(COLOURS[v.emotion]); navigator.vibrate?.(felt ? [15, 60, 25] : 30);
  main.focus({ preventScroll: true });
  player($('#v'), clip, () => actor.set(me, v.emotion));
  if (v.other) sound.load(v.other).then((c) => { if (here === screen) player($('#o'), c, () => actor.set(other, v.emotion)); }).catch(() => { if (here === screen) $('#cmp').hidden = true; });
  let told = false;
  /** Sends the ticks once: with the Send button, or quietly when the player moves on. */
  const tell = async () => {
    const reasons = $$('[data-w][aria-pressed=true]').map((b) => b.dataset.w); if (told || !reasons.length) return; told = true;
    const box = $('#why'), note = $('#note').value; if (box) box.innerHTML = `<p class="note" role="status" style="margin:0">${t('thanks')}</p>`;
    try { await api('vote', { id, session, reasons, note }); } catch { /* the guess itself is already counted */ }
  };
  $$('[data-w]').forEach((b) => { b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); $('#more').hidden = !$('[data-w][aria-pressed=true]'); }; });
  if ($('#tell')) $('#tell').onclick = tell;
  const on = run.length < 5 ? guess : finish; $('#n').onclick = () => { tell(); on(); };
}
const dotsDone = () => `<div class="dots" role="img" aria-label="${run.length} / 5">${[0, 1, 2, 3, 4].map((i) => `<i ${run[i] ? `style="background:${COLOURS[run[i].emotion]}"` : ''}></i>`).join('')}</div>`;
function finish() {
  const n = run.length, felt = run.filter((x) => x.felt).length, knew = run.filter((x) => x.knew).length, points = felt + knew, good = points >= n, fooled = run.some((x) => !x.human && !x.knew);
  show(`<p class="lead" style="margin:0">${t('score')}</p><p class="score">${points}<span> / ${n * 2}</span></p><ul class="answer slim"><li>${face('happy')}<span><b>${t('feeling')}</b></span><i>${felt} / ${n}</i></li><li>${portrait('bulbul', 'still')}<span><b>${t('speaker')}</b></span><i>${knew} / ${n}</i></li></ul>
    <button class="go" id="s">${t('share')}</button><button class="quiet" id="tch">${t('tcT')}</button><button class="quiet" id="m">${t('more')}</button><button class="quiet" id="a">${t('btT')}</button>`);
  actor.set(fooled ? 'bulbul' : 'person', good ? 'happy' : 'confused'); paint(good ? 'happy' : 'confused'); if (points === n * 2) burst('#ffcb3d');
  let card = null; scoreCard(points, n, fooled).then((f) => { card = f; }).catch(() => { /* the text share still works */ });
  $('#s').onclick = () => share(`Bulbul vs Bharat: ${points} / ${n * 2}. ${UI[ui()].head1} ${UI[ui()].head2}`, location.origin, card);
  $('#m').onclick = startGuess; $('#a').onclick = () => rooms.battle(); $('#tch').onclick = lessons.start;
}
/** A Story-sized picture of the score, drawn on the player's own phone. */
async function scoreCard(points, n, fooled) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
  const pic = (svg, w, h) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)); });
  await document.fonts.load('800 100px Anek');
  g.fillStyle = COLOURS.still; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#16243b'; g.textAlign = 'center';
  g.font = '800 72px Anek, sans-serif'; g.fillText('Bulbul vs Bharat', 540, 250);
  g.drawImage(await pic(portrait('bulbul', fooled ? 'happy' : 'sad'), 520, 580), 20, 360); g.drawImage(await pic(portrait('person', fooled ? 'confused' : 'happy'), 520, 580), 540, 360);
  g.font = '800 180px Anek, sans-serif'; g.fillText(`${points} / ${n * 2}`, 540, 1160);
  for (const [i, x] of run.entries()) { g.globalAlpha = x.felt ? 1 : .3; g.drawImage(await pic(face(x.emotion), 170, 170), 540 - n * 95 + i * 190 + 10, 1240); } g.globalAlpha = 1;
  g.font = '600 58px Anek, sans-serif'; g.fillText(fooled ? 'And the AI fooled me.' : 'And the AI never fooled me.', 540, 1520); g.fillText('Can you do better?', 540, 1600); g.font = '800 54px Anek, sans-serif'; g.fillText(location.host, 540, 1700);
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

/** Makes a button record up to 7.5 seconds. `done` gets the sound as WAV, with a link and its loudness for the player. */
function recorder(btn, done) {
  const mine = screen; let rec = null, timer;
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
      let clip; try { const wav = await toWav(new Blob(parts, { type: rec.mimeType })); clip = { wav, url: URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })), env: envelope(wav) }; }
      catch { if (mine === screen) fail(new Error('This recording could not be read. Record it again.')); return; }
      if (mine === screen) done(clip);
    };
    rec.start(); btn.innerHTML = t('stop'); timer = setTimeout(() => rec.state === 'recording' && rec.stop(), 7500);
  };
}

async function act() {
  nav('act'); look(act); show(`<p>${t('loading')}</p>`); actor.set('person', 'still'); paint(null);
  const here = screen; let l;
  try { l = await api('line?lang=' + lang); } catch (e) { if (here === screen) fail(e, act); return; }
  if (here !== screen) return;
  const both = (k) => two(k);
  show(`<h2>${t('sayAs')}</h2><div class="chosen still">${face(l.emotion)}<span><b>${feel(l.emotion)}</b>${ui() === 'en' ? '' : `<small>${NAMES[l.emotion]}</small>`}</span></div><p class="say">${esc(l.text)}</p>${l.roman ? `<p class="note">${esc(l.roman)}</p>` : ''}
    <button class="go red" id="rec">${t('record')}</button><div id="after" hidden>${playBtn('mine', UI[ui()].again)}
    <label class="check"><input type="checkbox" id="adult"><span>${both('adult')}</span></label><label class="check"><input type="checkbox" id="consent"><span>${both('consent')}</span></label>
    <button class="go" id="send" disabled>${t('send')}</button></div><p class="note">${t('then')}</p><button class="quiet" id="other">${t('another')}</button><button class="quiet" id="toBattle">${t('btT')}</button>${picker()}`);
  actor.set('person', l.emotion, `A person looking ${NAMES[l.emotion].toLowerCase()}`); paint(l.emotion);
  $('#lang').value = lang; $('#lang').onchange = (e) => { setLang(e.target.value); act(); }; $('#other').onclick = act;
  const mine = screen, send = $('#send'); let wav = null;
  const ok = () => { send.disabled = !(wav && $('#adult').checked && $('#consent').checked); }; $('#adult').onchange = $('#consent').onchange = ok;
  recorder($('#rec'), (clip) => { wav = clip.wav; player($('#mine'), clip); $('#after').hidden = false; ok(); }); $('#toBattle').onclick = () => rooms.battle();
  send.onclick = async () => {
    send.disabled = true; send.innerHTML = t('checking');
    try { const out = await api('perform', { session, lineId: l.id, emotion: l.emotion, audio: await base64(wav), adult: $('#adult').checked, consent: $('#consent').checked }); box.set('mine', [...box.get('mine', []), out]); if (mine === screen) sent(out); }
    catch (e) { if (mine === screen) { fail(e); send.innerHTML = t('send'); ok(); } }
  };
}
function sent({ id }, all = [id]) {
  show(`<h1>${t('sent')}</h1><button class="go" id="c">${t('share')}</button><button class="quiet" id="m">${t('another')}</button><button class="quiet" id="d">${t('del')}</button>`);
  actor.set('person', 'happy'); paint('happy'); burst('#ffcb3d');
  $('#c').onclick = () => share(`${UI[ui()].feelQ} ${UI[ui()].whoQ}`, `${location.origin}/?clip=${id}`); $('#m').onclick = act; $('#d').onclick = () => erase(all, act);
}
async function erase(ids, then) { const mine = box.get('mine', []); try { for (const c of mine.filter((x) => ids.includes(x.id))) await api('delete', c); box.set('mine', mine.filter((x) => !ids.includes(x.id))); then(); } catch (e) { fail(e); } }

async function map(which = 'all') {
  nav('map'); look(() => map(which), 'map'); show('<p>Counting guesses…</p>', false); const here = screen; let s;
  try { s = await api('stats'); } catch (e) { if (here === screen) fail(e, () => map(which)); return; }
  if (here !== screen) return;
  const v = which === 'all' ? s.all : s.langs[which], pct = (x) => Math.round(x * 100), many = v.bulbul.n + v.human.n, need = s.minGuesses * 10;
  const title = { open: 'Can AI sound as human as we do?', close: 'Too close to call', human: 'People still feel more real', bulbul: 'The AI is ahead of people' }[s.verdict];
  const words = (b, h) => [b.share === null ? 'AI: not enough guesses yet.' : `AI ${pct(b.share)}%.`, h.share === null ? 'People: not enough guesses yet.' : `People ${pct(h.share)}%.`].join(' ');
  const some = [...v.bulbul.cells, ...v.human.cells].some((c) => c.share !== null);
  // Before there is anything fair to show, say only how far along we are.
  const chart = some ? `<p>How often listeners picked the feeling the speaker meant. The dashed line is a lucky guess, 20%.</p><section>${v.bulbul.cells.map((b, i) => { const h = v.human.cells[i]; return `<div class="gap">${face(b.emotion)}<h3>${NAMES[b.emotion]}</h3><div><div class="rail" aria-hidden="true"><i class="chance"></i>${b.share !== null && h.share !== null ? `<i class="between" data-l="${Math.min(b.share, h.share) * 100}" data-w="${Math.abs(b.share - h.share) * 100}"></i>` : ''}${h.share === null ? '' : `<span class="pin" data-l="${h.share * 100}">${portrait('person', b.emotion)}</span>`}${b.share === null ? '' : `<span class="pin" data-l="${b.share * 100}">${portrait('bulbul', b.emotion)}</span>`}</div><p class="note" style="margin:0">${words(b, h)}</p></div></div>`; }).join('')}</section>`
    : `<p class="score">${many}<span> ${many === 1 ? 'guess' : 'guesses'} so far</span></p><progress max="${need}" value="${many}"></progress><p>The first results show when a feeling has ${s.minGuesses} guesses. The full picture needs about ${need}.</p>`;
  show(`<h1>${title}</h1>${chart}
    ${v.bulbul.thoughtHuman === null ? '' : `<p>Listeners took the AI for a real person ${pct(v.bulbul.thoughtHuman)}% of the time.</p>`}
    ${s.rematches.length ? `<h2 style="margin-top:28px">Rematches</h2><p>When people win a feeling, the AI tries it again in other ways. Your guesses decide which way works.</p>${s.rematches.map((r) => { const best = r.takes.every((x) => x.share !== null) ? r.takes.reduce((a, b) => (b.share > a.share ? b : a)) : null; return `<div class="gap">${face(r.emotion)}<h3>${NAMES[r.emotion]}, ${LANGUAGES[r.lang].english}</h3><p class="note" style="margin:0">${r.takes.map((x) => `${x.name}: ${x.share === null ? `needs ${s.minGuesses - x.n}` : pct(x.share) + '%'}`).join('. ')}.${best ? ` Leading: ${best.name}.` : ''}</p></div>`; }).join('')}` : ''}
    ${s.report ? `<div class="report"><h3 style="margin-top:0">What the guesses say</h3>${s.report.text.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}<p class="note">Written by Sarvam 105B from ${s.report.guesses} guesses.</p></div>` : ''}
    ${recipeCard(s.recipes, which)}${feltCard(s.felt, which)}${quickCard(s.named, which)}<button class="go" id="tch">${t('tcT')}</button><button class="quiet" id="g">${t('tcG')}</button>${picker(true)}${reportCard(s, which)}${coachCard(s.coach, s.minGuesses)}${callCard(s.calls, s.minGuesses)}${voiceCheckup(s.checkup, which)}<p class="note" style="margin-top:14px">This is a public game, not a controlled study. <a href="/api/data">Download every guess</a> as open data, with no names and no audio.</p>`, false);
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-l]', main).forEach((x) => { x.style.left = x.dataset.l + '%'; if (x.dataset.w) x.style.width = x.dataset.w + '%'; })));
  $('#lang').value = which; $('#lang').onchange = (e) => map(e.target.value); $('#g').onclick = startGuess; $('#tch').onclick = () => { if (which !== 'all' && open(which)) setLang(which); lessons.start(); };
}
async function about(english) {
  nav(''); look(() => about(), 'about'); const mine = box.get('mine', []); let own = {};
  if (!english && ui() !== 'en') { const here = screen; try { own = await api('ready?words=' + ui()); } catch { /* English is always there */ } if (here !== screen) return; }
  const p = (k) => `<p>${esc(own[k] || ABOUT[k])}</p>`;
  show(`<h1>How it works</h1>${own.a1 ? '<p class="note">Translated by Sarvam Translate. <button class="link" id="en">Read in English</button></p>' : ''}${p('a1')}${p('a2')}${p('a3')}
    <h3>Your voice and privacy</h3>${p('a4')}${p('a5')}
    <p>We count visits, games started and shares, to see what people enjoy. Visitors are counted with a method that keeps a rough number and no list, so nobody can be looked up. A nickname for the leaderboard is optional.</p>
    <h3>Teach the Bulbul</h3><p>The bulbul says one line three ways: only the words, with the feeling asked for, and with a new speed and pitch as well. You hear them without names, in random order. We count one pick for each person and feeling. A way becomes the recipe after 10 picks, if it is clearly ahead of a lucky one in three. The agents on this site then speak that feeling in that way. <a href="/api/data?recipes=1">The recipe book is open data.</a></p>
    <h3>Say it with feeling</h3><p>You type a line in <a href="#say">Say it</a>. <b>Prism</b> checks it and picks the feeling, <b>Mayura</b> carries it into the language you choose, and <b>Sarvam’s latest TTS model</b> says it, in the way that people taught it. While you type, a small word list on your own phone moves the bird’s face. Your line is not stored.</p>
    <h3>The games</h3><p>In the <a href="#games">games</a>, the feeling in the AI voice is the only clue. The scoreboard starts again every day at midnight in India. It shows your nickname only if you write one, <b>Prism</b> checks it first, and we delete it after a week. In Mango Heist we also count how long it took you to stop after the voice turned angry, with your language and without your name. The results page shows the middle value of the good stops for each language. In the Daily Challenge we count which feeling you named for each voice, also without your name. In Cheer Up, <b>Dictate</b> writes down what you say, <b>Prism</b> checks it, <b>Sarvam 105B</b> plays the bulbul and decides its mood, and <b>Sarvam’s latest TTS model</b> says the answer. Your messages are not stored.</p>
    <h3>What each Sarvam tool does</h3><p><b>Sarvam’s latest TTS model</b> is the AI voice, and acts each line in five feelings. <b>Saaras</b> hears what a player recorded. <b>Prism</b> checks that the player said the given line, and rejects lines whose words already give the feeling away. <b>Sarvam Translate</b> writes this page in ten languages and turns every line back into English, so we can check it. <b>Sarvam 105B</b> explains the results, using only the numbers we counted. <b>Content Studio</b> dubbed the spoken guide into ten languages.</p>
    <p>In the Agent Factory, <b>Dictate</b> writes down what you say, <b>Document AI</b> reads a page you photograph, <b>Prism</b> checks each message for anything that needs care, and <b>Sarvam 105B</b> writes the reply and its feeling. For facts and quizzes, a second model from <b>Token Factory</b> checks the answer. Then <b>Sarvam’s latest TTS model</b> says it. Your messages and photos are not stored. A reply is kept for half an hour so that it can be voiced and rated.</p>
    <p>In the <a href="#team">Agent team</a>, <b>Sarvam 105B</b> splits your task between several agents, and each one answers in its own voice. <span data-call><a href="#call">Call the bulbul</a> uses <b>Sarvam Voice Agents</b>. The call goes straight from your phone to Sarvam, which may keep a record of it. We store only your guess.</span></p>
    <p>In <a href="#quiz">Bulbul Live</a>, <b>Sarvam 105B</b> can write quiz questions, a second model from <b>Token Factory</b> checks them, <b>Prism</b> checks names and open answers, and <b>Sarvam’s latest TTS model</b> reads the questions aloud. A quiz, its names and its answers are deleted after a day. The <a href="#kids">Kids Zone</a> has no microphone, and sends or saves nothing about a child. <a href="#break">Take a Break</a> saves nothing either. Your rank and daily challenges are kept on this phone only. The nickname on the scoreboards is checked by <b>Prism</b> and deleted after a week. In Roast the Bot, <b>Sarvam 105B</b> plays the bot, and your lines are not stored.</p>
    <p>In the <a href="#battle">Acting Battle</a>, your phone measures your two recordings with our own code. They leave your phone only if you put them in the game. In the <a href="#coach">Feeling Coach</a>, <b>Prism</b> checks your line, <b>Sarvam’s latest TTS model</b> says it three ways, and <b>Saaras</b> hears whether every word survived. Your line is not stored.</p>
    ${mine.length ? `<button class="quiet" id="d">${t('del')} (${mine.length})</button>` : ''}<button class="go" id="g">${t('play')}</button>`, false);
  if ($('#en')) $('#en').onclick = () => about(true);
  if (mine.length) $('#d').onclick = () => erase(mine.map((x) => x.id), about); $('#g').onclick = () => { history.replaceState(history.state, '', '/'); startGuess(); };
}
const agents = agentFactory({ $, $$, esc, t, two, show, nav, api, actor, paint, sound, player, box, session, fail, burst, share, envelope, toWav, base64, calm, ui, pickLang,
  lang: () => lang, screen: () => screen, view: look, locale: () => ({ od: 'or' }[ui()] || ui()) + '-IN', play: () => startGuess(), record: () => act(), results: () => map(), call: (a) => phone.call(a) });
const rooms = studio({ $, $$, esc, t, two, show, nav, api, actor, paint, sound, player, playBtn, box, session, fail, burst, share, envelope, recorder, base64, calm, ui, feel, feel2, picker, setLang, sent, NAMES, linkNumbers,
  lang: () => lang, screen: () => screen, view: look, known: (ids) => { ids.forEach((id) => heard.add(id)); box.set('heard', [...heard].slice(-80)); } });
const lessons = teacher({ $, $$, esc, t, two, show, nav, api, actor, paint, sound, player, playBtn, session, fail, burst, ui, feel, picker, setLang, NAMES,
  lang: () => lang, screen: () => screen, view: look, results: (l) => map(l), play: () => startGuess() });
games = arcade({ $, $$, esc, t, show, nav, api, sound, session, box, fail, feel, burst, calm, ui, setLang, tell, share,
  zones: () => zones, lang: () => lang, screen: () => screen, view: look, guess: () => startGuess(), battle: () => rooms.battle(), toWav, base64, notice: (k) => linkNumbers(two('n_' + k)) });
const say = sayIt({ $, $$, esc, t, two, show, nav, api, actor, paint, sound, player, playBtn, session, fail, burst, share, envelope, calm, ui, feel, feel2, linkNumbers, coach: () => rooms.coach(),
  lang: () => lang, screen: () => screen, view: look });
$$('nav button').forEach((b) => { if (b.dataset.go) b.onclick = () => { if (location.hash) history.replaceState(history.state, '', '/'); ({ teach: lessons.start, guess: games.hub, agents: agents.gallery, say: () => say.screen() })[b.dataset.go](); }; });
const quiz = bulbulLive({ $, $$, esc, t, show, nav, api, sound, session, box, fail, feel, burst, ui, calm, games: () => games.hub(), lang: () => lang, screen: () => screen, view: look });
const kids = kidsZone({ $, $$, esc, t, show, nav, api, sound, fail, feel, burst, ui, home: () => home(), lang: () => lang, screen: () => screen, view: look }), rest = takeBreak({ $, $$, t, show, nav, sound, ui, screen: () => screen, view: look });
zones = { go: (k) => ({ quiz: quiz.start, kids: kids.start, rest: rest.start })[k](), cards: () => `<div class="zones">${kids.card()}${rest.card()}</div>`, quiz: quiz.card, open() { quiz.openCard(); $$('[data-zone]').forEach((b) => { b.onclick = () => (b.dataset.zone === 'kids' ? kids : rest).start(); }); }, leave() { quiz.leave(); kids.leave(); rest.leave(); }, fromLink: (h) => quiz.fromLink(h) || kids.fromLink(h) || rest.fromLink(h) };
const byHash = () => ({ '#about': about, '#agents': agents.gallery, '#games': games.hub, '#results': () => map(), '#leaders': games.best, '#battle': () => rooms.battle(), '#coach': () => rooms.coach(), '#team': () => agents.talk('team'), '#call': document.body.classList.contains('nocalls') ? agents.gallery : () => phone.call() })[location.hash] || agents.fromLink(location.hash) || rooms.fromLink(location.hash) || lessons.fromLink(location.hash) || games.fromLink(location.hash) || say.fromLink(location.hash) || zones.fromLink(location.hash);
$('#show').onclick = () => { actor.poke(); navigator.vibrate?.(12); };
setTimeout(() => enter3d(actor, $('#show'), agents.repaint), 350);
addEventListener('hashchange', () => { if (location.hash === trail.hash) return; trail.hash = location.hash; trail.landed = true; (byHash() || home)(); });
$('#topBtn').onclick = () => { if (location.hash) history.replaceState(history.state, '', '/'); games.best(); }; $('#langBtn').onclick = pickLang; $('#langShut').onclick = () => $('#langBox').close(); $('#langBox').onclick = (e) => { if (e.target.id === 'langBox') e.target.close(); };
$('#shut').onclick = () => $('#help').close(); $('#helpBtn').onclick = () => { $('#help').showModal(); $('#shut').focus(); }; $('#help').onclick = (e) => { if (e.target.id === 'help') e.target.close(); };
const phone = live({ $, $$, esc, t, two, show, nav, api, actor, paint, sound, session, fail, burst, share, ui, feel, feel2, picker, setLang, NAMES, lang: () => lang, screen: () => screen, view: look });
// Someone who switches to another tab or app does not want the bird to go on talking there.
document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.stop(); stopTune(); } });
addEventListener('appinstalled', () => tell('install'));
loadReady().then(() => { frame(); tell('open'); if (screen === 0) (byHash() || (challenge ? startGuess : home))(); let fresh = null; try { fresh = sessionStorage.getItem('fresh'); sessionStorage.removeItem('fresh'); } catch { /* private mode */ } if (fresh) whoPlays(true); });
// Installed like an app, and kept working on weak internet. Not on a developer's own computer, where files change all the time.
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch((e) => console.warn(e.message)));
