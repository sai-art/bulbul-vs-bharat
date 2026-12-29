// The Games section: the list, the scoreboard, and the shell around each 3D game. A game file only draws its world and says
// what the player did. app.js passes in everything the screens share.
import { LANGUAGES, UI } from '/languages.js';
import { face } from '/cast.js';
import { Mixer, chooser, dice } from '/audio.js';
import { confetti, scoreCard } from '/flat.js';
import { quests } from '/quests.js';
import { liveRooms } from '/rooms.js';

/** name, rule, the quiet sound of the place, its own effects, and what is different: a clock bar, no lives, or no voices to practise.
    hard: 1 to 3. cues: what each feeling asks you to do, shown before the first run. */
const G = (n, bed, fx, more = {}) => ({ n: `g${n}n`, d: `g${n}d`, bed, fx, ...more });
/** The quick games are drawn by the page, without 3D. */
const Q = (n, bed, fx, more = {}, set = 'h') => ({ n: `${set}${n}n`, d: `${set}${n}d`, bed, fx, flat: true, ...more });
export const GAMES = {
  prix: G(11, 'street', ['skid', 'horn', 'bump', 'cheer', 'chime'], { nolives: true, hard: 2, live: true, cues: { happy: 'pxB', angry: 'pxK', fear: 'pxL', confused: 'pxN' } }),
  daily: G(10, null, ['tick', 'chime'], { nolives: true }), heist: G(1, 'garden', ['leaves', 'gasp', 'step1', 'step2', 'step3', 'chime', 'rain'], { clock: true, cues: { angry: 'hmFz', fear: 'hmSide', happy: 'hmRun', sad: 'hmRun', confused: 'hmRun' } }), auto: G(5, 'street', ['skid', 'horn', 'bump'], { hard: 1 }), cricket: G(2, 'street', ['bat', 'cheer', 'stumps'], { hard: 2, cues: { angry: 'gcF', happy: 'gcM', sad: 'gcS' } }),
  midnight: { n: 'mnn', d: 'mnd', bed: 'night', fx: ['magic', 'chime', 'horn', 'cheer', 'step1'], flat: true, nolives: true, talk: true, hard: 1 },
  odd: Q(1, null, ['chime'], { hard: 2 }, 'p'), pairs: Q(2, null, ['chime'], { hard: 2 }, 'p'), twist: Q(3, null, ['chime'], { hard: 3 }, 'p'),
  hunt: Q(1, 'wind', ['step1', 'chime'], { cues: { happy: 'h1a', confused: 'h1b', sad: 'h1c', angry: 'h1s' } }), reflex: Q(2, null, ['chime'], { hard: 2 }), typing: Q(3, null, ['tick'], { hard: 2 }), sound: Q(4, null, ['bat', 'pour', 'cash', 'horn', 'rain', 'paper', 'skid', 'step1'], { hard: 1 }), bluff: Q(5, null, ['chime'], { hard: 2 }), roast: Q(6, null, ['magic'], { nolives: true, talk: true, hard: 1 }),
  chai: G(6, 'stall', ['pour', 'cup', 'cash', 'paper', 'gasp']), kite: G(7, 'wind', ['snap', 'flap'], { hard: 1 }), laddu: G(3, null, ['gasp', 'chime']), echo: G(8, 'garden', ['chime'], { hard: 3 }), cheer: G(9, 'rain', ['magic', 'flap'], { nolives: true, talk: true }), dark: G(4, 'night', ['chime', 'bump'], { clock: true })
};
const CORE = ['pick', 'coin', 'good', 'great', 'over', 'bad', 'pop'];
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3 15.2 3 8.9A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 9 2.1c0 6.3-9 11.6-9 11.6z"/></svg>';

export const CUP = '<svg class="cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v3a4 4 0 0 1-4.2 4A5.5 5.5 0 0 1 13 14.9V18h3.5v3h-9v-3H11v-3.1A5.5 5.5 0 0 1 7.2 12 4 4 0 0 1 3 8V5h4zm0 4H5v1a2 2 0 0 0 2 2zm10 0v3a2 2 0 0 0 2-2V7z" fill="currentColor"/></svg>';
const PEOPLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 0a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 17 11zM1.5 20c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5zm16.9 0h4.1c0-3.6-2.4-6-5.5-6-.5 0-1 .06-1.4.17 1.7 1.4 2.8 3.4 2.8 5.83z" fill="currentColor"/></svg>';
const NO3D = 'This game needs 3D, and this browser has it turned off right now. Close the browser fully and open it again, or try another browser.';
/** Whether this browser can draw 3D now. A browser can lose it after a crash, or when hardware acceleration is off. */
const can3d = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return Boolean(g); } catch { return false; } };
export function arcade(x) {
  const { $, $$, esc, t, show, api, sound, session, box, fail, feel, burst, calm } = x, words = (k) => UI[x.ui()][k];
  const mix = new Mixer(box, () => tell('noaudio'), () => { sound.stop(); sound.claim(); }), tell = x.tell || (() => {}); let stopGame = null; const QUICK = Object.keys(GAMES).filter((g) => GAMES[g].flat && g !== 'midnight'), rest = () => Object.keys(GAMES).filter((g) => g !== 'daily' && g !== 'prix' && !GAMES[g].flat), goals = quests({ box, t, esc, words, name: (g) => GAMES[g].n });
  /** How hard it is, and with how many people it can be played. */
  const tags = (id) => `<span class="tags"><i class="hard h${GAMES[id].hard || 1}">${t(['', 'hbE', 'hbM', 'hbH'][GAMES[id].hard || 1])}</i>${id === 'daily' ? '' : `<i>${PEOPLE}1 – ${GAMES[id].live ? 4 : 10}</i>`}</span>`;
  const tile = (id) => `<button class="agent game" data-game="${id}"><img src="/games/${id}.jpg" alt="" width="640" height="400" loading="lazy"><span><b>${t(GAMES[id].n)}</b><small>${t(GAMES[id].d)}</small>${tags(id)}</span></button>`;
  const openTiles = () => $$('[data-game]').forEach((b) => { b.onclick = () => play(b.dataset.game); });
  /** The story comes first: it is what a new visitor should see. */
  const tale = () => `<section class="starcard tale"><img src="/games/midnight.jpg" alt="" width="640" height="400"><div><em>${t('hbNew')}</em><h2>${t('mnn')}</h2><p>${t('mnd')}</p><div class="btns"><button class="go" data-game="midnight">${t('gmStart')}</button></div></div></section>`;
  /** The big card for the race: play alone, or with friends right now. */
  const star = () => `<section class="starcard"><img src="/games/prix.jpg" alt="" width="640" height="400"><div><em>${t('hbNew')}</em><h2>${t('g11n')}</h2><p>${t('g11d')}</p><div class="btns"><button class="go" data-game="prix">${t('gmStart')}</button><button class="go second" data-live>${PEOPLE}${t('rmT')}</button></div></div></section>`;
  const openStar = () => $$('[data-live]').forEach((b) => { b.onclick = () => rooms.lobby(); });

  function hub() {
    x.nav('guess'); x.view(hub);
    show(`<div class="factory"><h1>${t('gmT')}</h1><p class="lead">${t('gmL')}</p><button class="quiet topbtn" id="best">${CUP}${t('gmBoard')}</button>
      ${tale()}${goals.card()}${star()}<div id="mine"></div><h2>${t('hbNew')}</h2><div class="agents games">${QUICK.map(tile).join('')}</div><button class="agent game day" data-game="daily"><img src="/games/daily.jpg" alt="" width="640" height="400"><span><b>${t('g10n')}</b><small>${t('g10d')}</small></span></button><div class="agents games">${rest().map(tile).join('')}
      <button class="agent game flat" id="gg"><i class="row5" aria-hidden="true">${['happy', 'sad', 'angry'].map((e) => face(e)).join('')}</i><span><b>${t('head1')}</b><small>${t('head2')}</small></span></button>
      <button class="agent game flat" id="gb"><i class="row5 warm" aria-hidden="true">${['fear', 'happy', 'confused'].map((e) => face(e)).join('')}</i><span><b>${t('btT')}</b><small>${t('btL')}</small></span></button></div>
      ${x.zones().quiz()}${x.zones().cards()}<div id="teams"></div></div>`, false);
    x.zones().open(); openTiles(); openStar(); $('#best').onclick = best; $('#gg').onclick = x.guess; $('#gb').onclick = x.battle; const here = x.screen();
    api('stats?' + new URLSearchParams({ board: 'heist', session })).then((b) => { if (here === x.screen()) $('#teams').innerHTML = teams(b.teams); }).catch(() => { /* the scores are a bonus */ });
    const mine = box.get('duels', []); if (mine.length) api('stats?' + new URLSearchParams({ duels: mine.slice(-6).reverse().join(), session })).then((l) => { if (here !== x.screen() || !l.length) return; $('#mine').innerHTML = `<section class="card"><h2>${t('duMine')}</h2><ul class="duels">${l.map((d) => `<li><button data-duel="${d.code}"><img src="/games/${d.game}.jpg" alt="" width="640" height="400"><span><b>${t(GAMES[d.game].n)}</b><small>${verdict(d)}</small></span></button></li>`).join('')}</ul></section>`; $$('[data-duel]').forEach((b) => { b.onclick = () => openDuel(b.dataset.duel); }); }).catch(() => { /* shown again next time */ });
  }
  // ---- names. A player may write one before the first game. It is optional, and Prism checks it before anyone sees it.
  const skel = '<div class="skel" role="status" aria-label="…"><i></i><i></i><i></i></div>';
  const nameField = () => `<div class="myname"><label for="mynick">${t('nmQ')}</label><div class="pickname"><input id="mynick" maxlength="16" autocomplete="off" enterkeyhint="done" value="${esc(box.get('nick', ''))}"><button type="button" id="dice" aria-label="${words('nmR')}" title="${words('nmR')}">🎲</button></div><small>${t('gmPriv')}</small></div>`;
  const FIRST = ['Chai', 'Mango', 'Masti', 'Desi', 'Turbo', 'Biryani', 'Happy', 'Jugaad', 'Samosa', 'Cricket'], LAST = ['Tiger', 'Raja', 'Rani', 'Star', 'Bulbul', 'Hero', 'Rocket', 'Champ'], any2 = (l) => l[Math.floor(Math.random() * l.length)];
  // The dice next to a name field, wherever that field is shown.
  document.addEventListener('click', (e) => { if (!e.target.closest?.('#dice')) return; const f = $('#mynick'); if (f) { f.value = `${any2(FIRST)} ${any2(LAST)}`.slice(0, 16); f.classList.remove('ask'); } });
  /** Sends the name when it is new, or when the server is about to forget it after a week. */
  async function keepName(value) {
    const name = String(value || '').trim(), last = box.get('nickAt', 0); if (name.length < 2 || (name === box.get('nick', '') && Date.now() - last < 5 * 864e5)) return null;
    const r = await api('vote', { nick: name, session }); box.set('nick', r.name); box.set('nickAt', Date.now()); return r.name;
  }
  /** Today's best in every game on one screen, and where you stand. */
  async function best() {
    x.nav('guess'); x.view(best); show(`<div class="factory"><button class="link back" id="bk">← ${t('gmMore')}</button><h1>${t('gmBoard')}</h1><form class="card nameform" id="nf">${nameField()}<button class="quiet">${t('gmSave')}</button><p class="note" id="nm" aria-live="polite"></p></form><div id="lb">${skel}</div></div>`, false); $('#bk').onclick = hub; const here = x.screen();
    const load = async () => {
      let b; try { b = await api('stats?' + new URLSearchParams({ leaders: 1, session })); } catch (e) { if (here === x.screen()) { $('#lb').innerHTML = ''; fail(e, best); } return; } if (here !== x.screen()) return;
      if (b.name && !$('#mynick').value) $('#mynick').value = b.name; const ids = Object.keys(GAMES).filter((g) => b.games[g]).sort((p, q) => b.games[q].top.length * 9 + (b.past?.[q]?.length || 0) - b.games[p].top.length * 9 - (b.past?.[p]?.length || 0));
      $('#lb').innerHTML = `<div class="boards">${ids.map((g) => { const o = b.games[g], mine = o.top.some((r) => r.me); return `<section class="lbgame"><button data-game="${g}"><img src="/games/${g}.jpg" alt="" loading="lazy" width="640" height="400"><b>${t(GAMES[g].n)}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>${!o.top.length && b.past?.[g] ? `<p class="note yest">${t('hbYes')}</p><ol class="old">${b.past[g].map((r, i) => `<li class="${r.me ? 'mine' : ''}"><i class="m${i + 1}">${i + 1}</i><b>${r.name ? esc(r.name) : t('hbAn')}</b><span>${r.score}</span></li>`).join('')}</ol>` : ''}${o.top.length ? `<ol>${o.top.map((r, i) => `<li class="${r.me ? 'mine' : ''}"><i class="m${i + 1}">${i + 1}</i><b>${r.name ? esc(r.name) : t('hbAn')}</b><span>${r.score}</span></li>`).join('')}${!mine && o.place ? `<li class="mine"><i>${o.place}</i><b>${b.name ? esc(b.name) : t('gmPlace')}</b><span>${o.best}</span></li>` : ''}</ol>` : ''}</section>`; }).join('')}</div>`; if (!ids.some((g) => b.games[g].top.length)) $('#lb').insertAdjacentHTML('afterbegin', `<p class="note">${t('gmNone')}</p>`); openTiles();
    };
    $('#nf').onsubmit = async (e) => { e.preventDefault(); const b = $('#nf button'); b.disabled = true; $('#nm').textContent = ''; try { box.set('nickAt', 0); await keepName($('#mynick').value); if (here === x.screen()) { $('#nm').textContent = '✓'; await load(); } } catch (err) { if (here === x.screen()) $('#nm').textContent = err.message; } if (here === x.screen()) b.disabled = false; }; load();
  }
  const teams = (list) => { if (!list?.length) return ''; const top = Math.max(1, ...list.map(([, n]) => n)); return `<section class="card"><h2>${t('gmTeams')}</h2><ol class="teams">${list.slice(0, 6).map(([l, n]) => `<li${l === x.lang() ? ' class="mine"' : ''}><i style="width:${Math.max(8, (100 * n) / top)}%"></i><b>${LANGUAGES[l]?.name || esc(l)}</b><span>${n}</span></li>`).join('')}</ol></section>`; };

  /** Deals the voices while the player still reads the rules. The first voice of every feeling comes first. */
  const prepare = (id, o = {}) => {
    const p = o.dealt ? Promise.resolve(o.dealt) : api('round?' + new URLSearchParams({ game: id, lang: x.lang(), session, heard: mix.recent().join() })); p.then((d) => { const sets = Object.values(d.voices), most = Math.max(0, ...sets.map((v) => v.length)); for (let i = 0; i < most; i++) for (const v of sets) if (v[i] && !mix.has(v[i])) mix.early(v[i]).catch(() => {}); Object.values(d.say).forEach((v) => v && !mix.has(v) && mix.early(v).catch(() => {})); }).catch(() => {}); return p;
  };
  const say = (clip, o) => mix.say(clip, o), { FX } = mix, sfx = (...a) => mix.sfx(...a);

  const chips = (id) => (GAMES[id].cues ? `<ul class="cues">${Object.entries(GAMES[id].cues).map(([e, w]) => `<li>${face(e)}<span><small>${feel(e)}</small><b>${t(w)}</b></span></li>`).join('')}</ul>` : '');
  /** o.duel: a friend's challenge. o.dealt: voices that are already chosen. o.room: a live race. */
  async function play(id, o = {}) {
    if (!GAMES[id]) return hub(); x.nav('guess'); x.view(() => play(id), 'play'); const foe = o.duel?.players[0];
    show(`<div class="arcade${GAMES[id].nolives ? ' nolives' : ''}${id === 'heist' ? ' noskip' : ''}" data-g="${id}"><canvas aria-hidden="true"></canvas><div class="hud"><div class="lives" id="lives" role="img"></div><b id="toast" aria-live="assertive"></b><div class="points"><span class="sr">${t('gmScore')}</span><b id="pts">0</b></div></div><button class="wave" id="wave" tabindex="-1" aria-label="${t('gmL1')}">${'<i></i>'.repeat(9)}<em aria-hidden="true">⏭</em></button><b id="count" aria-live="assertive"></b>${GAMES[id].cues && !GAMES[id].flat ? `<ul class="rules" id="rules" aria-hidden="true">${Object.entries(GAMES[id].cues).map(([e, w]) => `<li data-r="${e}">${face(e)}<b>${t(w)}</b></li>`).join('')}</ul>` : ''}<button id="quit" aria-label="${t('gmPause')}"><i></i><i></i></button><div id="pad"></div>
      <div class="cover" id="cover" style="background-image:url(/games/${id}.jpg)"><div><h1>${t(GAMES[id].n)}</h1>${foe ? `<p class="dare">${t('duBeat').replace('{n}', `<b>${esc(foe.name || words('duFr'))}</b>`).replace('{s}', `<b>${foe.score}</b>`)}</p><p class="note">${t('duL')}</p>` : ''}${GAMES[id].cues ? chips(id) : `<p>${t(GAMES[id].d)}</p>`}<p class="note">${GAMES[id].clock ? `${t('gmTime')} ` : ''}${t('gmSound')}</p>${box.get('nick', '') ? '' : nameField()}<button class="go" id="st">${t('gmStart')}</button><button class="quiet" id="bk">${t('gmMore')}</button></div></div></div>`, false);
    document.body.classList.add('gaming'); const here = x.screen(), alive = () => here === x.screen(); let ready = prepare(id, o); $('#bk').onclick = hub; $('#quit').hidden = true; $('#main').focus({ preventScroll: true });
    const start = async () => {
      if (!GAMES[id].flat && !can3d()) return fail(new Error(NO3D)); const b = $('#st'); if (!await named(b)) return; b.disabled = true;
      b.textContent = words('loading'); $('.msg')?.remove(); sound.stop();
      try {
        await mix.open(); mix.load([...CORE, ...GAMES[id].fx]); const [mod, d] = await Promise.all([import(`/game-${id}.js`), ready.catch(() => prepare(id, o))]);
        // One voice of each feeling is enough to begin. The others join while the player practises and plays. In a challenge everyone needs the same ones, so it waits for all.
        const same = Boolean(o.duel || o.room), voices = Object.fromEntries(await Promise.all(Object.entries(d.voices).map(async ([e, ids]) => { const list = [], add = (c) => { list.push(c); list.sort((p, q) => ids.indexOf(p.id) - ids.indexOf(q.id)); }, all = ids.map((v) => mix.maybe(v).then((c) => { if (c && alive()) add(c); return c || Promise.reject(new Error('missing')); })), rest = Promise.allSettled(all); await (same ? rest : Promise.any(all).catch(() => rest)); return [e, list]; }))), say2 = Object.fromEntries(await Promise.all(Object.entries(d.say).map(async ([k, v]) => [k, v && await mix.maybe(v)])));
        if (!alive()) return; if (!o.room) await practise(id, id === 'daily' ? await samples() : voices, alive); if (!alive()) return;
        $('#cover').hidden = true; begin(id, d, mod.default, voices, say2, alive, o);
      } catch (e) { if (!alive()) return; ready = prepare(id, o); b.disabled = false; b.textContent = words('gmStart'); fail(e); }
    };
    $('#st').onclick = start; if (o.room) start();
  }
  /** A name comes before the first game: your own, or one tap on a ready-made one. Prism checks it. If the network is slow, the game does not wait. */
  async function named(b) {
    const f = $('#mynick'), value = (f ? f.value : box.get('nick', '')).trim(); if (f && value.length < 2) { f.focus(); f.classList.remove('ask'); void f.offsetWidth; f.classList.add('ask'); $('.myname small').textContent = words('nmQ'); return false; } b.disabled = true;
    try { await Promise.race([keepName(value), new Promise((r) => { setTimeout(r, 4000); })]); if (f && !box.get('nick', '')) box.set('nick', value); return true; } catch (e) { if (/^(No internet|Something failed)/.test(e.message) || !f) { if (f) box.set('nick', value); return true; } b.disabled = false; $('.myname small').textContent = e.message; f.focus(); return false; }
  }
  /** Opens a challenge by its code. Someone who has played it already sees the scores. */
  async function openDuel(code) {
    x.nav('guess'); x.view(() => openDuel(code), 'duel'); show(`<p>${t('loading')}</p>`, false); const here = x.screen();
    try { const d = await api('round?' + new URLSearchParams({ duel: code, lang: x.lang(), session })); if (here !== x.screen()) return; keepDuel(d.duel.code); if (d.duel.played) return table(d.duel); return play(d.duel.game, { duel: d.duel, dealt: d }); } catch (e) { if (here === x.screen()) { show(`<div class="factory"><h1>${t('duT')}</h1><button class="go" id="mo">${t('gmMore')}</button></div>`, false); $('#mo').onclick = hub; fail(e); } }
  }
  const keepDuel = (code) => box.set('duels', [...box.get('duels', []).filter((c) => c !== code), code].slice(-12));
  /** One line about a challenge: who is ahead, or that nobody has answered yet. */
  const verdict = (d) => { const me = d.players.find((p) => p.me), top = d.players[0]; if (d.players.length < 2 && me) return t('duWait'); if (!me) return t('duBeat').replace('{n}', esc(top.name || words('duFr'))).replace('{s}', top.score); if (d.players[1] && top.score === d.players[1].score && (me.score === top.score) && (top.more?.ms || 0) === (d.players[1].more?.ms || 0)) return t('duTie'); return top.me ? t('duWon') : t('duLost').replace('{n}', esc(top.name || words('duFr'))); };
  const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${Math.floor(ms / 100) % 10}`;
  const versus = (d) => `<div class="versus"><p class="huge2">${verdict(d)}</p><ol class="board">${d.players.map((p, i) => `<li class="${p.me ? 'mine' : ''}"><i>${i + 1}</i><b>${esc(p.name || (p.me ? words('duYou') : words('duFr')))}</b><span>${p.more?.ms ? `<small>${clock(p.more.ms)}</small> ` : ''}${p.score}</span></li>`).join('')}</ol></div>`;
  const invite = (d) => { const link = `${location.origin}/#duel=${d.code}`, me = d.players?.find((p) => p.me), text = words('duMsg').replace('{n}', me?.score ?? '').replace('{g}', words(GAMES[d.game].n)); return { link, text }; };
  function table(d) {
    const { link, text } = invite(d); show(`<div class="factory"><button class="link back" id="bk">← ${t('gmMore')}</button><h1>${t(GAMES[d.game].n)}</h1><section class="card">${versus(d)}<a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}">${t('duGo')}</a><button class="go second" id="re">${t('duRe')}</button></section></div>`, false); $('#bk').onclick = hub; $('#re').onclick = () => play(d.game); $('.wa').onclick = () => tell('share');
  }
  const rooms = liveRooms({ ...x, words, games: { play, hub, nameField, keepName }, tell });

  /** Before the first run of a game: tap a face and hear how that feeling sounds in this language. */
  const samples = async () => { if (box.get(`ears:daily:${x.lang()}`)) return {}; try { const { clips } = await api('sample?lang=' + x.lang()), got = await Promise.all(Object.entries(clips || {}).map(async ([e, v]) => [e, [await mix.maybe(v)].filter(Boolean)])); return Object.fromEntries(got); } catch { return {}; } }; // the Daily Challenge practises with the example line of the first screen, never with its own voices
  async function practise(id, voices, alive) {
    const list = Object.keys(voices).filter((e) => voices[e].length), key = `ears:${id}:${x.lang()}`; if (list.length < 2 || box.get(key)) return;
    const c = $('#cover'); c.innerHTML = `<div><h2>${t(GAMES[id].n)}</h2><p>${t(GAMES[id].d)}</p><p class="step">${t('gmWarm')}</p><div class="ears">${list.map((e) => `<button data-e="${e}">${face(e)}<b>${feel(e)}</b></button>`).join('')}</div><button class="go" id="rdy">${t('gmReady')}</button></div>`; c.scrollTop = 0; let now = null;
    $$('[data-e]', c).forEach((b) => { b.onclick = () => { now?.stop(); $$('[data-e]', c).forEach((o) => o.classList.toggle('on', o === b)); const v = voices[b.dataset.e]; now = say(v[Math.floor(Math.random() * v.length)], { onend: () => b.classList.remove('on') }); }; });
    await new Promise((r) => { const gone = setInterval(() => { if (!alive()) { clearInterval(gone); r(); } }, 300); $('#rdy').onclick = () => { clearInterval(gone); r(); }; }); now?.stop(); if (alive()) { box.set(key, 1); c.innerHTML = ''; }
  }

  function begin(id, d, game, voices, lines, alive, o) {
    let score = 0, lives = 3, helped = false, over = false, toastAt = 0, rand = dice(d.seed, 'run'); const { run } = d, named = [], react = [], cues = [], stats = [], more = {}, pad = $('#pad'), off = new AbortController(), on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal }), choose = chooser(d.lines), wave = [...$('#wave').querySelectorAll('i')]; $('#wave').onclick = () => { if (k.alive() && !k.held()) mix.skip(); };
    const hearts = () => { $('#lives').innerHTML = [0, 1, 2].map((i) => `<i class="${i < lives ? '' : 'gone'}">${HEART}</i>`).join(''); $('#lives').setAttribute('aria-label', `${lives} / 3`); }; hearts();
    const k = {
      canvas: $('.arcade canvas'), box: $('.arcade'), pad, voices, lines, run, named, react, FX, sfx, face, can3d, calm: calm(), t, words, feel, esc, api, session, lang: x.lang, notice: x.notice, toWav: x.toWav, base64: x.base64, fail, alive: () => alive() && !over, held: () => document.body.classList.contains('held'), store: box, engine: () => mix.engine(), beep: (...a) => mix.beep(...a), noise: (make, rate) => mix.noise(make, rate), clock, more, rivals: (o.duel?.players || []).filter((p) => !p.me && p.trace?.length).slice(0, 1), room: o.room, trace: null,
      get score() { return score; }, get lives() { return lives; },
      /** The same luck for two friends in one challenge: `rand` for things that happen in order, `dice` for one named thing. */
      rand: () => rand(), dice: (name) => dice(d.seed, name),
      /** Whether the player did what the feeling asked for. This is counted for the results, without a name. */
      cue(e, ok) { cues.push([e, ok ? 1 : 0]); const r = $('#rules'); if (!r) return; const li = r.querySelector(`[data-r=${e}]`); if (li) { li.classList.remove('yes', 'no'); void li.offsetWidth; li.classList.add(ok ? 'yes' : 'no'); setTimeout(() => li.classList.remove('yes', 'no'), 1400); } },
      /** A line on the result card. */
      stat(label, value, best) { stats.push([label, value, best]); },
      add(n) { score = Math.max(0, score + n); const p = $('#pts'); p.textContent = score; p.classList.remove('up'); void p.offsetWidth; p.classList.add('up'); },
      toast(text, tone = '') { const b = $('#toast'); b.textContent = text; b.className = tone; void b.offsetWidth; b.classList.add('on'); clearTimeout(toastAt); toastAt = setTimeout(() => b.classList.remove('on'), 1500); },
      /** Three, two, one. The word comes from the game. */
      async count(go, from = 3) { const c = $('#count'), step = async (text, f, d) => { c.textContent = text; c.className = ''; void c.offsetWidth; c.className = 'on'; mix.beep([[f, d]], 'triangle', .16); }; for (let i = from; i > 0; i--) { if (!k.alive()) return; step(i, 440, .16); await k.wait(850); } if (!k.alive()) return; step(go, 880, .4); setTimeout(() => { c.className = ''; c.textContent = ''; }, 900); },
      say(clip, p = {}) { return clip && k.alive() ? mix.say(clip, p) : null; },
      /** One voice, and nobody else is speaking any more. */
      only(clip, p) { return clip && k.alive() ? mix.say(clip, p) : null; },
      decode: async (buf) => Mixer.shape('live', await mix.ear.decodeAudioData(buf)), hush: () => mix.hush(),
      any: (list, r = rand) => (list[0]?.buf ? choose(list, r) : list[Math.floor(r() * list.length)]),
      on,
      /** A big button under the thumb that also answers to a key. With `up` it is held down. */
      button(id, label, key, down, up) {
        const b = document.createElement('button'); b.id = id; b.className = 'bigpad'; b.innerHTML = label; pad.append(b); let held = false;
        const press = () => { if (held || b.disabled || !k.alive() || k.held() || !$('#cover').hidden) return; held = true; b.classList.add('down'); down(); }, lift = () => { if (!held) return; held = false; b.classList.remove('down'); up?.(); };
        let finger = null; on(b, 'pointerdown', (e) => { e.preventDefault(); finger = e.pointerId; press(); }); for (const type of ['pointerup', 'pointercancel']) on(window, type, (e) => { if (finger === null || e.pointerId === finger) { finger = null; lift(); } }); on(window, 'blur', lift); on(b, 'contextmenu', (e) => e.preventDefault());
        on(window, 'keydown', (e) => { if ([].concat(key).includes(e.key) && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName) && $('#cover').hidden) { e.preventDefault(); press(); } }); on(window, 'keyup', (e) => { if ([].concat(key).includes(e.key)) lift(); });
        return { b, press, lift };
      },
      async miss() { const go = await k.lose(); if (!go) k.end(); return go && k.alive(); },
      wait: (ms) => new Promise((r) => { let left = ms, last = performance.now(); const tick = () => { const now = performance.now(); if (!document.hidden && !k.held()) left -= Math.min(100, now - last); last = now; left <= 0 || !alive() ? r() : setTimeout(tick, 30); }; tick(); }),
      /** A mistake. Resolves true if the game goes on. The last life can be won back once, by teaching the AI. */
      async lose() { lives--; hearts(); navigator.vibrate?.(60); if (lives > 0) return true; if (!helped && !o.duel) { helped = true; if (await lifeline(k, alive)) { lives = 1; hearts(); return alive(); } } return false; },
      end() { if (over) return; over = true; mix.hush(); mix.place(null); off.abort(); $('#quit').hidden = true; finish(id, { run, score, react, named, cues, stats, more, trace: k.trace, story: k.story }, alive, o); }
    };
    // Pause: keep playing, change the volumes, or stop now and share the score without losing every life first.
    const pause = (yes) => { document.body.classList.toggle('held', yes); mix.pause(yes || document.hidden); };
    const quit = $('#quit'); quit.hidden = false; quit.onclick = () => {
      const c = $('#cover'); if (over || !c.hidden) return; if (!o.room) pause(true); c.hidden = false; c.style.background = 'rgba(12,22,48,.55)';
      const slide = (kind, label) => `<label class="vol"><span>${label}</span><input type="range" min="0" max="1.4" step=".1" value="${mix.vol[kind]}" data-vol="${kind}"></label>`;
      c.innerHTML = `<div><h2>${t('gmPause')}</h2>${GAMES[id].cues ? chips(id) : `<p>${t(GAMES[id].d)}</p>`}${slide('voice', t('hbVv'))}${slide('fx', t('hbVf'))}<button class="go" id="kp">${t('gmKeep')}</button>${score && id !== 'daily' && id !== 'prix' ? `<button class="go second" id="fs">${t('gmFin')}</button>` : ''}<button class="quiet" id="lv">${t('gmMore')}</button></div>`;
      $$('[data-vol]', c).forEach((i) => { i.oninput = () => mix.volume(i.dataset.vol, Number(i.value)); });
      const back = () => { c.hidden = true; c.innerHTML = ''; pause(false); }; $('#kp').onclick = back; $('#kp').focus(); if ($('#fs')) $('#fs').onclick = () => { back(); k.end(); }; $('#lv').onclick = () => { pause(false); hub(); };
    };
    const show2 = () => { if (!alive() || over) { wave.forEach((i) => { i.style.transform = ''; }); $('#wave')?.classList.remove('on'); return; } const b = mix.bars(9); $('#wave').classList.toggle('on', mix.on.size > 0); $('#rules')?.classList.toggle('hear', mix.on.size > 0); wave.forEach((i, n) => { i.style.transform = `scaleY(${.18 + b[n] * .82})`; }); requestAnimationFrame(show2); }; requestAnimationFrame(show2);
    mix.place(GAMES[id].bed); stopGame = () => { document.body.classList.remove('held'); off.abort(); }; on(document, 'visibilitychange', () => (document.hidden ? mix.pause(true) : !k.held() && mix.pause(false))); try { game(k); } catch (e) { console.error(e); fail(new Error(NO3D)); }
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
          const clips = await Promise.all(r.tries.map((v) => mix.clip(v))); if (!alive()) return done(false); const played = new Set(); let now = null;
          c.innerHTML = `<div><h2>${t('coQ')}</h2><div class="chosen still">${face(r.feeling)}<span><b>${feel(r.feeling)}</b></span></div><p class="say small-say">${esc(r.text)}</p><p class="step">1. ${t('gmL1')}</p><div class="pair3">${clips.map((_, i) => `<button class="hear" data-h="${i}" aria-label="${words('listen')}: ${i + 1}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>${i + 1}</button>`).join('')}</div><p class="step">2. ${t('gmL2')}</p><p class="note">${t('tcM')}</p><div class="choose">${[0, 1, 2].map((i) => `<button data-p="${i}" disabled aria-label="${t('coB')}: ${i + 1}">${i + 1}</button>`).join('')}<button data-p="-1" disabled class="no">${t('tcO')}</button></div></div>`;
          $$('[data-h]', c).forEach((b) => { b.onclick = () => { now?.stop(); $$('[data-h]', c).forEach((o) => o.classList.toggle('on', o === b)); now = say(clips[b.dataset.h], { onend: () => b.classList.remove('on') }); b.classList.add('heard'); played.add(b.dataset.h); if (played.size === 3) $$('[data-p]', c).forEach((o) => { o.disabled = false; }); }; });
          $$('[data-p]', c).forEach((b) => { b.onclick = async () => { now?.stop(); $$('[data-p]', c).forEach((o) => { o.disabled = true; }); try { await api('vote', { teach: Number(b.dataset.p), id: r.id, session }); } catch { /* the life is still theirs */ } FX.good(); close(true); }; });
        } catch (e) { if (!alive()) return done(false); $('#yes').disabled = false; fail(e); }
      };
    });
  }

  /** The result: the score, what went well, a challenge for a friend, and today's board. */
  async function finish(id, e, alive, o) {
    if (!alive()) return; if (o.room) return rooms.over(id, e, alive); const { score } = e, name = words(GAMES[id].n), daily = id === 'daily', link = `${location.origin}/#play=${id}.${x.lang()}`, dare = words('gmDare').replace('{n}', score).replace('{g}', name), c = $('#cover'), right = e.cues.filter(([, ok]) => ok).length, gain = goals.played(id, score, right); c.hidden = false; c.style.background = 'rgba(12,22,48,.55)';
    if (e.cues.length) e.stats.unshift([t('pxRt'), `${right} / ${e.cues.length}`]); const quick = e.react.filter((v) => v > 0); if (quick.length) e.stats.push([t('rsFast'), `${(Math.min(...quick) / 1000).toFixed(2)} s`]); if (e.cues.length) Object.assign(e.more, { right, of: e.cues.length });
    c.innerHTML = `<div><p class="lead">${id === 'prix' && e.more.place ? `${t('pxPl')} ${e.more.place}` : t('gmOver')}</p><p class="huge"><b>${score}</b><span>${t('gmScore')}</span></p>${e.story ? `<p class="storyend"><b>${t('mnE')}</b>${esc(e.story)}</p>` : ''}${e.stats.length ? `<dl class="stats">${e.stats.map(([l, v, best]) => `<div class="${best ? 'top' : ''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}${goals.line(gain)}<div id="vs"></div>${daily || o.duel ? '' : `<button class="go wa" id="du">${t('duT')}</button>`}<button class="go${daily || o.duel ? '' : ' second'}" id="ag">${o.duel ? t('duRe') : t('gmPlay')}</button>${daily ? `<a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${dare} ${link}`)}">${t('tcW')}</a><p class="note">${t('gmOnce')}</p>` : ''}<div id="bd">${skel}</div>${score ? `<button class="quiet" id="pic">${t('shP')}</button>` : ''}<button class="quiet" id="mo">${t('gmMore')}</button></div>`;
    if ($('#pic')) $('#pic').onclick = async () => { const b = $('#pic'); b.disabled = true; try { const f = await scoreCard({ game: name, score, name: box.get('nick', ''), rank: goals.rank(), dare: words('duBeat').replace('{n}', box.get('nick', '') || words('duYou')).replace('{s}', score) }); if (navigator.canShare?.({ files: [f] })) await x.share(dare, link, f); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } } catch (err) { fail(err); } if (alive()) b.disabled = false; };
    c.scrollTop = 0; $('#ag').onclick = () => { tell('again'); play(id); }; $('#mo').onclick = hub; if (gain.up || gain.met.length) confetti(); else if (score) burst('#ffcb3d'); sfx(score ? 'great' : 'over', .5);
    const sent = api('vote', { run: e.run, score, react: e.react, cues: e.cues, more: e.more, session, ...(e.trace ? { trace: e.trace } : {}), ...(e.named.length ? { named: e.named } : {}) });
    // A challenge is made from this very run. The link is sent with the player's own app, so nothing goes out by itself.
    if ($('#du')) $('#du').onclick = async () => { const b = $('#du'); b.disabled = true; try { await sent; const d = await api('vote', { duel: e.run, session }); if (!alive()) return; keepDuel(d.code); const to = invite({ code: d.code, game: id, players: [{ me: true, score }] }); $('#vs').innerHTML = `<div class="versus"><p>${t('duL')}</p><p class="code">${d.code}</p><a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${to.text} ${to.link}`)}">${t('duGo')}</a>${navigator.share ? `<button class="quiet" id="ds">${t('share')}</button>` : ''}</div>`; b.remove(); $('#vs a').onclick = () => tell('share'); if ($('#ds')) $('#ds').onclick = () => x.share(to.text, to.link); $('#vs').scrollIntoView({ block: 'nearest' }); } catch (err) { if (alive()) { b.disabled = false; fail(err); } } };
    try { const b = await sent; if (!alive()) return; if (b.again && b.best !== null) $('.huge', c).insertAdjacentHTML('afterend', `<p class="note">${t('dcF').replace('{n}', b.best)}</p>`); if (b.duel) { keepDuel(b.duel.code); $('#vs').innerHTML = versus(b.duel); if (b.duel.players[0]?.me) burst('#ffcb3d'); } scores(id, b, alive); } catch (err) { if (alive()) $('#bd').innerHTML = `<p class="note">${esc(err.message)}</p>`; }
  }
  function scores(id, b, alive) {
    const mine = b.top.some((r) => r.me), row = (r, i) => `<li class="${r.me ? 'mine' : ''}"><i>${i}</i><b>${r.name ? esc(r.name) : t('hbAn')}</b><span>${r.score}</span></li>`;
    $('#bd').innerHTML = `<h2>${t('gmBoard')}</h2>${b.top.length ? `<ol class="board">${b.top.map((r, i) => row(r, i + 1)).join('')}${!mine && b.place ? row({ me: true, name: b.name, score: b.best }, b.place) : ''}</ol>` : `<p class="note">${t('gmNone')}</p>`}
      ${b.best ? `<form class="nick" id="nf"><label for="nn">${t('gmNick')}</label><div><input id="nn" maxlength="16" autocomplete="off" value="${esc(b.name || '')}"><button class="quiet">${t('gmSave')}</button></div><p class="note" id="nm" aria-live="polite">${t('gmPriv')}</p></form>` : ''}${teams(b.teams)}`;
    if ($('#nf')) $('#nf').onsubmit = async (e) => { e.preventDefault(); const f = e.target.querySelector('button'); f.disabled = true; try { const kept = await api('vote', { nick: $('#nn').value, session }); box.set('nick', kept.name); box.set('nickAt', Date.now()); const again = await api('stats?' + new URLSearchParams({ board: id, session })); if (alive()) scores(id, again, alive); } catch (err) { if (alive()) { f.disabled = false; $('#nm').textContent = err.message; } } };
  }
  /** Opens a link that was sent to a friend: #play=heist.te, #duel=ABCDE or #room=ABCD */
  function fromLink(hash) {
    const d = /^#duel=([A-Za-z0-9]{5})$/.exec(hash || ''); if (d) return () => openDuel(d[1].toUpperCase()); const q = /^#room(?:=([A-Za-z0-9]{4}))?$/.exec(hash || ''); if (q) return () => rooms.lobby(q[1]?.toUpperCase());
    const m = /^#play=([a-z]+)(?:\.([a-z]+))?$/.exec(hash || ''); if (!m || !GAMES[m[1]]) return null; return () => { if (m[2] && Object.hasOwn(LANGUAGES, m[2])) x.setLang(m[2]); return play(m[1]); };
  }
  return { hub, best, play, tale, nameField, keepName, star, card: goals.card, tiles: () => ['daily', 'odd', 'twist', 'hunt', 'bluff', 'pairs', 'typing', 'roast', ...rest()].slice(0, 8).map(tile).join(''), open: () => { openTiles(); openStar(); }, fromLink, hush: () => mix.hush(), leave: () => { mix.leave(); stopGame?.(); stopGame = null; rooms.leave(); } };
}
