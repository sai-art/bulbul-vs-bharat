// The Acting Battle and the Feeling Coach. app.js passes in everything the screens share.
import { COLOURS, face, portrait } from '/cast.js';
import { FEELINGS, LANGUAGES, UI } from '/languages.js';
import { samples, steps, voice } from '/measure.js';

const KEYS = 24; // two octaves of a harmonium
const BLACK = [1, 3, 6, 8, 10];
/** A row of harmonium keys with the first few lit. */
const keys = (n, colour) => `<div class="keys" aria-hidden="true" style="--lit:${colour}">${Array.from({ length: KEYS }, (_, i) => `<i class="${BLACK.includes(i % 12) ? 'k' : ''}${i < Math.round(n) ? ' lit' : ''}" style="--i:${i}"></i>`).join('')}</div>`;
const num = (n) => String(Math.round(n * 10) / 10);

export function studio(x) {
  const { $, $$, esc, t, two, show, api, actor, paint, sound, player, session, fail, burst, share, recorder, playBtn, base64, box, feel, feel2, picker, NAMES } = x;
  const words = (k) => UI[x.ui()][k], tag = (e) => `<div class="chosen still">${face(e)}<span><b>${feel(e)}</b>${x.ui() === 'en' ? '' : `<small>${NAMES[e]}</small>`}</span></div>`;

  /** The two doors on the home page. */
  const tiles = () => `<button class="agent" data-open="battle" style="--tint:${COLOURS.happy}">${portrait('person', 'happy')}<span><b>${t('btT')}</b><small>${t('btL')}</small></span></button><button class="agent" data-open="coach" style="--tint:${COLOURS.confused}">${portrait('bulbul', 'confused', 'practice')}<span><b>${t('coT')}</b><small>${t('coL')}</small></span></button>`;
  const open = () => $$('[data-open]').forEach((b) => { b.onclick = b.dataset.open === 'battle' ? () => battle() : coach; });

  // ---- Acting Battle. Both recordings are measured on the phone, and go to the server only if the player puts them in the game.
  async function battle(rival) {
    x.nav('act'); x.view(() => battle(), 'battle'); show(`<p>${t('loading')}</p>`); actor.set('person', 'still'); paint(null);
    const here = x.screen(); let b;
    try { b = await api(`line?battle=1&lang=${x.lang()}${rival ? `&line=${encodeURIComponent(rival.line)}` : ''}`); }
    catch (e) { if (here !== x.screen()) return; fail(e); $('#main').insertAdjacentHTML('beforeend', picker()); $('#lang').value = x.lang(); $('#lang').onchange = (ev) => { x.setLang(ev.target.value); battle(); }; return; }
    if (here !== x.screen()) return;
    if (rival && rival.line !== b.id) rival = null; // that line is not in the battle, so the scores cannot be compared
    x.known(Object.values(b.clips)); const takes = {};
    const turn = (e) => {
      const last = e === 'sad';
      show(`${rival && !last ? `<p class="dare"><b>${num(rival.score)} ${t('btS')}</b> ${t('btF')}</p>` : ''}<div class="dots" role="img" aria-label="${last ? 2 : 1} / 2"><i ${last ? `style="background:${COLOURS.happy}"` : 'class="now"'}></i><i ${last ? 'class="now"' : ''}></i></div>
        ${last ? '' : `<h1>${t('btT')}</h1><p class="lead">${t('btL')}</p>`}<h2>${t('sayAs')}</h2>${tag(e)}<p class="say">${esc(b.text)}</p>${b.roman ? `<p class="note">${esc(b.roman)}</p>` : ''}
        <button class="go red" id="rec">${t('record')}</button><p class="note">${t('btP')}</p>${last ? '' : `<button class="quiet" id="other">${t('another')}</button>${picker()}`}`);
      actor.set('person', e, `A person looking ${NAMES[e].toLowerCase()}`); paint(e); $('#main').focus({ preventScroll: true });
      if (!last) { $('#other').onclick = () => battle(); $('#lang').value = x.lang(); $('#lang').onchange = (ev) => { x.setLang(ev.target.value); battle(); }; }
      recorder($('#rec'), (clip) => {
        const v = voice(samples(clip.wav)); if (!v.pitch) return fail(new Error(words('btQ')));
        takes[e] = { ...clip, pitch: v.pitch }; navigator.vibrate?.(20);
        return last ? result() : turn('sad');
      });
    };
    const result = () => {
      const you = steps(takes.happy.pitch, takes.sad.pitch), gap = you - b.ai, won = gap >= 0.5, even = Math.abs(gap) < 0.5;
      const row = (art, name, n, colour) => `<li>${art}<div><b>${name}</b>${keys(n, colour)}</div><strong>${num(n)}<small>${t('btS')}</small></strong></li>`;
      show(`<h1>${t(even ? 'btE' : won ? 'btW' : 'btX')}</h1><ul class="board">${row(portrait('person', 'happy'), t('btY'), you, COLOURS.happy)}${rival ? row(face('happy'), t('btO'), rival.score, COLOURS.angry) : ''}${row(portrait('bulbul', 'happy'), 'AI', b.ai, COLOURS.sad)}${b.actors === null ? '' : row(face('confused'), t('btA'), b.actors, COLOURS.confused)}</ul>
        <button class="go" id="dare">${t('share')}</button><p class="note">${t('btN')}</p>
        <div class="hearboth">${['happy', 'sad'].map((e) => `<h3>${feel(e)}</h3><div class="pairs"><div><small>${t('btY')}</small>${playBtn('you-' + e, `${words('btY')}, ${NAMES[e]}`)}</div><div><small>AI</small>${playBtn('ai-' + e, `AI, ${NAMES[e]}`)}</div></div>`).join('')}</div>
        <section class="whybox"><h3>${t('btG')}</h3><p class="note">${t('then')}</p><label class="check"><input type="checkbox" id="adult"><span>${two('adult')}</span></label><label class="check"><input type="checkbox" id="consent"><span>${two('consent')}</span></label><button class="quiet" id="send" disabled>${t('btG')}</button></section>
        <button class="quiet" id="again">${t('more')}</button>${b.actors === null ? '' : '<p class="note">Trained actors: ten Bengali speakers in the open SUBESCO corpus, <a href="https://doi.org/10.5281/zenodo.4526477">CC BY 4.0</a>, each saying one line happy and sad.</p>'}`);
      actor.set(won || even ? 'person' : 'bulbul', 'happy', won ? 'A happy person' : 'A happy bulbul bird'); paint(won ? 'happy' : 'sad'); if (won) burst(COLOURS.happy);
      const at = x.screen(); $('#main').focus({ preventScroll: true });
      for (const e of ['happy', 'sad']) {
        player($('#you-' + e), takes[e], () => { actor.set('person', e); paint(e); });
        sound.load(b.clips[e]).then((c) => { if (at === x.screen()) player($('#ai-' + e), c, () => { actor.set('bulbul', e); paint(e); }); }).catch(() => { if (at === x.screen()) $('#ai-' + e).disabled = true; });
      }
      const link = `${location.origin}/#battle=${x.lang()}.${b.id}.${num(you)}`; let card = null; picture(you, b.ai).then((f) => { card = f; }).catch(() => { /* the text share still works */ });
      $('#dare').onclick = () => share(`${words('btT')}. ${words('btY')} ${num(you)}, AI ${num(b.ai)}. ${words('btF')}`, link, card);
      $('#again').onclick = () => battle();
      const send = $('#send'), ok = () => { send.disabled = !($('#adult').checked && $('#consent').checked); }; $('#adult').onchange = $('#consent').onchange = ok;
      send.onclick = async () => {
        send.disabled = true; send.innerHTML = t('checking'); $('.msg')?.remove(); const done = [];
        try {
          for (const e of ['happy', 'sad']) if (!takes[e].sent) { const out = await api('perform', { session, lineId: b.id, emotion: e, audio: await base64(takes[e].wav), adult: true, consent: true }); takes[e].sent = out; box.set('mine', [...box.get('mine', []), out]); }
          for (const e of ['happy', 'sad']) done.push(takes[e].sent); if (at === x.screen()) x.sent(done[0], done.map((d) => d.id));
        } catch (err) { if (at !== x.screen()) return; fail(err); send.innerHTML = t('btG'); ok(); }
      };
    };
    turn('happy');
  }
  /** A Story-sized picture of the result, drawn on the player's own phone. */
  async function picture(you, ai) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'), won = you >= ai;
    const pic = (svg, w, h) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)); });
    await document.fonts.load('800 100px Anek'); const font = (w, s) => { g.font = `${w} ${s}px Anek, system-ui, sans-serif`; };
    g.fillStyle = won ? COLOURS.happy : COLOURS.sad; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#16243b'; g.textAlign = 'center';
    font(800, 92); g.fillText(words('btT'), 540, 240, 980); font(600, 50); g.fillText('Happy and sad, in one voice', 540, 325, 980);
    g.drawImage(await pic(portrait('person', won ? 'happy' : 'confused'), 480, 535), 40, 420); g.drawImage(await pic(portrait('bulbul', won ? 'confused' : 'happy'), 480, 535), 560, 420);
    font(800, 230); g.fillText(num(you), 280, 1190, 460); g.fillText(num(ai), 800, 1190, 460); font(700, 60); g.fillText('My voice', 280, 1280); g.fillText('AI voice', 800, 1280);
    font(600, 50); g.fillText('steps between happy and sad', 540, 1380, 980); font(800, 84); g.fillText('Can you beat me?', 540, 1560); font(800, 54); g.fillText(location.host, 540, 1690);
    return new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'acting-battle.png', { type: 'image/png' });
  }
  /** Opens a friend's challenge: #battle=te.te-who.8.4 */
  function fromLink(hash) {
    const m = /^#battle=([a-z]+)\.([a-z0-9-]+)\.(\d+(?:\.\d)?)$/.exec(hash || ''); if (!m || !Object.hasOwn(LANGUAGES, m[1])) return null;
    return () => { x.setLang(m[1]); return battle({ line: m[2], score: Math.min(48, Number(m[3])) }); };
  }

  // ---- Feeling Coach
  function coach(typed = '', chosen = '') {
    if (typeof typed !== 'string') typed = '';
    x.nav('agents'); x.view(() => coach($('#cl')?.value || typed, chosen), 'coach');
    show(`<h1>${t('coT')}</h1><p class="lead">${t('coL')}</p><form id="form"><label for="cl">${t('coI')}</label><textarea class="field" id="cl" maxlength="120" minlength="3" rows="2" required>${esc(typed || words('coX'))}</textarea>
      <p class="lab" id="cf">${t('feeling')}</p><div class="faces" role="group" aria-labelledby="cf">${FEELINGS.map((e) => `<button type="button" data-e="${e}" aria-pressed="false">${face(e)}${feel2(e)}</button>`).join('')}</div><button class="go">${t('coM')}</button></form>${picker()}`);
    const pick = (e) => { chosen = e; $('.faces').classList.add('picked'); $$('[data-e]').forEach((o) => o.setAttribute('aria-pressed', o.dataset.e === e)); actor.set('bulbul', e, `A bulbul bird looking ${NAMES[e].toLowerCase()}`); paint(e); };
    $$('[data-e]').forEach((b) => { b.onclick = () => pick(b.dataset.e); }); pick(chosen || 'happy');
    $('#lang').value = x.lang(); $('#lang').onchange = (e) => { const own = $('#cl').value; const same = own === words('coX'); x.setLang(e.target.value); coach(same ? '' : own, chosen); };
    $('#form').onsubmit = (e) => { e.preventDefault(); make($('#cl').value.trim(), chosen); };
  }
  async function make(text, feeling) {
    show(`<h2>${t('coW')}</h2><p class="say">${esc(text)}</p>${tag(feeling)}<div class="practise" role="progressbar" aria-label="${t('coW')}"><i></i><i></i><i></i></div>`); paint(feeling);
    // While the voices are made, the bulbul tries the feeling on.
    const here = x.screen(); let i = 0; const pose = () => actor.set('bulbul', [feeling, 'confused'][i++ % 2], 'The bulbul is practising', 'practice'); pose(); const timer = x.calm() ? 0 : setInterval(() => (here === x.screen() ? pose() : clearInterval(timer)), 2200);
    let r; try { r = await api('agent', { do: 'coach', session, text, lang: x.lang(), feeling }); } catch (e) { clearInterval(timer); if (here !== x.screen()) return; coach(text, feeling); return fail(e); }
    clearInterval(timer); if (here !== x.screen()) return;
    if (r.notice) { show(`<div class="line it care"><p>${x.linkNumbers(two('n_' + r.notice))}</p></div><button class="go" id="back">${t('coR')}</button>`); actor.set('bulbul', 'still'); paint(null); $('#back').onclick = () => coach(); return; }
    choose(text, feeling, r.id, r.takes.map((b) => { const wav = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer; return { wav, url: URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })), env: x.envelope(wav) }; }));
  }
  /** Three voices without names. The answer comes only after the pick. */
  function choose(text, feeling, id, clips) {
    show(`<h2>${two('coQ')}</h2>${tag(feeling)}<p class="say small-say">${esc(text)}</p><ol class="takes">${clips.map((_, i) => `<li><b>${i + 1}</b>${playBtn('t' + i, `${i + 1}`)}<button class="quiet" data-take="${i}" disabled>${t('coB')}</button></li>`).join('')}</ol>`);
    actor.set('bulbul', feeling); $('#main').focus({ preventScroll: true }); const played = new Set(), here = x.screen();
    clips.forEach((c, i) => player($('#t' + i), c, () => { actor.set('bulbul', feeling); played.add(i); if (played.size === clips.length) $$('[data-take]').forEach((b) => { b.disabled = false; }); }));
    $$('[data-take]').forEach((b) => { b.onclick = async () => {
      sound.stop(); $('.msg')?.remove(); $$('[data-take]').forEach((o) => { o.disabled = true; });
      try { const r = await api('agent', { do: 'choose', session, id, index: Number(b.dataset.take) }); if (here === x.screen()) reveal(text, feeling, clips, Number(b.dataset.take), r); }
      catch (e) { if (here !== x.screen()) return; fail(e); $$('[data-take]').forEach((o) => { o.disabled = false; }); }
    }; });
  }
  function reveal(text, feeling, clips, mine, r) {
    const NAME = { plain: 'coP', asked: 'coA', bold: 'coD' }, order = r.takes.map((k, i) => ({ ...k, i })).sort((a, b) => (b.i === mine) - (a.i === mine) || Object.keys(NAME).indexOf(a.kind) - Object.keys(NAME).indexOf(b.kind)), total = Object.values(r.others).reduce((a, b) => a + b, 0);
    show(`<h2>${t('coY')}</h2><ul class="recipe">${order.map((k) => `<li class="${k.i === mine ? 'best' : ''}"><b>${t(NAME[k.kind])}</b>${playBtn('r' + k.i, words(NAME[k.kind]))}<p>${k.words === null ? '' : `<span class="${k.words ? 'yes' : 'no'}">${k.words ? '✓' : '✗'} ${t(k.words ? 'coK' : 'coZ')}</span>`}${k.kind === 'plain' || k.moved === null ? '' : `<span>↕ ${num(k.moved)} ${t('btS')}</span>`}</p></li>`).join('')}</ul>
      ${total >= 5 ? `<p class="note">${feel(feeling)}. ${Object.keys(NAME).map((k) => `${t(NAME[k])} ${r.others[k]}`).join(', ')}.</p>` : ''}
      <a class="go linkgo" id="save" download="my-voice.wav" href="${clips[mine].url}">${t('coS')}</a><button class="quiet" id="again">${t('coR')}</button><button class="quiet" id="toBattle">${t('btT')}</button>`);
    actor.set('bulbul', feeling); paint(feeling); burst(COLOURS[feeling]); $('#main').focus({ preventScroll: true });
    order.forEach((k) => player($('#r' + k.i), clips[k.i], () => actor.set('bulbul', feeling))); $('#again').onclick = () => coach('', feeling); $('#toBattle').onclick = () => battle();
  }
  return { tiles, open, battle, coach, fromLink };
}
