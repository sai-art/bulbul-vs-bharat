// Typing Terror: Bulbul says a funny line, and you type it before the time runs out. The lines get longer and the clock gets faster.
// They are in English letters in every language, so any keyboard can do it.
import { birdie, clock, confetti, fixed, kick, mood, shuffle, stage } from '/flat.js';
import { TYPING, lineLang } from '/play-lines.js';
const plain = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trimStart();
export default function typing(k) {
  const base = { tenglish: 'te', hinglish: 'hi' }[k.lang()] || k.lang(), lang = lineLang(TYPING, base), list = TYPING[lang], d = stage(k, 'typing', `<p class="lvl" id="tl"></p><div class="tbar"><i id="tb"></i></div><p class="phrase" id="ph" translate="no"></p><input id="ti" class="field" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="90" aria-label="${k.words('h3d')}">${birdie('still')}`), $ = (q) => d.querySelector(q), box = $('#ti'), bird = $('.birdie');
  let n = 0, want = '', timer = null, open = false, order = list.map((_, i) => i); box.disabled = true; box.onpaste = (e) => e.preventDefault(); box.ondrop = (e) => e.preventDefault();
  /** The letters that are right so far, then the ones that are left. */
  function draw() { const got = plain(box.value), line = want; let ok = 0; while (ok < got.length && got[ok] === plain(line)[ok]) ok++; let seen = 0, html = '', state = ''; for (const ch of line) { const counts = plain(ch) || (ch === ' ' ? ' ' : ''); const cls = counts && seen < ok ? 'ok' : counts && seen === ok && got.length > ok ? 'bad' : ''; if (cls !== state) { html += `${state ? '</b>' : ''}${cls ? `<b class="${cls}">` : ''}`; state = cls; } html += k.esc(ch); if (counts) seen++; } $('#ph').innerHTML = html + (state ? '</b>' : ''); return ok; }
  async function next() {
    if (!k.alive()) return; if (n && n % list.length === 0) order = shuffle(order, k.rand); const i = order[n % list.length], round = Math.floor(n / list.length); n++; want = list[i][0]; box.value = ''; box.disabled = false; $('#tl').textContent = k.words('lvl').replace('{n}', n); draw(); kick($('#ph'), 'rise'); mood(bird, 'still'); box.focus({ preventScroll: true });
    fixed(k, `${lang}.t.${i}`).then((c) => { if (c && k.alive() && open && want === list[i][0]) k.only(c, { rate: 1 + Math.min(.3, round * .1) }); }); const ms = (5 + want.length * Math.max(.17, .42 - n * .018)) * 1000; open = true; timer = clock(k, ms, (v) => { $('#tb').style.transform = `scaleX(${v})`; $('.tbar').classList.toggle('hot', v < .25); }, late);
  }
  async function late() { open = false; box.disabled = true; k.hush(); mood(bird, 'sad', 'shake'); k.sfx('bad', .4); k.toast(k.words('qzLate'), 'bad'); await k.wait(1000); if (await k.miss()) next(); }
  box.oninput = async () => { if (!open || k.held()) return; draw(); if (plain(box.value).trimEnd() !== plain(want).trimEnd()) return; open = false; const left = timer.stop(); box.disabled = true; const p = Math.round(want.length / 3) + Math.min(5, Math.floor(left / 1200)); k.add(p); k.toast(`+${p}`, 'good'); k.FX.good(); mood(bird, 'happy', 'dance'); if (n % 8 === 0) confetti(60); await k.wait(900); next(); };
  k.count(k.words('gmGo')).then(next);
}
