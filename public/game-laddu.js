// Who Took the Laddu?: every bird says the same sentence. The words cannot help you. One of them is scared.
import { T, World, Being, ball, box, ease, group, mat, mesh, tree } from '/world.js';

const COATS = [0x7a5642, 0xc4503a, 0x3f86c9, 0x4c8c6b, 0x8d5bb5];
export default function laddu(k) {
  const w = new World(k.canvas, { sky: 0xffe3c2, ground: 0xf0c987, fov: 40, grass: 0, hills: false, sun: null }), s = w.scene, gold = mat(0xf2a93b, { roughness: .85 });
  const plate = group(mesh(new T.CylinderGeometry(.95, .7, .1, 40), 0xe9eef4, 0, .82, 0), mesh(new T.CylinderGeometry(.1, .1, .75, 12), 0xb6763c, 0, .4, 0), mesh(new T.CylinderGeometry(.6, .66, .08, 30), 0xb6763c, 0, .04, 0), ...[[-.4, 0], [.4, 0], [0, .34], [0, -.34], [-.2, 0, 1], [.2, 0, 1]].map(([x, z, up]) => ball(.23, gold, x, up ? 1.36 : 1.04, z))); plate.position.set(0, 0, 1.5); plate.scale.set(.62, .42, .62); s.add(plate);
  s.add(box(16, 5, .3, 0xe98a5b, 0, 2.5, -2.8, .02), box(16, 1.1, .34, 0xc9683d, 0, .55, -2.76, .02)); for (let i = -2; i <= 2; i++) s.add(group(box(1.5, 2, .1, 0xfff3d6, i * 3, 3, -2.6), box(1.3, 1.8, .12, 0x9ad4ee, i * 3, 3, -2.58)));
  let all = [], round = 0, thief = 0, busy = true, talk = null, replay = 1, cutaway = 0; const row = document.createElement('div'); row.className = 'suspects'; k.pad.append(row); const again = document.createElement('button'); again.className = 'quiet'; again.textContent = k.words('gmAgain'); again.hidden = true; k.pad.append(again);
  // Each set is one sentence in every voice. A round uses one sentence for all, and the next round uses another.
  const sets = [0, 1, 2].map((i) => ({ calm: ['calm', 'glad', 'cross', 'low'].map((x) => k.lines[`${x}.${i}`]).filter(Boolean), afraid: ['scared', 'scared2'].map((x) => k.lines[`${x}.${i}`]).filter(Boolean) })).filter((x) => x.calm.length > 1 && x.afraid.length), start = Math.floor(Math.random() * sets.length);
  async function deal() {
    round++; const { calm: innocents, afraid: guilty } = sets[(start + round) % sets.length], n = round < 3 ? 3 : round < 6 ? 4 : 5; all.forEach((b) => s.remove(b.g)); thief = Math.floor(Math.random() * n); const from = Math.floor(Math.random() * 5), gap = n > 4 ? 1.02 : 1.2;
    all = Array.from({ length: n }, (_, i) => { const b = new Being('bird', n > 4 ? .36 : .42, { coat: COATS[(from + i) % 5] }); b.x = (i - (n - 1) / 2) * gap; b.g.position.set(b.x, 0, -1.2); s.add(b.g); b.voice = i === thief ? k.any(guilty) : k.any(round < 3 ? innocents.slice(0, 2) : innocents); b.rate = (round < 3 ? .94 : .88) + ((i * 2 + from) % 5) * (round < 3 ? .03 : .06); return b; });
    row.innerHTML = all.map((_, i) => `<button class="bigpad" data-s="${i}" disabled>${i + 1}</button>`).join(''); row.querySelectorAll('button').forEach((b) => { b.onclick = () => choose(Number(b.dataset.s)); }); replay = 1; again.hidden = true; cutaway = n * gap / 2 + .35; await k.wait(500); await listen();
  }
  async function listen() {
    busy = true; again.hidden = true; lock(true); const mine = round;
    for (const [i, b] of all.entries()) { if (!k.alive() || mine !== round) return; const btn = row.children[i]; btn?.classList.add('on'); b.speaking = true; await new Promise((r) => { talk = k.say(b.voice, { rate: b.rate, pan: Math.max(-.6, Math.min(.6, b.x / 4)), onend: r }); b.level = () => (b.speaking ? talk?.level() || 0 : 0); if (!talk) r(); }); b.speaking = false; btn?.classList.remove('on'); await k.wait(140); }
    if (!k.alive()) return; busy = false; lock(false); again.hidden = !replay; k.toast(k.words('gmWho'));
  }
  const lock = (x) => row.querySelectorAll('button').forEach((b) => { b.disabled = x; }); again.onclick = () => { if (busy) return; replay = 0; listen(); };
  k.on(window, 'keydown', (e) => { const i = Number(e.key) - 1; if (!busy && all[i] && !/INPUT/.test(e.target.tagName)) choose(i); });
  k.on(k.canvas, 'pointerdown', (e) => { if (busy) return; const r = k.canvas.getBoundingClientRect(); let best = [70, -1]; all.forEach((b, i) => { const [x, y] = w.spot(b.x, .9, -1.2), d = Math.hypot(x - e.clientX + r.left, (y - e.clientY + r.top) * .6); if (d < best[0]) best = [d, i]; }); if (best[1] >= 0) choose(best[1]); });
  async function choose(i) {
    if (busy || !k.alive()) return; busy = true; lock(true); again.hidden = true; const right = i === thief, b = all[thief]; b.feeling = 'fear'; b.out = true; all.forEach((x, j) => { if (j !== thief) x.feeling = right ? 'happy' : j === i ? 'sad' : 'still'; });
    if (!b.proof) { k.sfx('gasp', .5); b.proof = ball(.3, gold, 0, -1.3, 1.1); b.m.all.add(b.proof); } row.children[thief]?.classList.add('was');
    if (right) { k.add(1); k.FX.good(); k.toast(k.words('gmYes'), 'good'); w.pop(b.x, 1.8, -.4); await k.wait(1500); } else { k.FX.bad(); w.shake = .6; k.toast(k.words('gmLost'), 'bad'); await k.wait(1700); if (!(await k.miss())) return; }
    if (k.alive()) deal();
  }
  cutaway = 2.2; w.look(0, 2.3, 7, 0, 1.05, -1); deal();
  w.run((dt) => {
    all.forEach((b) => { b.tick(dt); b.g.position.z = ease(b.g.position.z, b.out ? .5 : b.speaking ? -.6 : -1.2, 9, dt); b.g.position.y = b.speaking ? Math.abs(b.loud) * .12 : b.feeling === 'happy' ? Math.abs(Math.sin(performance.now() / 150)) * .25 : 0; if (b.out) b.g.rotation.z = Math.sin(performance.now() / 45) * .03; });
    const wide = w.cam.aspect, d = Math.min(15, Math.max(5.4, cutaway / Math.tan((w.cam.fov * Math.PI) / 360) / Math.max(.45, wide))); w.look(0, 1.5 + d * .13, d, 0, 1.15, -1, 6, dt); w.drift(dt);
  });
}
