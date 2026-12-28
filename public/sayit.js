// Say it with feeling. Two ways: "exactly this" says the words as they were typed and changes nothing, and "another language" shows
// the translation first, so nobody is surprised by words that they did not write. Prism reads the feeling, Mayura translates, and
// Bulbul says it. The bird already reacts while you type. app.js passes in everything the screens share.
import { COLOURS, face } from '/cast.js';
import { FEELINGS, LANGUAGES, UI } from '/languages.js';
import { whileTyping } from '/react.js';

/** The language that a line is written in, by its letters. Hindi and Marathi share theirs, so the player's own language decides between them. English letters say nothing: "naaku ishtam" is Telugu. So they keep the player's language. */
const SCRIPTS = { te: /[\u0C00-\u0C7F]/g, hi: /[\u0900-\u097F]/g, ta: /[\u0B80-\u0BFF]/g, kn: /[\u0C80-\u0CFF]/g, ml: /[\u0D00-\u0D7F]/g, bn: /[\u0980-\u09FF]/g, gu: /[\u0A80-\u0AFF]/g, pa: /[\u0A00-\u0A7F]/g, od: /[\u0B00-\u0B7F]/g };
export function tongueOf(text, mine) {
  const [best, n] = Object.entries(SCRIPTS).map(([l, re]) => [l, (text.match(re) || []).length]).sort((a, b) => b[1] - a[1])[0]; if (!n) return mine;
  if (best === 'hi' && ['mr', 'hinglish'].includes(mine)) return mine; return best === 'te' && mine === 'tenglish' ? mine : best;
}
/** Shows that something is still happening, with the real seconds. After ten it says how long it can take. */
export function waiting(el, text, late) { const from = Date.now(), draw = () => { if (!el.isConnected) return clearInterval(timer); const s = Math.floor((Date.now() - from) / 1000); el.textContent = `${text} ${s > 1 ? s : ''}${s > 9 ? ` · ${late}` : ''}`.trim(); }, timer = setInterval(draw, 500); el.textContent = text; return () => clearInterval(timer); }

export function sayIt(x) {
  const { $, $$, esc, t, show, api, actor, paint, sound, player, playBtn, session, fail, burst, feel, feel2, linkNumbers, two } = x, words = (k) => UI[x.ui()][k];
  const hints = () => `<div class="hints">${['sy1', 'sy2', 'sy3'].map((k) => `<button type="button" data-hint="${k}">${t(k)}</button>`).join('')}</div>`;
  const form = () => `<form class="sayit" id="sy"><input id="syt" maxlength="300" autocomplete="off" enterkeyhint="go" placeholder="${t('syP')}" aria-label="${t('syP')}"><button>${t('syB')}</button></form>`;
  const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  /** The card on the first screen. It opens the full screen with the line already typed. */
  const card = () => `<section class="saycard"><h2>${t('syT')}</h2><p>${t('syX1')}</p>${form()}${hints()}</section>`;
  const openCard = () => { $('#sy').onsubmit = (e) => { e.preventDefault(); const v = $('#syt').value.trim(); screen(v, !!v); }; $$('[data-hint]').forEach((b) => { b.onclick = () => screen(words(b.dataset.hint), true); }); };

  /** lang: the language to speak in, when a shared link has one. */
  function screen(text = '', now = false, lang = '', feeling = '') {
    x.nav('say'); x.view(() => screen($('#syt')?.value || text, false), 'say'); let other = false, to = x.lang();
    show(`<h1>${t('syT')}</h1><div class="pick ways" role="group"><button data-way="0" aria-pressed="true">${t('syX1')}</button><button data-way="1" aria-pressed="false">${t('syX2')}</button></div>${form()}${hints()}
      <div id="tos" hidden><h3>${t('syI')}</h3><div class="tongues" role="group" aria-label="${t('syI')}">${Object.entries(LANGUAGES).sort((a, b) => (b[0] === to) - (a[0] === to)).map(([k, v]) => `<button data-to="${k}" aria-pressed="${k === to}" aria-label="${v.english}">${v.name}</button>`).join('')}</div></div>
      <div id="out" aria-live="polite"></div><button class="quiet" id="co">${t('coT')}</button><p class="note small">${t('agNote')}</p>`);
    document.body.classList.add('talking'); actor.set('bulbul', 'still', 'The bulbul, listening'); paint(null);
    const here = x.screen(), box = $('#syt'), alive = () => here === x.screen(); let turn = 0, busy = '', given = lang, want = FEELINGS.includes(feeling) ? feeling : '', asked = want ? text.trim() : ''; box.value = text; // want: the feeling someone chose. It stays with the line, and it travels in a shared link.
    whileTyping(box, (m) => { sound.stop(); actor.set('bulbul', m || 'still', 'The bulbul, listening'); paint(m && m !== 'still' ? m : null); }); box.addEventListener('input', () => { sound.stop(); given = ''; });
    $('#co').onclick = x.coach; const go = () => { const line = box.value.trim(); if (!line) return box.focus(); box.blur(); return other ? translate(line) : speak(line, given || tongueOf(line, x.lang())); };
    $('#sy').onsubmit = (e) => { e.preventDefault(); go(); }; $$('[data-hint]').forEach((b) => { b.onclick = () => { box.value = words(b.dataset.hint); given = ''; go(); }; });
    const way = (o) => { other = o; $$('[data-way]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.way === '1') === o)); $('#tos').hidden = !o; turn++; busy = ''; sound.stop(); $('#out').innerHTML = ''; }; $$('[data-way]').forEach((b) => { b.onclick = () => { way(b.dataset.way === '1'); if (box.value.trim() && !other) go(); }; });
    $$('[data-to]').forEach((b) => { b.onclick = () => { to = b.dataset.to; $$('[data-to]').forEach((o) => o.setAttribute('aria-pressed', o === b)); if (box.value.trim()) go(); }; });
    const care = (n) => { $('#out').innerHTML = `<div class="line it care"><p>${linkNumbers(two('n_' + n))}</p></div>`; actor.set('bulbul', 'still'); paint(null); }, start = (text2) => { sound.stop(); $('.msg')?.remove(); $('#out').innerHTML = '<div class="spoken"><p class="wait"></p></div>'; $('#out').scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' }); return waiting($('#out .wait'), text2, words('wtL')); };

    /** First only the words. They can be changed, or left as they were typed, before anything is said. */
    async function translate(line) {
      const mine = ++turn, stop = start(words('agThink')); busy = ''; try {
        const r = await api('agent', { do: 'say', words: true, session, text: line, lang: to }); if (!alive() || mine !== turn) return; if (r.notice) return care(r.notice);
        $('#out').innerHTML = `<div class="spoken"><label for="syw"><b>${t('syW1')}</b></label><textarea id="syw" maxlength="300" rows="3">${esc(r.text)}</textarea><button class="go" id="sya">${t('syB')}</button><button class="quiet" id="syo">${t('syW2')}</button></div>`; const lang2 = to;
        $('#sya').onclick = () => { const v = $('#syw').value.trim(); if (v) speak(v, lang2); }; $('#syo').onclick = () => { way(false); go(); }; $('#out').scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' });
      } catch (e) { if (alive() && mine === turn) { $('#out').innerHTML = ''; fail(e); } } finally { stop(); }
    }
    /** One line, once, with exactly these words. A newer tap wins over an older one that is still on its way. */
    async function speak(line, lang2, as = '') {
      if (as) want = as; else if (line !== asked) want = ''; const same = JSON.stringify([line, lang2, want]); if (busy === same) return; busy = same; const mine = ++turn; asked = line; const stop = start(words('agVoice')); // a second tap on the same thing asks for nothing new
      try {
        const r = await api('agent', { do: 'say', exact: true, session, text: line, lang: lang2, ...(want ? { feeling: want } : {}) }); if (mine === turn) busy = ''; if (!alive() || mine !== turn) return; if (r.notice) return care(r.notice);
        const buf = Uint8Array.from(atob(r.audio), (c) => c.charCodeAt(0)).buffer, env = x.envelope(buf), link = `${location.origin}/#say=${pack([line, lang2, r.feeling])}`;
        $('#out').innerHTML = `<div class="spoken"><div class="chosen still">${face(r.feeling)}<span><b>${feel(r.feeling)}</b></span></div><p class="big">${esc(r.text)}</p>${playBtn('v', words('again'))}<a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${words('syW')} ${link}`)}">${t('tcW')}</a><div class="film" id="fm"></div>
          <h3>${t('syM')}</h3><div class="faces" role="group" aria-label="${t('syM')}">${FEELINGS.map((e) => `<button data-e="${e}" aria-pressed="${e === r.feeling}">${face(e)}${feel2(e)}</button>`).join('')}</div>${other ? '' : `<button class="quiet" id="syn">${t('syX2')}</button>`}</div>`;
        const act = () => { actor.set('bulbul', r.feeling, `The AI voice, sounding ${r.feeling}`); paint(r.feeling); }; act(); if (r.feeling === 'happy') burst(COLOURS.happy);
        player($('#v'), { url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })), env }, act)(); $$('#out [data-e]').forEach((b) => { b.onclick = () => speak(line, lang2, b.dataset.e); }); if ($('#syn')) $('#syn').onclick = () => { way(true); $('#tos').scrollIntoView({ block: 'center', behavior: x.calm() ? 'auto' : 'smooth' }); };
        if (actor.stage && window.MediaRecorder) film(buf, env, r, link); $('#out').scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' });
      } catch (e) { if (mine === turn) busy = ''; if (!alive() || mine !== turn) return; $('#out').innerHTML = ''; actor.set('bulbul', 'still'); fail(e); } finally { stop(); }
    }
    /** The same line as a short, tall video of the bird. It is made on the phone and not uploaded. */
    function film(buf, env, r, link) {
      const d = $('#fm'); d.innerHTML = `<button class="quiet">${t('agVideo')}</button>`;
      $('button', d).onclick = async () => {
        sound.stop(); d.innerHTML = `<p role="status">${t('agFilm')}</p><progress max="1" value="0"></progress>`; const gone = () => !alive() || !d.isConnected;
        try {
          const { makeClip } = await import('/film.js'); actor.filming = true; const file = await makeClip({ wav: buf, env, text: r.text, agent: '', feeling: r.feeling, title: 'Bulbul vs Bharat', colour: COLOURS[r.feeling], on: (v) => { const b = $('progress', d); if (b) b.value = v; }, stop: gone }); if (gone()) return; const url = URL.createObjectURL(file);
          d.innerHTML = `<video controls playsinline src="${url}"></video><button class="go">${t('share')}</button><a class="quiet" download="${file.name}" href="${url}">${t('agSave')}</a>`;
          $('.go', d).onclick = () => (navigator.canShare?.({ files: [file] }) ? x.share(words('syW'), link, file) : $('a', d).click());
        } catch (e) { if (!gone()) d.innerHTML = `<p role="status">${esc(e.message)}</p>`; } finally { actor.filming = false; }
      };
    }
    if (now) speak(text.trim(), given || tongueOf(text, x.lang()), want); else if (matchMedia('(hover: hover)').matches) box.focus({ preventScroll: true });
  }
  /** Opens a line that a friend sent: #say=... The line waits for a tap, so opening a link costs nothing. */
  function fromLink(hash) {
    if (hash === '#say') return () => screen(); if (!hash.startsWith('#say=')) return null;
    try { const [line, to, how] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(5).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); if (typeof line === 'string' && line.trim()) return () => screen(line.slice(0, 300), false, Object.hasOwn(LANGUAGES, to || '') ? to : '', how); } catch { /* a broken link opens an empty screen */ }
    return () => screen();
  }
  return { screen, card, openCard, fromLink };
}
