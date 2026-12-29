// Treasure Hunt: a chest is buried on an island. After each dig the voice tells how close it is: happy is very close, confused is
// getting close, sad is far. An angry voice warns of a snake. On the first islands a small face helps. Later only the voice does.
import { birdie, confetti, kick, mood, stage } from '/flat.js';
const PLANTS = ['🌴', '🌿', '🪨', '🌾', '🐚', '🌵'];
export default function hunt(k) {
  let level = 0, size = 4, chest = 0, snakes = [], digs = 0, busy = true, dug = new Set(), tries = 0;
  const d = stage(k, 'hunt', `<div class="sea"><p class="lvl" id="hl"></p><div class="isle" id="isle"></div><p class="digs" id="hd" aria-live="polite"></p>${birdie('still')}</div>`), $ = (q) => d.querySelector(q), bird = $('.birdie');
  const far = (a, b) => Math.max(Math.abs(a % size - b % size), Math.abs(Math.floor(a / size) - Math.floor(b / size))), cell = (i) => $(`[data-c="${i}"]`), digsText = () => { $('#hd').textContent = k.words('h1g').replace('{n}', digs); };
  function deal(next) {
    if (next) level++; size = level < 3 ? 4 : level < 6 ? 5 : 6; digs = size === 4 ? 7 : size === 5 ? 8 : 9; dug = new Set(); const all = size * size; chest = Math.floor(k.rand() * all); snakes = []; const many = level < 3 ? 0 : level < 6 ? 1 : 2; for (let n = 0; snakes.length < many && n < 200; n++) { const s = Math.floor(k.rand() * all); if (far(s, chest) > 1 && !snakes.includes(s)) snakes.push(s); }
    $('#hl').textContent = k.words('lvl').replace('{n}', level); $('#isle').style.setProperty('--n', size); $('#isle').innerHTML = Array.from({ length: all }, (_, i) => `<button data-c="${i}" aria-label="${Math.floor(i / size) + 1}-${i % size + 1}">${k.rand() < .3 ? `<i>${PLANTS[Math.floor(k.rand() * PLANTS.length)]}</i>` : ''}</button>`).join('');
    d.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => dig(Number(b.dataset.c)); }); digsText(); mood(bird, 'still'); kick($('#isle'), 'rise'); busy = false;
  }
  async function dig(i) {
    if (busy || !k.alive() || k.held() || dug.has(i)) return; dug.add(i); digs--; tries++; digsText(); const b = cell(i); b.classList.add('dug'); b.innerHTML = ''; k.sfx('step1', .5, .8); navigator.vibrate?.(10);
    if (i === chest) { busy = true; b.innerHTML = '<i class="chest">💎</i>'; const n = 10 + digs * 2; k.add(n); k.toast(`+${n}`, 'good'); k.sfx('great', .5); mood(bird, 'happy', 'dance'); if (level % 3 === 0) confetti(50); await k.wait(1500); if (k.alive()) deal(true); return; }
    if (snakes.includes(i)) { busy = true; b.innerHTML = '<i class="snake">🐍</i>'; mood(bird, 'fear', 'shake'); k.sfx('bad', .5); k.toast(k.words('gmCaught'), 'bad'); await k.wait(900); if (await k.miss()) deal(false); return; }
    const by = snakes.some((s) => far(s, i) === 1), n = far(i, chest), e = by ? 'angry' : n === 1 ? 'happy' : n === 2 ? 'confused' : 'sad', c = k.any(k.voices[e] || []); k.only(c); mood(bird, 'still', 'hop'); if (level < 3 || !c) b.innerHTML = k.face(e);
    if (digs <= 0) { busy = true; await k.wait(1400); if (!k.alive()) return; cell(chest).innerHTML = '<i class="chest">💎</i>'; cell(chest).classList.add('dug'); mood(bird, 'sad'); await k.wait(1100); if (await k.miss()) deal(false); }
  }
  k.count(k.words('gmGo')).then(() => k.alive() && deal(true));
}
