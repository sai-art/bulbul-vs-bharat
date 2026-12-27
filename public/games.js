// The Games section: the list, the scoreboard, and the shell around each 3D game. A game file only draws its world and says
// what the player did. app.js passes in everything the screens share.
import { LANGUAGES, UI } from '/languages.js';
import { face } from '/cast.js';

/** name, rule, the quiet sound of the place, its own effects, and what is different: a clock bar, no lives, or no voices to practise. */
const G = (n, bed, fx, more = {}) => ({ n: `g${n}n`, d: `g${n}d`, bed, fx, ...more });
export const GAMES = {
  daily: G(10, null, ['tick', 'chime'], { nolives: true }), heist: G(1, 'garden', ['leaves', 'gasp', 'step1', 'step2', 'step3'], { clock: true }), auto: G(5, 'street', ['skid', 'horn', 'bump']), cricket: G(2, 'street', ['bat', 'cheer', 'stumps']),
  chai: G(6, 'stall', ['pour', 'cup', 'cash', 'paper', 'gasp']), kite: G(7, 'wind', ['snap', 'flap']), laddu: G(3, null, ['gasp', 'chime']), echo: G(8, 'garden', ['chime']), cheer: G(9, 'rain', ['magic', 'flap'], { nolives: true, talk: true }), dark: G(4, 'night', ['chime', 'bump'], { clock: true })
};
const CORE = ['pick', 'coin', 'good', 'great', 'over', 'bad', 'pop'];
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3 15.2 3 8.9A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 9 2.1c0 6.3-9 11.6-9 11.6z"/></svg>';

export const CUP = '<svg class="cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v3a4 4 0 0 1-4.2 4A5.5 5.5 0 0 1 13 14.9V18h3.5v3h-9v-3H11v-3.1A5.5 5.5 0 0 1 7.2 12 4 4 0 0 1 3 8V5h4zm0 4H5v1a2 2 0 0 0 2 2zm10 0v3a2 2 0 0 0 2-2V7z" fill="currentColor"/></svg>';
export function arcade(x) {
  const { $, $$, esc, t, show, api, sound, session, box, fail, feel, burst, calm } = x, words = (k) => UI[x.ui()][k];
  let ear = null, stopGame = null; const kept = {}, rest = () => Object.keys(GAMES).filter((g) => g !== 'daily');
  const tile = (id) => `<button class="agent game" data-game="${id}"><img src="/games/${id}.jpg" alt="" width="640" height="400" loading="lazy"><span><b>${t(GAMES[id].n)}</b><small>${t(GAMES[id].d)}</small></span></button>`;
  const openTiles = () => $$('[data-game]').forEach((b) => { b.onclick = () => play(b.dataset.game); });

  function hub() {
    x.nav('guess'); x.view(hub);
    show(`<div class="factory"><h1>${t('gmT')}</h1><p class="lead">${t('gmL')}</p><button class="quiet topbtn" id="best">${CUP}${t('gmBoard')}</button>
      <button class="agent game day" data-game="daily"><img src="/games/daily.jpg" alt="" width="640" height="400"><span><b>${t('g10n')}</b><small>${t('g10d')}</small></span></button><div class="agents games">${rest().map(tile).join('')}
      <button class="agent game flat" id="gg"><i class="row5" aria-hidden="true">${['happy', 'sad', 'angry'].map((e) => face(e)).join('')}</i><span><b>${t('head1')}</b><small>${t('head2')}</small></span></button>
      <button class="agent game flat" id="gb"><i class="row5 warm" aria-hidden="true">${['fear', 'happy', 'confused'].map((e) => face(e)).join('')}</i><span><b>${t('btT')}</b><small>${t('btL')}</small></span></button></div>
      <div id="teams"></div></div>`, false);
    openTiles(); $('#best').onclick = best; $('#gg').onclick = x.guess; $('#gb').onclick = x.battle; const here = x.screen();
    api('stats?' + new URLSearchParams({ board: 'heist', session })).then((b) => { if (here === x.screen()) $('#teams').innerHTML = teams(b.teams); }).catch(() => { /* the scores are a bonus */ });
  }
  // ---- names. A player may write one before the first game. It is optional, and Prism checks it before anyone sees it.
  const nameField = () => `<div class="myname"><label for="mynick">${t('gmNick')}</label><input id="mynick" maxlength="16" autocomplete="off" enterkeyhint="done" value="${esc(box.get('nick', ''))}"><small>${t('gmPriv')}</small></div>`;
  /** Sends the name when it is new, or when the server is about to forget it after a week. */
  async function keepName(value) {
    const name = String(value || '').trim(), last = box.get('nickAt', 0); if (name.length < 2 || (name === box.get('nick', '') && Date.now() - last < 5 * 864e5)) return null;
    const r = await api('vote', { nick: name, session }); box.set('nick', r.name); box.set('nickAt', Date.now()); return r.name;
  }
  /** Today's best in every game on one screen, and where you stand. */
  async function best() {
    x.nav('guess'); x.view(best); show(`<div class="factory"><button class="link back" id="bk">← ${t('gmMore')}</button><h1>${t('gmBoard')}</h1><form class="card nameform" id="nf">${nameField()}<button class="quiet">${t('gmSave')}</button><p class="note" id="nm" aria-live="polite"></p></form><div id="lb"><p class="note">${t('loading')}</p></div></div>`, false); $('#bk').onclick = hub; const here = x.screen();
    const load = async () => {
      let b; try { b = await api('stats?' + new URLSearchParams({ leaders: 1, session })); } catch (e) { if (here === x.screen()) { $('#lb').innerHTML = ''; fail(e, best); } return; } if (here !== x.screen()) return;
      if (b.name && !$('#mynick').value) $('#mynick').value = b.name; const ids = Object.keys(GAMES).filter((g) => b.games[g]).sort((p, q) => Boolean(b.games[q].top.length) - Boolean(b.games[p].top.length));
      $('#lb').innerHTML = `<div class="boards">${ids.map((g) => { const o = b.games[g], mine = o.top.some((r) => r.me); return `<section class="lbgame"><button data-game="${g}"><img src="/games/${g}.jpg" alt="" loading="lazy" width="640" height="400"><b>${t(GAMES[g].n)}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>${o.top.length ? `<ol>${o.top.map((r, i) => `<li class="${r.me ? 'mine' : ''}"><i class="m${i + 1}">${i + 1}</i><b>${r.name ? esc(r.name) : `#${i + 1}`}</b><span>${r.score}</span></li>`).join('')}${!mine && o.place ? `<li class="mine"><i>${o.place}</i><b>${b.name ? esc(b.name) : t('gmPlace')}</b><span>${o.best}</span></li>` : ''}</ol>` : ''}</section>`; }).join('')}</div>`; if (!ids.some((g) => b.games[g].top.length)) $('#lb').insertAdjacentHTML('afterbegin', `<p class="note">${t('gmNone')}</p>`); openTiles();
    };
    $('#nf').onsubmit = async (e) => { e.preventDefault(); const b = $('#nf button'); b.disabled = true; $('#nm').textContent = ''; try { box.set('nickAt', 0); await keepName($('#mynick').value); if (here === x.screen()) { $('#nm').textContent = '✓'; await load(); } } catch (err) { if (here === x.screen()) $('#nm').textContent = err.message; } if (here === x.screen()) b.disabled = false; }; load();
  }
  const teams = (list) => { if (!list?.length) return ''; const top = Math.max(1, ...list.map(([, n]) => n)); return `<section class="card"><h2>${t('gmTeams')}</h2><ol class="teams">${list.slice(0, 6).map(([l, n]) => `<li${l === x.lang() ? ' class="mine"' : ''}><i style="width:${Math.max(8, (100 * n) / top)}%"></i><b>${LANGUAGES[l]?.name || esc(l)}</b><span>${n}</span></li>`).join('')}</ol></section>`; };

  // ---- voices, played with exact timing and direction
  let raw = {}, line = new AbortController(); // every download of one game. Leaving the game cancels what has not arrived.
  /** Fetches a voice early. It is turned into sound later, because a browser allows sound only after a tap. */
  const early = (id, bag = raw) => (bag[id] ||= fetch('/api/audio?id=' + id, { signal: line.signal }).then((r) => { if (!r.ok) throw new Error('This voice could not be loaded. Try again.'); return r.arrayBuffer(); }).catch((e) => { delete bag[id]; throw e; }));
  async function decode(id) { const b = await early(id); delete raw[id]; return shaped(id, await ear.decodeAudioData(b)); }
  /** Deals the voices while the player still reads the rules. The first voice of every feeling comes first. */
  const prepare = (id) => {
    const p = api('round?' + new URLSearchParams({ game: id, lang: x.lang(), session })).then((d) => { const sets = Object.values(d.voices), most = Math.max(0, ...sets.map((v) => v.length)); for (let i = 0; i < most; i++) for (const v of sets) if (v[i] && !kept[v[i]]) early(v[i]).catch(() => {}); Object.values(d.say).forEach((v) => v && !kept[v] && early(v).catch(() => {})); return d; }); p.catch(() => {}); return p;
  };
  function shaped(id, buf) {
    const d = buf.getChannelData(0), step = Math.round(buf.sampleRate / 50), env = [];
    for (let i = 0; i + step <= d.length; i += step) { let s = 0; for (let j = 0; j < step; j++) s += d[i + j] * d[i + j]; env.push(Math.sqrt(s / step)); }
    const top = Math.max(.01, ...env), e = env.map((v) => v / top), last = e.findLastIndex((v) => v > .06); return { id, buf, env: e, onset: Math.max(0, e.findIndex((v) => v > .14)) / 50, end: (last < 0 ? e.length : last + 1) / 50 };
  }
  /** Says one clip. The handle knows how far it is, for the mouth and for the rules of the game. */
  function say(clip, { rate = 1, pan = 0, gain = 1, onend } = {}) {
    const s = ear.createBufferSource(), g = ear.createGain(), p = ear.createStereoPanner ? ear.createStereoPanner() : null, at = ear.currentTime; s.buffer = clip.buf; s.playbackRate.value = rate; g.gain.value = gain; if (p) p.pan.value = pan; s.connect(g); if (p) { g.connect(p); p.connect(ear.destination); } else g.connect(ear.destination);
    const h = { clip, done: false, time: () => (ear.currentTime - at) * rate, level: () => (h.done ? 0 : clip.env[Math.floor(h.time() * 50)] || 0), ended: () => h.done || h.time() >= clip.end, place(q, v) { if (p) p.pan.setTargetAtTime(q, ear.currentTime, .03); g.gain.setTargetAtTime(v, ear.currentTime, .03); }, stop() { h.done = true; try { s.stop(); } catch { /* already over */ } } };
    s.onended = () => { const early = h.done; h.done = true; if (!early) onend?.(); }; s.start(); return h;
  }
  // ---- effects: small free sounds from /sfx. Until one has arrived, a short tone made on the spot stands in for it.
  const fxs = {}; let bed = null;
  const loadFx = (names) => names.forEach((n) => { fxs[n] ||= fetch(`/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${n}: ${r.status}`)))).then((b) => ear.decodeAudioData(b)).then((b) => { fxs[n] = b; }).catch((e) => { console.error(e.message); fxs[n] = null; }); });
  function sfx(name, v = .5, rate = 1) { const b = fxs[name]; if (!(b instanceof AudioBuffer)) return false; const s = ear.createBufferSource(), g = ear.createGain(); s.buffer = b; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = v; s.connect(g); g.connect(ear.destination); s.start(); return true; }
  /** The place itself, very quiet, and quieter still while a voice speaks. */
  async function setBed(name) { bed?.stop(); bed = null; if (!name) return; loadFx([name]); await fxs[name]; const b = fxs[name]; if (!(b instanceof AudioBuffer) || bed) return; const s = ear.createBufferSource(), g = ear.createGain(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; g.gain.value = 0; s.connect(g); g.connect(ear.destination); s.start(); bed = { hush: (q) => g.gain.setTargetAtTime(q ? .025 : .1, ear.currentTime, .15), stop: () => { g.gain.setTargetAtTime(0, ear.currentTime, .1); s.stop(ear.currentTime + .5); } }; bed.hush(false); }
  /** Short sounds made on the spot. */
  function beep(notes, type = 'triangle', v = .12) { let at = ear.currentTime; for (const [f, d, to] of notes) { const o = ear.createOscillator(), g = ear.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + d); o.connect(g); g.connect(ear.destination); o.start(at); o.stop(at + d); at += d * .8; } }
  const FX = { pick: () => sfx('coin', .5) || beep([[660, .08], [990, .12]]), good: () => sfx('good', .45) || beep([[523, .1], [659, .1], [784, .2]]), bad: () => sfx('bad', .5) || beep([[300, .18, 160], [180, .3, 90]], 'sawtooth', .09), hit: () => sfx('bat', .9) || beep([[190, .09, 70]], 'square', .2), step: () => sfx(`step${1 + Math.floor(Math.random() * 3)}`, .5) || beep([[120, .04, 80]], 'sine', .1) };

  async function play(id) {
    if (!GAMES[id]) return hub(); x.nav('guess'); x.view(() => play(id));
    show(`<div class="arcade${GAMES[id].nolives ? ' nolives' : ''}" data-g="${id}"><canvas aria-hidden="true"></canvas><div class="hud"><div class="lives" id="lives" role="img"></div><b id="toast" aria-live="assertive"></b><div class="points"><span class="sr">${t('gmScore')}</span><b id="pts">0</b></div></div><button id="quit" aria-label="${t('gmPause')}"><i></i><i></i></button><div id="pad"></div>
      <div class="cover" id="cover" style="background-image:url(/games/${id}.jpg)"><div><h1>${t(GAMES[id].n)}</h1><p>${t(GAMES[id].d)}</p><p class="note">${GAMES[id].clock ? `${t('gmTime')} ` : ''}${t('gmSound')}</p>${box.get('nick', '') ? '' : nameField()}<button class="go" id="st">${t('gmStart')}</button><button class="quiet" id="bk">${t('gmMore')}</button></div></div></div>`, false);
    document.body.classList.add('gaming'); const here = x.screen(), alive = () => here === x.screen(); let ready = prepare(id); $('#bk').onclick = hub; $('#quit').hidden = true; $('#main').focus({ preventScroll: true });
    $('#st').onclick = async () => {
      const b = $('#st'); b.disabled = true; keepName($('#mynick')?.value || box.get('nick', '')).catch((e) => console.warn(e.message)); // the game never waits for the name
      b.textContent = words('loading'); $('.msg')?.remove(); sound.stop();
      try {
        ear ||= new (window.AudioContext || window.webkitAudioContext)(); await ear.resume(); loadFx([...CORE, ...GAMES[id].fx]); const [mod, d] = await Promise.all([import(`/game-${id}.js`), ready.catch(() => prepare(id))]);
        const get = async (v) => { try { return (kept[v] ||= await decode(v)); } catch (e) { if (e.name !== 'AbortError') console.error(e.message); return null; } };
        // One voice of each feeling is enough to begin. The others join while the player practises and plays.
        const voices = Object.fromEntries(await Promise.all(Object.entries(d.voices).map(async ([e, ids]) => { const list = [], all = ids.map((v) => get(v).then((c) => { if (c) list.push(c); return c || Promise.reject(new Error('missing')); })); const rest = Promise.allSettled(all); await Promise.any(all).catch(() => rest); return [e, list]; }))), say2 = Object.fromEntries(await Promise.all(Object.entries(d.say).map(async ([k, v]) => [k, v && await get(v)])));
        if (!alive()) return; await practise(id, voices, d.names ? Object.fromEntries(d.names.map((e, i) => [e, [say2[`q${i}`]].filter(Boolean)])) : null, alive); if (!alive()) return;
        $('#cover').hidden = true; begin(id, d.run, mod.default, voices, say2, alive, d.names);
      } catch (e) { if (!alive()) return; ready = prepare(id); b.disabled = false; b.textContent = words('gmStart'); fail(e); }
    };
  }

  /** Before the first run of a game: tap a face and hear how that feeling sounds in this language. The voices of the Daily Challenge are not given away. */
  async function practise(id, voices, hidden, alive) {
    const list = hidden ? [] : Object.keys(voices).filter((e) => voices[e].length), key = `ears:${id}:${x.lang()}`; if (list.length < 2 || box.get(key)) return;
    const c = $('#cover'); c.innerHTML = `<div><h2>${t(GAMES[id].n)}</h2><p>${t(GAMES[id].d)}</p><p class="step">${t('gmWarm')}</p><div class="ears">${list.map((e) => `<button data-e="${e}">${face(e)}<b>${feel(e)}</b></button>`).join('')}</div><button class="go" id="rdy">${t('gmReady')}</button></div>`; c.scrollTop = 0; let now = null;
    $$('[data-e]', c).forEach((b) => { b.onclick = () => { now?.stop(); $$('[data-e]', c).forEach((o) => o.classList.toggle('on', o === b)); const v = voices[b.dataset.e]; now = say(v[Math.floor(Math.random() * v.length)], { onend: () => b.classList.remove('on') }); }; });
    await new Promise((r) => { const gone = setInterval(() => { if (!alive()) { clearInterval(gone); r(); } }, 300); $('#rdy').onclick = () => { clearInterval(gone); r(); }; }); now?.stop(); if (alive()) { box.set(key, 1); c.innerHTML = ''; }
  }

  function begin(id, run, game, voices, lines, alive, names) {
    let score = 0, lives = 3, helped = false, over = false, toastAt = 0, speaking = 0; const named = [], react = [], pad = $('#pad'), playing = new Set(), off = new AbortController(), on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal });
    const hearts = () => { $('#lives').innerHTML = [0, 1, 2].map((i) => `<i class="${i < lives ? '' : 'gone'}">${HEART}</i>`).join(''); $('#lives').setAttribute('aria-label', `${lives} / 3`); }; hearts();
    const k = {
      canvas: $('.arcade canvas'), box: $('.arcade'), pad, voices, lines, names, named, react, FX, sfx, face, calm: calm(), t, words, feel, esc, api, session, lang: x.lang, notice: x.notice, toWav: x.toWav, base64: x.base64, fail, alive: () => alive() && !over, held: () => document.body.classList.contains('held'),
      get score() { return score; }, get lives() { return lives; },
      add(n) { score += n; const p = $('#pts'); p.textContent = score; p.classList.remove('up'); void p.offsetWidth; p.classList.add('up'); },
      toast(text, tone = '') { const b = $('#toast'); b.textContent = text; b.className = tone; void b.offsetWidth; b.classList.add('on'); clearTimeout(toastAt); toastAt = setTimeout(() => b.classList.remove('on'), 1500); },
      say(clip, o = {}) { if (!clip || !k.alive()) return null; const h = say(clip, o), stop = h.stop; let on = true; const done = () => { if (!on) return; on = false; playing.delete(h); if (!--speaking) bed?.hush(false); }; speaking++; bed?.hush(true); h.stop = () => { stop(); done(); }; setTimeout(function look() { if (h.done || h.ended()) done(); else setTimeout(look, 120); }, 120); playing.add(h); return h; },
      /** The same, but nobody else is speaking any more. */
      only(clip, o) { k.hush(); return k.say(clip, o); },
      decode: async (buf) => { const b = await ear.decodeAudioData(buf); return shaped('live', b); }, hush() { playing.forEach((h) => h.stop()); playing.clear(); },
      any: (list) => list[Math.floor(Math.random() * list.length)],
      on,
      /** A big button under the thumb that also answers to a key. With `up` it is held down. */
      button(id, label, key, down, up) {
        const b = document.createElement('button'); b.id = id; b.className = 'bigpad'; b.innerHTML = label; pad.append(b); let held = false;
        const press = () => { if (held || b.disabled || !k.alive() || k.held() || !$('#cover').hidden) return; held = true; b.classList.add('down'); down(); }, lift = () => { if (!held) return; held = false; b.classList.remove('down'); up?.(); };
        on(b, 'pointerdown', (e) => { e.preventDefault(); press(); }); for (const type of ['pointerup', 'pointercancel', 'blur']) on(window, type, lift); on(b, 'contextmenu', (e) => e.preventDefault());
        on(window, 'keydown', (e) => { if ([].concat(key).includes(e.key) && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName) && $('#cover').hidden) { e.preventDefault(); press(); } }); on(window, 'keyup', (e) => { if ([].concat(key).includes(e.key)) lift(); });
        return { b, press, lift };
      },
      async miss() { const go = await k.lose(); if (!go) k.end(); return go && k.alive(); },
      wait: (ms) => new Promise((r) => { let left = ms, last = performance.now(); const tick = () => { const now = performance.now(); if (!document.hidden && !k.held()) left -= Math.min(100, now - last); last = now; left <= 0 || !alive() ? r() : setTimeout(tick, 30); }; tick(); }),
      /** A mistake. Resolves true if the game goes on. The last life can be won back once, by teaching the AI. */
      async lose() { lives--; hearts(); navigator.vibrate?.(60); if (lives > 0) return true; if (!helped) { helped = true; if (await lifeline(k, alive)) { lives = 1; hearts(); return alive(); } } return false; },
      end() { if (over) return; over = true; k.hush(); bed?.stop(); bed = null; off.abort(); $('#quit').hidden = true; finish(id, run, score, react, alive, named); }
    };
    // Pause: keep playing, or stop now and share the score without losing every life first.
    const pause = (yes) => { document.body.classList.toggle('held', yes); if (yes || document.hidden) ear.suspend(); else ear.resume(); };
    const quit = $('#quit'); quit.hidden = false; quit.onclick = () => {
      const c = $('#cover'); if (over || !c.hidden) return; pause(true); c.hidden = false; c.style.background = 'rgba(12,22,48,.55)';
      c.innerHTML = `<div><h2>${t('gmPause')}</h2><button class="go" id="kp">${t('gmKeep')}</button>${score && id !== 'daily' ? `<button class="go second" id="fs">${t('gmFin')}</button>` : ''}<button class="quiet" id="lv">${t('gmMore')}</button></div>`;
      const back = () => { c.hidden = true; c.innerHTML = ''; pause(false); }; $('#kp').onclick = back; $('#kp').focus(); if ($('#fs')) $('#fs').onclick = () => { back(); k.end(); }; $('#lv').onclick = () => { pause(false); hub(); };
    };
    setBed(GAMES[id].bed); stopGame = () => { document.body.classList.remove('held'); k.hush(); bed?.stop(); bed = null; off.abort(); ear.resume(); }; on(document, 'visibilitychange', () => (document.hidden ? ear.suspend() : !k.held() && ear.resume())); try { game(k); } catch (e) { console.error(e); fail(new Error('This game needs 3D, and this browser has it turned off right now. Close the browser fully and open it again, or try another browser.')); }
  }

  /** Teach the Bulbul, small: three tries without names. One pick wins a life. */
  async function lifeline(k, alive) {
    k.hush(); const c = $('#cover'); c.hidden = false; c.style.background = 'rgba(12,22,48,.55)'; c.innerHTML = `<div><h2>${t('gmLife')}</h2><button class="go" id="yes">${t('tcT')}</button><button class="quiet" id="no">${t('gmEnd')}</button></div>`; $('#yes').focus();
    return new Promise((done) => {
      const close = (won) => { if (alive()) { c.hidden = true; c.innerHTML = ''; } done(won); };
      $('#no').onclick = () => close(false);
      $('#yes').onclick = async () => {
        $('#yes').disabled = true;
        try {
          const r = await api('round?' + new URLSearchParams({ teach: 1, lang: x.lang(), session })); if (r.done) return close(true); // every feeling is taught already: the life is a thank you
          const clips = await Promise.all(r.tries.map(decode)); if (!alive()) return done(false); const played = new Set(); let now = null;
          c.innerHTML = `<div><h2>${t('coQ')}</h2><div class="chosen still">${face(r.feeling)}<span><b>${feel(r.feeling)}</b></span></div><p class="say small-say">${esc(r.text)}</p><p class="step">1. ${t('gmL1')}</p><div class="pair3">${clips.map((_, i) => `<button class="hear" data-h="${i}" aria-label="${words('listen')}: ${i + 1}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>${i + 1}</button>`).join('')}</div><p class="step">2. ${t('gmL2')}</p><p class="note">${t('tcM')}</p><div class="choose">${[0, 1, 2].map((i) => `<button data-p="${i}" disabled aria-label="${t('coB')}: ${i + 1}">${i + 1}</button>`).join('')}<button data-p="-1" disabled class="no">${t('tcO')}</button></div></div>`;
          $$('[data-h]', c).forEach((b) => { b.onclick = () => { now?.stop(); $$('[data-h]', c).forEach((o) => o.classList.toggle('on', o === b)); now = say(clips[b.dataset.h], { onend: () => b.classList.remove('on') }); b.classList.add('heard'); played.add(b.dataset.h); if (played.size === 3) $$('[data-p]', c).forEach((o) => { o.disabled = false; }); }; });
          $$('[data-p]', c).forEach((b) => { b.onclick = async () => { now?.stop(); $$('[data-p]', c).forEach((o) => { o.disabled = true; }); try { await api('vote', { teach: Number(b.dataset.p), id: r.id, session }); } catch { /* the life is still theirs */ } FX.good(); close(true); }; });
        } catch (e) { if (!alive()) return done(false); $('#yes').disabled = false; fail(e); }
      };
    });
  }

  async function finish(id, run, score, react, alive, named) {
    if (!alive()) return; const name = words(GAMES[id].n), daily = id === 'daily', link = `${location.origin}/#play=${id}.${x.lang()}`, dare = words('gmDare').replace('{n}', score).replace('{g}', name), c = $('#cover'); c.hidden = false; c.style.background = 'rgba(12,22,48,.55)';
    c.innerHTML = `<div><p class="lead">${t('gmOver')}</p><p class="huge"><b>${score}</b><span>${t('gmScore')}</span></p><button class="go" id="ag">${t('gmPlay')}</button><a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${dare} ${link}`)}">${t('tcW')}</a>${daily ? `<p class="note">${t('gmOnce')}</p>` : ''}<div id="bd"><p class="note">${t('loading')}</p></div><button class="quiet" id="mo">${t('gmMore')}</button></div>`;
    c.scrollTop = 0; $('#ag').onclick = () => play(id); $('#mo').onclick = hub; if (score) burst('#ffcb3d'); sfx(score ? 'great' : 'over', .5);
    try { const b = await api('vote', { run, score, react, session, ...(named.length ? { named } : {}) }); if (alive()) scores(id, b, alive); } catch (e) { if (alive()) $('#bd').innerHTML = `<p class="note">${esc(e.message)}</p>`; }
  }
  function scores(id, b, alive) {
    const mine = b.top.some((r) => r.me), row = (r, i) => `<li class="${r.me ? 'mine' : ''}"><i>${i}</i><b>${r.name ? esc(r.name) : `#${i}`}</b><span>${r.score}</span></li>`;
    $('#bd').innerHTML = `<h2>${t('gmBoard')}</h2>${b.top.length ? `<ol class="board">${b.top.map((r, i) => row(r, i + 1)).join('')}${!mine && b.place ? row({ me: true, name: b.name, score: b.best }, b.place) : ''}</ol>` : `<p class="note">${t('gmNone')}</p>`}
      ${b.best ? `<form class="nick" id="nf"><label for="nn">${t('gmNick')}</label><div><input id="nn" maxlength="16" autocomplete="off" value="${esc(b.name || '')}"><button class="quiet">${t('gmSave')}</button></div><p class="note" id="nm" aria-live="polite">${t('gmPriv')}</p></form>` : ''}${teams(b.teams)}`;
    if ($('#nf')) $('#nf').onsubmit = async (e) => { e.preventDefault(); const f = e.target.querySelector('button'); f.disabled = true; try { const kept = await api('vote', { nick: $('#nn').value, session }); box.set('nick', kept.name); box.set('nickAt', Date.now()); const again = await api('stats?' + new URLSearchParams({ board: id, session })); if (alive()) scores(id, again, alive); } catch (err) { if (alive()) { f.disabled = false; $('#nm').textContent = err.message; } } };
  }
  /** Opens a link that was sent to a friend: #play=heist.te */
  function fromLink(hash) { const m = /^#play=([a-z]+)(?:\.([a-z]+))?$/.exec(hash || ''); if (!m || !GAMES[m[1]]) return null; return () => { if (m[2] && Object.hasOwn(LANGUAGES, m[2])) x.setLang(m[2]); return play(m[1]); }; }
  return { hub, best, play, tiles: () => ['daily', ...rest()].slice(0, 7).map(tile).join(''), open: openTiles, fromLink, leave: () => { line.abort(); line = new AbortController(); raw = {}; stopGame?.(); stopGame = null; } };
}
