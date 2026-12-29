// What Made That Sound? Twenty everyday sounds, eight of them real recordings and twelve made on the spot. Pick what made it.
// The rounds get harder: fewer listens, more choices, and later the sound plays faster or slower.
import { birdie, confetti, kick, mood, shuffle, stage } from '/flat.js';
import { NOISES } from '/noises.js';
import { SOUNDS } from '/play-lines.js';
export default function sound(k) {
  const base = { tenglish: 2, hinglish: 1, hi: 1, te: 2 }[k.lang()] || 0, name = (id) => SOUNDS[id][1 + base], ids = Object.keys(SOUNDS), d = stage(k, 'sounds', `<p class="lvl" id="sl"></p><button class="orb big" id="so" aria-label="${k.words('again')}">${birdie('confused')}</button><div class="spick" id="sp"></div>`), $ = (q) => d.querySelector(q), orb = $('#so'); let n = 0, bag = [], id = '', listens = 0, open = false, until = 0;
  const level = () => 1 + Math.floor((n - 1) / 4), rate = () => (level() < 4 ? 1 : k.dice(`rate${n}`)() < .5 ? .72 : 1.4);
  async function play() { if (!open || k.held() || performance.now() < until) return; if (listens >= (level() < 3 ? 3 : 2)) return kick(orb, 'shake'); listens++; if (SOUNDS[id][4] === 'fx') k.sfx(id, 1, rate()); else k.noise(NOISES[id], rate()).catch((e) => console.warn(e.message)); until = performance.now() + 900; kick(orb, 'ring'); orb.classList.toggle('spent', listens >= (level() < 3 ? 3 : 2)); }
  async function next() {
    if (!k.alive()) return; n++; if (!bag.length) bag = shuffle(ids, k.rand); id = bag.pop(); listens = 0; until = 0; const many = level() < 3 ? 4 : 6, options = shuffle([id, ...shuffle(ids.filter((v) => v !== id), k.rand).slice(0, many - 1)], k.rand); $('#sl').textContent = k.words('lvl').replace('{n}', level()); $('#sp').innerHTML = options.map((o) => `<button data-s="${o}"><i aria-hidden="true">${SOUNDS[o][0]}</i>${k.esc(name(o))}</button>`).join(''); kick($('#sp'), 'rise'); mood(orb, 'confused'); orb.classList.remove('spent');
    d.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => pick(b); }); open = true; await k.wait(250); play();
  }
  async function pick(b) {
    if (!open || k.held() || !k.alive() || !listens) return; open = false; const ok = b.dataset.s === id; d.querySelectorAll('[data-s]').forEach((o) => { o.disabled = true; o.classList.toggle('right', o.dataset.s === id); }); if (!ok) b.classList.add('wrong');
    if (ok) { const p = 12 - listens * 2; k.add(p); k.toast(`+${p}`, 'good'); k.FX.good(); mood(orb, 'happy', 'dance'); if (n % 8 === 0) confetti(50); await k.wait(1000); } else { mood(orb, 'sad', 'shake'); k.FX.bad(); await k.wait(1300); if (!await k.miss()) return; } next();
  }
  orb.onclick = play; k.count(k.words('gmGo')).then(next);
}
