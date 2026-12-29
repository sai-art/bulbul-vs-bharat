// Take a Break: one or two quiet minutes for grown-ups and teams. It runs on the phone alone. Nothing is asked, sent, counted by
// person or kept, and an employer sees nothing. The words are always on the screen, so it works without sound too.

import { birdie } from '/flat.js';

const KINDS = [['M', '🤝'], ['C', '📞'], ['F', '🎯'], ['E', '🌇']], IN = 4000, OUT = 6000;
export function takeBreak(x) {
  const { $, $$, t, show } = x, audio = x.sound.extra(); let timers = [];
  const hush = () => { timers.forEach(clearTimeout); timers = []; audio.pause(); }, say = (k) => { x.sound.stop(); audio.src = `/api/audio?zone=${x.ui()}.${k}`; audio.play().catch(() => { /* the words are on the screen */ }); };
  const card = (cls = '') => `<button class="zonecard rest ${cls}" data-zone="break"><i aria-hidden="true">🌿</i><span><b>${t('rsT')}</b><small>${t('rsL')}</small></span></button>`;
  function start() {
    hush(); x.nav(''); x.view(start, 'break'); show(`<div class="factory restzone"><h1>${t('rsT')}</h1><p class="lead">${t('rsL')}</p><button class="go" id="br">${t('rsB')}</button><div class="ages rests">${KINDS.map(([k, i]) => `<button data-rest="${k}"><i aria-hidden="true">${i}</i>${t('rs' + k)}</button>`).join('')}</div><p class="note">${t('rsN')}</p></div>`, false);
    $('#br').onclick = () => breathe(start, 5); $$('[data-rest]').forEach((b) => { b.onclick = () => walk(b.dataset.rest); });
  }
  const page = (html) => { show(`<div class="factory restzone calm">${html}</div>`, false); if ($('#bk')) $('#bk').onclick = start; };
  /** Four seconds in, six seconds out. The circle and the words lead. The voice speaks only in the first two breaths. */
  function breathe(after, rounds) {
    hush(); x.view(start, 'breathe'); page(`<button class="link back" id="bk">← ${t('rsT')}</button><div class="breath" id="bc">${birdie('still')}<b id="bw" aria-live="polite">${t('rsB')}</b></div><p class="note" id="bn"></p><button class="quiet" id="bs">${t('qzNext')}</button>`); const here = x.screen(), live = () => here === x.screen(); $('#bs').onclick = () => finish(); let n = 0;
    const finish = () => { if (live()) { hush(); done(after); } }, step = () => { if (!live()) return hush(); if (n >= rounds) return finish(); const c = $('#bc'); n++; $('#bn').textContent = `${n} / ${rounds}`; c.className = 'breath in'; $('#bw').innerHTML = t('rsIn'); if (n < 3) say('rsIn'); timers.push(setTimeout(() => { if (!live()) return hush(); c.className = 'breath out'; $('#bw').innerHTML = t('rsOut'); if (n < 3) say('rsOut'); }, IN), setTimeout(step, IN + OUT)); }; timers.push(setTimeout(step, 1200));
  }
  /** Three short thoughts, at your own speed. */
  function walk(kind, i = 1) {
    hush(); x.view(start, 'reset'); page(`<button class="link back" id="bk">← ${t('rsT')}</button><p class="step">${t('rs' + kind)}</p><h1 class="thought">${t(`rs${kind}${i}`)}</h1><span class="minidots" role="img" aria-label="${i} / 3">${[1, 2, 3].map((k) => `<i class="${k <= i ? 'yes' : ''}"></i>`).join('')}</span><button class="go" id="nx">${t('qzNext')}</button>`); say(`rs${kind}${i}`); $('#nx').onclick = () => (i < 3 ? walk(kind, i + 1) : done(start)); $('#nx').focus({ preventScroll: true });
  }
  function done() { page(`<div class="podium"><i class="leaf" aria-hidden="true">🌿</i><h1>${t('rsOk')}</h1></div><button class="go" id="ok">${t('rsT')}</button><p class="note">${t('rsN')}</p>`); say('rsOk'); $('#ok').onclick = start; }
  return { start, card, leave: hush, fromLink: (h) => (h === '#break' ? start : null) };
}
