// The waiting room and the connection of a live race. Every phone sends its place about once a second. The server's clock
// decides the start, so that everyone hears "Go" together.
import { LANGUAGES } from '/languages.js';

export const COATS = [0x1f9d61, 0x2458c5, 0xd6336c, 0xf08c00], CSS = ['#1f9d61', '#2458c5', '#d6336c', '#f08c00'];
export function liveRooms(x) {
  const { $, $$, esc, t, show, api, session, fail, words, games } = x; let now = null; // the room this player is in
  const ask = (what, more = {}) => { const sent = performance.now(); return api('vote', { room: { do: what, code: now?.code, ...more }, session }).then((r) => { if (r.now && now) { const trip = performance.now() - sent; if (now.trip === undefined || trip < now.trip + 40) { now.trip = Math.min(trip, now.trip ?? trip); now.skew = r.now - (sent + trip / 2); } } return r; }); };
  /** Milliseconds until the start, on this phone's own clock. */
  const until = () => (now?.last?.startAt ? now.last.startAt - (performance.now() + now.skew) : Infinity);

  async function lobby(code) {
    x.nav('guess'); x.view(() => lobby(now?.code), 'room'); if (!code) return door(); const here = x.screen();
    show(`<p>${t('loading')}</p>`, false); const at = x.screen(); try { now = { code }; const r = await ask('join'); if (at !== x.screen()) return; await inside(r); } catch (e) { if (at === x.screen()) { now = null; door(); fail(e); } } void here;
  }
  /** The first screen: open a room, or type a friend's code. */
  function door() {
    show(`<div class="factory"><button class="link back" id="bk">← ${t('gmMore')}</button><h1>${t('rmT')}</h1><p class="lead">${t('rmL')}</p><section class="card room">${x.box.get('nick', '') ? '' : games.nameField()}<button class="go" id="mk">${t('rmNew')}</button><form id="jf"><label for="jc">${t('rmCode')}</label><div><input id="jc" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text"><button class="quiet">${t('rmJoin')}</button></div></form></section></div>`, false);
    $('#bk').onclick = games.hub; const at = x.screen(), named = () => games.keepName($('#mynick')?.value || x.box.get('nick', '')).catch((e) => console.warn(e.message));
    const go = (b, what) => async () => { b.disabled = true; $('.msg')?.remove(); try { await named(); const r = await what(); if (at === x.screen()) await inside(r); } catch (e) { if (at === x.screen()) { b.disabled = false; fail(e); } } };
    $('#mk').onclick = go($('#mk'), () => { now = {}; return ask('new', { lang: x.lang() }); }); $('#jf').onsubmit = (e) => { e.preventDefault(); const c = $('#jc').value.trim().toUpperCase(); if (c.length === 4) go($('#jf button'), () => { now = { code: c }; return ask('join'); })(); else $('#jc').focus(); };
  }
  const list = (r) => r.players.map((p) => `<li class="${p.me ? 'mine' : ''}${p.gone ? ' gone' : ''}"><i style="background:${CSS[p.coat]}"></i><b>${esc(p.name || `${words(p.me ? 'duYou' : 'duFr')}`)}</b><span>${p.gone ? t('rmLeft') : p.ready ? '✓' : '…'}</span></li>`).join('') + '<li class="free"><i></i><b>…</b></li>'.repeat(Math.max(0, 2 - r.players.length));
  async function inside(r) {
    Object.assign(now, { code: r.code, last: r, ready: false, dealt: null }); const link = `${location.origin}/#room=${r.code}`, text = words('rmMsg').replace('{c}', r.code);
    show(`<div class="factory"><button class="link back" id="bk">← ${t('gmMore')}</button><h1>${t('rmT')}</h1><section class="card room"><p>${t('rmCode')}</p><p class="code">${r.code}</p><a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}">${t('rmShare')}</a><p class="note">${LANGUAGES[r.lang]?.name || ''}</p><ul class="racers" id="rs">${list(r)}</ul><button class="go second" id="rd" disabled>${t('loading')}</button><p class="note" id="rn" aria-live="polite">${t('rmWait')}</p></section></div>`, false);
    const at = x.screen(), me = now; $('#bk').onclick = () => { ask('leave').catch(() => {}); now = null; games.hub(); }; $('.wa').onclick = () => x.tell('share'); history.replaceState(history.state, '', `#room=${r.code}`);
    try { me.dealt = await ask('run'); me.round = r.round; } catch (e) { if (at === x.screen()) fail(e); return; } if (at !== x.screen()) return;
    // A race that is already on: this player lost the connection and comes back where they were.
    if (r.state === 'race') return race(r);
    const b = $('#rd'); b.disabled = false; b.textContent = words('rmReady'); b.onclick = () => { me.ready = !me.ready; b.classList.toggle('on', me.ready); b.textContent = `${me.ready ? '✓ ' : ''}${words('rmReady')}`; beat(); };
    let wait = 0; const beat = async () => { clearTimeout(wait); try { const q = await ask('tick', { ready: me.ready }); if (at !== x.screen() || now !== me) return; me.last = q; if (q.state === 'race' && q.round === me.round) return race(q); if (q.round !== me.round) return inside(q); $('#rs').innerHTML = list(q); $('#rn').textContent = q.players.filter((p) => !p.gone).length < 2 ? words('rmWait') : words('rmOn'); } catch (e) { if (at === x.screen() && now === me && /closed|Join/.test(e.message)) { now = null; door(); return fail(e); } console.warn(e.message); } if (at === x.screen() && now === me) wait = setTimeout(beat, 1500); }; beat();
  }
  /** The race itself. The game asks for the others and says where its own car is. */
  function race(r) {
    const me = now; me.last = r; const mine = r.players.find((p) => p.me); let sent = 0, busy = false, state = null, over = false;
    const send = async () => { if (busy || now !== me) return; busy = true; sent = performance.now(); try { const q = await ask('tick', state); if (now === me) { me.last = q; me.heard = performance.now(); } } catch (e) { console.warn(e.message); } busy = false; };
    me.room = {
      until, resume: mine?.ms ? 0 : mine?.s || 0, coat: mine?.coat || 0,
      /** Called with every picture. It sends about once a second. */
      tick(s) { if (over) return; state = s; if (performance.now() - sent > 1000) send(); },
      /** Everyone else, moved on by their own speed since they were last heard of. */
      others: () => (me.last?.players || []).filter((p) => !p.me).map((p) => ({ id: p.id, name: p.name || words('duFr'), coat: p.coat, x: p.x / 100, v: p.v / 10, ms: p.ms, gone: p.gone, s: p.ms ? p.s : p.s / 1 + (p.gone ? 0 : Math.min(2.5, (p.ago + performance.now() - (me.heard || performance.now())) / 1000) * (p.v / 10)) })),
      async finish(s) { over = true; me.final = state = s; busy = false; await send(); }
    };
    me.dealt.room = me.code; games.play('prix', { room: me.room, dealt: me.dealt });
  }
  /** After the race: everyone's time, updated until all are in. */
  function over(id, e, alive) {
    const me = now, c = $('#cover'); if (!me) return; c.hidden = false; c.style.background = 'rgba(12,22,48,.55)'; const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${Math.floor(ms / 100) % 10}`, right = e.cues.filter(([, ok]) => ok).length;
    c.innerHTML = `<div><p class="huge2" id="rw"></p><ol class="board" id="rl"></ol><dl class="stats"><div><dt>${t('pxRt')}</dt><dd>${right} / ${e.cues.length}</dd></div>${e.stats.map(([l, v, best]) => `<div class="${best ? 'top' : ''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl><button class="go" id="ra">${t('duRe')}</button><button class="quiet" id="mo">${t('gmMore')}</button></div>`;
    $('#mo').onclick = () => { now = null; games.hub(); }; $('#ra').onclick = async () => { const b = $('#ra'); b.disabled = true; try { const r = await ask('again'); if (alive()) await inside(r); } catch (err) { b.disabled = false; $('#rw').insertAdjacentHTML('afterend', `<p class="note" id="rx">${esc(err.message)}</p>`); setTimeout(() => $('#rx')?.remove(), 4000); } };
    api('vote', { run: e.run, score: e.score, cues: e.cues, react: e.react, more: e.more, session }).catch((err) => console.warn(err.message)); let first = true;
    const draw = (r) => { const list2 = [...r.players].sort((a, b) => (a.ms || 1e9) - (b.ms || 1e9) || b.s - a.s), top = list2[0], all = list2.every((p) => p.ms || p.gone); $('#rl').innerHTML = list2.map((p, i) => `<li class="${p.me ? 'mine' : ''}"><i>${i + 1}</i><b><u style="background:${CSS[p.coat]}"></u>${esc(p.name || words(p.me ? 'duYou' : 'duFr'))}</b><span>${p.ms ? clock(p.ms) : p.gone ? t('rmLeft') : '…'}</span></li>`).join(''); $('#rw').textContent = top.ms ? (top.me ? words('duWon') : words('duLost').replace('{n}', top.name || words('duFr'))) : ''; if (first && top.me) { x.burst('#ffcb3d'); } first = false; return all; };
    (async function look() { if (!alive() || now !== me) return; try { me.last = await ask('tick', me.last?.players.find((p) => p.me)?.ms ? {} : me.final); if (!alive() || now !== me) return; if (me.last.state === 'lobby' && me.last.round !== me.round) return inside(me.last); draw(me.last); } catch (err) { console.warn(err.message); } setTimeout(look, 2000); })();
  }
  return { lobby, over, leave() { /* the room stays open for a while, so a player can come back */ } };
}
