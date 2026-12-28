// Say it with feeling. You type any line, in any language, and pick the language to hear. Prism reads the feeling, Mayura carries
// the line across, and Bulbul says it. The bird already reacts while you type. app.js passes in everything the screens share.
import { COLOURS, face } from '/cast.js';
import { FEELINGS, LANGUAGES, UI } from '/languages.js';
import { whileTyping } from '/react.js';

export function sayIt(x) {
  const { $, $$, esc, t, show, api, actor, paint, sound, player, playBtn, session, fail, burst, feel, feel2, linkNumbers, two } = x, words = (k) => UI[x.ui()][k];
  const hints = () => `<div class="hints">${['sy1', 'sy2', 'sy3'].map((k) => `<button type="button" data-hint="${k}">${t(k)}</button>`).join('')}</div>`;
  const form = () => `<form class="sayit" id="sy"><input id="syt" maxlength="120" autocomplete="off" enterkeyhint="go" placeholder="${t('syP')}" aria-label="${t('syP')}"><button>${t('syB')}</button></form>`;
  const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  /** The card on the first screen. It opens the full screen with the line already typed. */
  const card = () => `<section class="saycard"><h2>${t('syT')}</h2><p>${t('syL')}</p>${form()}${hints()}</section>`;
  const openCard = () => { $('#sy').onsubmit = (e) => { e.preventDefault(); const v = $('#syt').value.trim(); screen(v, !!v); }; $$('[data-hint]').forEach((b) => { b.onclick = () => screen(words(b.dataset.hint), true); }); };

  function screen(text = '', now = false, to = x.lang(), feeling = '') {
    x.nav('say'); x.view(() => screen($('#syt')?.value || text, false, x.lang()), 'say');
    show(`<h1>${t('syT')}</h1><p class="lead">${t('syL')}</p>${form()}${hints()}<h3>${t('syI')}</h3><div class="tongues" role="group" aria-label="${t('syI')}">${Object.entries(LANGUAGES).sort((a, b) => (b[0] === to) - (a[0] === to)).map(([k, v]) => `<button data-to="${k}" aria-pressed="${k === to}" aria-label="${v.english}">${v.name}</button>`).join('')}</div>
      <div id="out" aria-live="polite"></div><button class="quiet" id="co">${t('coT')}</button><p class="note small">${t('agNote')}</p>`);
    document.body.classList.add('talking'); actor.set('bulbul', 'still', 'The bulbul, listening'); paint(null);
    const here = x.screen(), box = $('#syt'), alive = () => here === x.screen(); let turn = 0, want = FEELINGS.includes(feeling) ? feeling : '', asked = want ? text.trim() : '', busy = ''; box.value = text; // want: the feeling someone chose. It stays with the line when the language changes, and it travels in a shared link.
    whileTyping(box, (m) => { sound.stop(); actor.set('bulbul', m || 'still', 'The bulbul, listening'); paint(m && m !== 'still' ? m : null); }); box.addEventListener('input', () => sound.stop());
    $('#sy').onsubmit = (e) => { e.preventDefault(); go(); }; $('#co').onclick = x.coach;
    $$('[data-hint]').forEach((b) => { b.onclick = () => { box.value = words(b.dataset.hint); go(); }; });
    $$('[data-to]').forEach((b) => { b.onclick = () => { to = b.dataset.to; $$('[data-to]').forEach((o) => o.setAttribute('aria-pressed', o === b)); if (box.value.trim()) go(); }; });

    /** One line, once. A newer tap wins over an older one that is still on its way. */
    async function go(as = '') {
      const line = box.value.trim(); if (!line) return box.focus(); if (as) want = as; else if (line !== asked) want = ''; const same = JSON.stringify([line, to, want]); if (busy === same) return; busy = same; const mine = ++turn; asked = line; box.blur(); // a second tap on the same thing asks for nothing new sound.stop(); $('.msg')?.remove();
      $('#out').innerHTML = `<div class="spoken"><p class="wait">${t('agVoice')}</p></div>`; $('#out').scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' });
      try {
        const r = await api('agent', { do: 'say', session, text: line, lang: to, ...(want ? { feeling: want } : {}) }); if (mine === turn) busy = ''; if (!alive() || mine !== turn) return;
        if (r.notice) { $('#out').innerHTML = `<div class="line it care"><p>${linkNumbers(two('n_' + r.notice))}</p></div>`; actor.set('bulbul', 'still'); paint(null); return; }
        const buf = Uint8Array.from(atob(r.audio), (c) => c.charCodeAt(0)).buffer, env = x.envelope(buf), link = `${location.origin}/#say=${pack([line, to, r.feeling])}`;
        $('#out').innerHTML = `<div class="spoken"><div class="chosen still">${face(r.feeling)}<span><b>${feel(r.feeling)}</b></span></div><p class="big">${esc(r.text)}</p>${playBtn('v', words('again'))}<a class="go wa linkgo" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${words('syW')} ${link}`)}">${t('tcW')}</a><div class="film" id="fm"></div>
          <h3>${t('syM')}</h3><div class="faces" role="group" aria-label="${t('syM')}">${FEELINGS.map((e) => `<button data-e="${e}" aria-pressed="${e === r.feeling}">${face(e)}${feel2(e)}</button>`).join('')}</div></div>`;
        const act = () => { actor.set('bulbul', r.feeling, `The AI voice, sounding ${r.feeling}`); paint(r.feeling); }; act(); if (r.feeling === 'happy') burst(COLOURS.happy);
        player($('#v'), { url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })), env }, act)(); $$('#out [data-e]').forEach((b) => { b.onclick = () => go(b.dataset.e); });
        if (actor.stage && window.MediaRecorder) film(buf, env, r, link); $('#out').scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' });
      } catch (e) { if (mine === turn) busy = ''; if (!alive() || mine !== turn) return; $('#out').innerHTML = ''; actor.set('bulbul', 'still'); fail(e); }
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
    if (now) go(want); else if (matchMedia('(hover: hover)').matches) box.focus({ preventScroll: true });
  }
  /** Opens a line that a friend sent: #say=... The line waits for a tap, so opening a link costs nothing. */
  function fromLink(hash) {
    if (hash === '#say') return () => screen(); if (!hash.startsWith('#say=')) return null;
    try { const [line, to, how] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(5).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); if (typeof line === 'string' && line.trim()) return () => screen(line.slice(0, 120), false, Object.hasOwn(LANGUAGES, to || '') ? to : x.lang(), how); } catch { /* a broken link opens an empty screen */ }
    return () => screen();
  }
  return { screen, card, openCard, fromLink };
}
