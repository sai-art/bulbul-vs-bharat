// Teach the Bulbul. Three tries without names, one pick, and then the answer. app.js passes in everything the screens share.
import { COLOURS, face } from '/cast.js';
import { LANGUAGES, UI } from '/languages.js';

const NAME = { plain: 'coP', asked: 'coA', bold: 'coD', none: 'tcO' }; // what each try was, shown only after the pick

export function teacher(x) {
  const { $, $$, esc, t, two, show, api, actor, paint, sound, player, session, fail, burst, playBtn, feel, picker, NAMES } = x;
  const words = (k) => UI[x.ui()][k]; let taught = []; // this visit: the feelings and what was picked
  const tag = (e) => `<div class="chosen still">${face(e)}<span><b>${feel(e)}</b>${x.ui() === 'en' ? '' : `<small>${NAMES[e]}</small>`}</span></div>`;
  const dots = (step, of) => `<div class="dots" role="img" aria-label="${step} / ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i === step - 1 ? 'now' : ''}" ${i < step - 1 ? `style="background:${COLOURS[taught[taught.length - (step - 1 - i)]?.feeling] || 'var(--ink)'}"` : ''}></i>`).join('')}</div>`;
  const start = () => { taught = []; return next(); };

  async function next() {
    x.nav('teach'); x.view(start); show(`<p>${t('loading')}</p>`); actor.set('bulbul', 'confused', 'The bulbul is waiting for its lesson'); paint(null);
    const here = x.screen(); let r, clips;
    try { r = await api('round?' + new URLSearchParams({ teach: 1, lang: x.lang(), session })); if (!r.done) clips = await Promise.all(r.tries.map((id) => sound.load(id))); }
    catch (e) { if (here !== x.screen()) return; fail(e, next); other(); return; }
    if (here !== x.screen()) return;
    if (r.done) return finish();
    show(`${dots(r.step, r.of)}<h2 class="q">${two('coQ')}</h2>${tag(r.feeling)}<p class="say small-say">${esc(r.text)}</p>${r.roman ? `<p class="note">${esc(r.roman)}</p>` : ''}
      <ol class="tries">${clips.map((_, i) => `<li><b aria-hidden="true">${i + 1}</b>${playBtn('t' + i, `${words('listen')}: ${i + 1}`)}</li>`).join('')}</ol>
      <p class="note" id="hint">${t('tcM')}</p><div class="choose" role="group" aria-label="${t('coQ')}">${[0, 1, 2].map((i) => `<button data-pick-try="${i}" disabled aria-label="${t('coB')}: ${i + 1}">${i + 1}</button>`).join('')}<button data-pick-try="-1" disabled class="no">${t('tcO')}</button></div>`);
    document.body.classList.add('lesson'); actor.set('bulbul', r.feeling, `The bulbul acting ${NAMES[r.feeling].toLowerCase()}`); paint(r.feeling); $('#main').focus({ preventScroll: true });
    const played = new Set(), now = x.screen(), all = () => $$('[data-pick-try]');
    clips.forEach((c, i) => player($('#t' + i), c, () => { actor.set('bulbul', r.feeling); played.add(i); $$('.tries li')[i].classList.add('heard'); if (played.size === clips.length) { all().forEach((b) => { b.disabled = false; }); $('#hint').hidden = true; } }));
    all().forEach((b) => { b.onclick = async () => {
      sound.stop(); navigator.vibrate?.(10); $('.msg')?.remove(); all().forEach((o) => { o.disabled = true; }); const index = Number(b.dataset.pickTry);
      try { const out = await api('vote', { teach: index, id: r.id, session }); if (now === x.screen()) reveal(r, clips, index, out); }
      catch (e) { if (now !== x.screen()) return; all().forEach((o) => { o.disabled = false; }); fail(e); }
    }; });
  }

  function reveal(r, clips, index, out) {
    taught.push({ feeling: r.feeling, kind: out.kind }); const last = r.step >= r.of, p = out.picks, rows = out.tries.map((k, i) => ({ ...k, i })).sort((a, b) => (b.i === index) - (a.i === index) || Object.keys(NAME).indexOf(a.kind) - Object.keys(NAME).indexOf(b.kind));
    const bar = (kind) => (p.n > 1 ? `<div class="crowd"><i style="width:${(100 * p[kind]) / p.n}%"></i><span>${p[kind]} / ${p.n}</span></div>` : '');
    show(`${dots(r.step, r.of)}<h1>${t(index < 0 ? 'tcZ' : 'tcR')}</h1>${tag(r.feeling)}${p.n > 1 ? `<h3>${t('tcP')}</h3>` : ''}
      <ul class="recipe">${rows.map((k) => `<li class="${k.i === index ? 'best' : ''}"><b>${t(NAME[k.kind])}</b>${playBtn('r' + k.i, words(NAME[k.kind]))}${bar(k.kind)}${k.words === false ? `<p><span class="no">✗ ${t('coZ')}</span></p>` : ''}</li>`).join('')}${p.none ? `<li class="${index < 0 ? 'best' : ''}"><b>${t('tcO')}</b>${bar('none')}</li>` : ''}</ul>
      <button class="go stay" id="n">${t(last ? 'ok' : 'tcV')}</button>`);
    document.body.classList.add('lesson'); actor.set('bulbul', index < 0 ? 'confused' : r.feeling, 'The bulbul is learning'); paint(r.feeling); if (index >= 0) burst(COLOURS[r.feeling]); $('#main').focus({ preventScroll: true });
    rows.forEach((k) => player($('#r' + k.i), clips[k.i], () => actor.set('bulbul', r.feeling))); $('#n').onclick = next; if (index >= 0) $('#r' + index).click(); // it says the line the way it was taught
  }

  function finish() {
    const link = `${location.origin}/#teach=${x.lang()}`;
    show(`<h1>${t('tcD')}</h1>${taught.length ? `<ul class="answer slim">${taught.map((k) => `<li>${face(k.feeling)}<span><b>${feel(k.feeling)}</b><small>${t(NAME[k.kind])}</small></span></li>`).join('')}</ul>` : ''}<p>${t('tcE')}</p>
      <a class="go wa linkgo" id="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${words('tcS')} ${link}`)}">${t('tcW')}</a><button class="quiet" id="book">${t('tcB')}</button><button class="quiet" id="game">${t('tcG')}</button>`);
    actor.set('bulbul', 'happy', 'A happy bulbul bird'); paint('happy'); if (taught.length) burst(COLOURS.happy); $('#main').focus({ preventScroll: true });
    $('#book').onclick = () => x.results(x.lang()); $('#game').onclick = x.play; other();
  }
  /** Another language brings a new lesson. */
  function other() { $('#main').insertAdjacentHTML('beforeend', picker()); $('#lang').value = x.lang(); $('#lang').onchange = (e) => { x.setLang(e.target.value); start(); }; }
  /** Opens a link that was sent to a friend: #teach=te */
  function fromLink(hash) { const m = /^#teach(?:=([a-z]+))?$/.exec(hash || ''); if (!m) return null; return () => { if (m[1] && Object.hasOwn(LANGUAGES, m[1])) x.setLang(m[1]); return start(); }; }
  return { start, fromLink };
}
