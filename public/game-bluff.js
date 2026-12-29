// Bluff Master: Bulbul says three things about the world with the same voice. Two are true and one is a bluff. Catch it.
import { birdie, confetti, fixed, heard, kick, mood, shuffle, stage } from '/flat.js';
import { BLUFF, lineLang } from '/play-lines.js';
export default function bluff(k) {
  const base = { tenglish: 'te', hinglish: 'hi' }[k.lang()] || k.lang(), lang = lineLang(BLUFF, base), all = BLUFF[lang], order = shuffle(all.map((_, i) => i), k.rand), d = stage(k, 'bluff', `<p class="lvl" id="bl"></p>${birdie('still')}<h2>${k.t('h5q')}</h2><div class="claims" id="bc" lang="${lang}"></div><div id="bw" aria-live="polite"></div>`), $ = (q) => d.querySelector(q), bird = $('.birdie'); let n = 0, open = false, talking = false, turn = 0;
  async function next() {
    if (!k.alive()) return; if (n >= order.length) { confetti(); mood(bird, 'happy', 'dance'); await k.wait(1600); return k.end(); } const set = order[n++], mine = ++turn, mixed = shuffle([0, 1, 2], k.rand); $('#bl').textContent = k.words('lvl').replace('{n}', `${n} / ${order.length}`); $('#bw').innerHTML = ''; $('#bc').innerHTML = mixed.map((j, i) => `<button data-j="${j}"><i>${i + 1}</i>${k.esc(all[set][j])}</button>`).join(''); kick($('#bc'), 'rise'); mood(bird, 'still');
    d.querySelectorAll('[data-j]').forEach((b) => { b.onclick = () => pick(b, set); }); open = true; talking = true; const voices = mixed.map((j) => fixed(k, `${lang}.b.${set}.${j}`));
    for (let i = 0; i < 3; i++) { const c = await Promise.race([voices[i], k.wait(5000).then(() => null)]); if (!k.alive() || mine !== turn || !open) return; const b = $('#bc').children[i]; b.classList.add('now'); mood(bird, 'happy', 'hop'); if (c) await heard(k, k.only(c)); else await k.wait(1500); b.classList.remove('now'); if (!k.alive() || mine !== turn || !open) return; await k.wait(220); } talking = false; mood(bird, 'still');
  }
  async function pick(b, set) {
    if (!open || k.held() || !k.alive()) return; open = false; k.hush(); const ok = b.dataset.j === '2'; d.querySelectorAll('[data-j]').forEach((o) => { o.disabled = true; o.classList.remove('now'); o.classList.toggle('lie', o.dataset.j === '2'); }); if (ok) { const p = talking ? 14 : 10; k.add(p); k.toast(`+${p}`, 'good'); k.FX.good(); mood(bird, 'happy', 'dance'); } else { b.classList.add('wrong'); k.FX.bad(); mood(bird, 'confused', 'shake'); }
    $('#bw').innerHTML = `<p class="why2">${k.esc(all[set][3])}</p><button class="go" id="bn">${k.t('qzNext')}</button>`; $('#bn').scrollIntoView({ block: 'nearest' }); $('#bn').onclick = async () => { $('#bn').disabled = true; if (!ok && !await k.miss()) return; next(); };
  }
  k.count(k.words('gmGo')).then(next);
}
