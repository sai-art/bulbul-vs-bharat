// Odd One Out: a few birds speak, one after another. All but one have the same feeling. Find the one that is different.
// First the feelings are far apart, such as happy and angry. Later they are close, such as sad and scared, and there are more birds.
import { birdie, confetti, heard, kick, mood, shuffle, stage } from '/flat.js';
const FAR = [['happy', 'angry'], ['happy', 'sad'], ['angry', 'sad'], ['happy', 'fear'], ['angry', 'fear'], ['sad', 'fear'], ['confused', 'fear'], ['confused', 'sad']], INK = ['#cfe3ff', '#ffe9a3', '#cdeed6', '#ffd2c4', '#e2d6ff'];
export default function odd(k) {
  const pairs = FAR.filter((p) => p.every((e) => k.voices[e]?.length)), d = stage(k, 'odd', `<p class="lvl" id="ol"></p><h2>${k.t('p1q')}</h2><div class="brood" id="of"></div>`), $ = (q) => d.querySelector(q); let n = 0, open = false, turn = 0, spare = [];
  if (!pairs.length) return k.end();
  async function next() {
    if (!k.alive()) return; n++; const mine = ++turn, level = 1 + Math.floor((n - 1) / 3), many = Math.min(5, 2 + level), at = Math.min(pairs.length - 1, Math.floor(k.rand() * Math.min(pairs.length, level + 1))), pair = k.rand() < .5 ? pairs[at] : [...pairs[at]].reverse(), lone = Math.floor(k.rand() * many), used = new Set(), clips = Array.from({ length: many }, (_, i) => { const list = k.voices[pair[i === lone ? 0 : 1]], fresh = list.filter((c) => !used.has(c)), c = k.any(fresh.length ? fresh : list); used.add(c); return c; }); spare = Array(many).fill(1);
    $('#ol').textContent = k.words('lvl').replace('{n}', level); $('#of').innerHTML = clips.map((_, i) => `<div class="one" style="--c:${INK[i]}"><button data-o="${i}" aria-label="${i + 1}">${birdie('still')}<b>${i + 1}</b></button><button class="ear" data-r="${i}" aria-label="${k.words('again')} ${i + 1}">↻</button></div>`).join(''); kick($('#of'), 'rise'); const birds = [...d.querySelectorAll('.one')];
    const say = async (i) => { const b = birds[i].querySelector('.birdie'); birds.forEach((o) => o.classList.remove('now')); birds[i].classList.add('now'); mood(b, 'still', 'hop'); await heard(k, k.only(clips[i])); birds[i].classList.remove('now'); };
    d.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { const i = Number(b.dataset.r); if (!open || !spare[i] || k.held()) return; spare[i]--; b.disabled = true; say(i); }; }); d.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => pick(Number(b.dataset.o)); });
    open = false; for (let i = 0; i < many; i++) { await say(i); if (!k.alive() || mine !== turn) return; await k.wait(230); } open = true; k.toast('?');
    async function pick(i) {
      if (!open || k.held() || !k.alive()) return; open = false; k.hush(); const ok = i === lone; birds.forEach((o, j) => { mood(o.querySelector('.birdie'), pair[j === lone ? 0 : 1], j === lone ? 'dance' : ''); o.classList.toggle('right', j === lone); }); if (!ok) birds[i].classList.add('wrong'); k.cue(pair[0], ok);
      if (ok) { const p = 8 + level * 2; k.add(p); k.toast(`+${p}`, 'good'); k.FX.good(); if (n % 6 === 0) confetti(50); await k.wait(1500); } else { k.FX.bad(); await k.wait(1900); if (!await k.miss()) return; } next();
    }
  }
  k.count(k.words('gmGo')).then(next);
}
