// Gully Cricket: the bowler talks before every ball, and the feeling tells you the pace. Angry is fast, happy is medium, sad is slow.
import { T, World, Being, ball, box, ease, group, mat, mesh, tree } from '/world.js';

const PACE = { angry: .66, happy: 1, sad: 1.5 }, TRY = 3; // the first balls are for practice
/** The first balls are slow and easy to hit. From the tenth on, the game has its full speed. */
const soft = (n) => Math.max(0, 1 - (n - 1) / 9);
export default function cricket(k) {
  const w = new World(k.canvas, { sky: 0xffdcb0, ground: 0xd9b98a, fov: 42, clear: 9, grass: 90 }), bowler = new Being('person', .5, { shirtTone: 0xe8503a, collarTone: 0xb8321f }), hitter = new Being('bird', .42); const s = w.scene, wood = mat(0xe3b878);
  const bat = group(box(.22, 1.05, .1, wood, 0, -.72, 0, .05), mesh(new T.CylinderGeometry(.045, .045, .5, 10), 0x2458c5, 0, .02, 0)), hand = group(bat); hand.position.set(.62, 1.15, .15); hitter.g.add(hand); hand.scale.setScalar(1 / .42 * .95); hand.position.multiplyScalar(1 / .42 * .8);
  hitter.g.position.set(-.75, 0, 2.6); hitter.g.rotation.y = Math.PI - .5; s.add(bowler.g, hitter.g, box(2.3, .03, 15, 0xc99f69, 0, .01, -3, .01));
  const sticks = (z) => group(...[-.16, 0, .16].map((x) => mesh(new T.CylinderGeometry(.035, .035, .95, 10), 0xf6efe2, x, .48, z)), box(.42, .04, .05, 0xf6efe2, 0, .97, z, .01)), mine = sticks(3.3); s.add(mine, sticks(-8.6));
  // The lane: houses, doors, a washing line and a few trees.
  [[-5.6, -11, 0xf2a65a], [-5.8, -6, 0x74b9c9], [-5.6, -1, 0xf6d365], [5.6, -11, 0x9ad0a0], [5.8, -6, 0xf28f8f], [5.6, -1, 0x8fa8e8]].forEach(([x, z, c], i) => { const h = 3 + (i * 7 % 4) * .7, side = x < 0 ? 1 : -1; s.add(box(3.4, h, 4.4, c, x, h / 2, z, .08), box(.1, 1.6, .9, 0x7a5238, x + side * 1.72, .8, z + .9, .03), box(.1, .8, .9, 0xfff3d6, x + side * 1.72, h - 1.1, z - .7, .03), box(3.7, .16, 4.7, 0xfff3d6, x, h + .05, z, .04)); });
  for (let i = 0; i < 7; i++) s.add(box(.62, .8, .03, [0xffffff, 0xe8503a, 0x2458c5, 0xffcb3d, 0x62b58f][i % 5], -3 + i, 3.35 + Math.abs(i - 3) * .1, -9, .02)); const line = box(8.4, .02, .02, 0x16243b, 0, 3.8, -9, .005); s.add(line);
  const far = [tree(3.2), tree(3.8, 0x58b368), tree(3, 0x79c257)]; far.forEach((x, i) => { x.position.set(-3 + i * 3, 0, -16); s.add(x); });
  const crowd = [0xe8a33d, 0x4c8c6b, 0x8d5bb5, 0x3f86c9].map((c, i) => { const b = new Being('bird', .24, { coat: c }); b.g.position.set((i % 2 ? 1 : -1) * 2.5, 0, -7 + i * 2.1); b.g.rotation.y = (i % 2 ? -1 : 1) * .9; s.add(b.g); return b; });
  const shot = ball(.13, mat(0xd22f2a, { roughness: .45 }), 0, 1.4, -8), ringed = mesh(new T.TorusGeometry(.42, .025, 10, 40), new T.MeshBasicMaterial({ color: 0xffffff })); ringed.castShadow = false; shot.visible = ringed.visible = false; s.add(shot, ringed);
  let n = 0, state = 'wait', at = 0, pace = 1, feeling = 'happy', talk = null, swung = null, swing = 0, fly = null, bag = [], cheer = 0;
  const pick = () => { if (!bag.length) bag = ['angry', 'happy', 'sad', ...(n > 5 ? ['angry', 'sad'] : [])].filter((e) => k.voices[e]?.length).map((e) => [k.rand(), e]).sort((a, b) => a[0] - b[0]).map(([, e]) => e); return bag.pop(); };
  const fresh = (e) => k.any(k.voices[e]);
  function bowl() { n++; feeling = pick(); pace = PACE[feeling] * Math.max(.74, 1 - Math.max(0, n - 10) * .012) * (1 + soft(n) * .7); if (n <= TRY) k.toast(k.words('gcP')); talk = k.only(fresh(feeling)); bowler.level = () => talk?.level() || 0; state = 'talk'; swung = null; fly = null; shot.visible = false; shot.material.transparent = true; shot.material.opacity = 1; mine.rotation.x = 0; bowler.feeling = 'still'; }
  const hit = k.button('hit', `<span>${k.t('gmHit')}</span>`, [' ', 'Enter', 'ArrowUp'], () => { if (swung !== null || state === 'over') return; swing = 1; if (state !== 'ball') { if (state === 'run') swung = 9; return; } swung = at - pace; judge(); }); k.on(k.canvas, 'pointerdown', (e) => { e.preventDefault(); hit.press(); });
  async function judge() {
    const off = Math.abs(swung) / (1 + soft(n) * 1.1), runs = off <= .06 ? 6 : off <= .11 ? 4 : off <= .17 ? 2 : off <= .24 ? 1 : 0; if (!runs) { k.toast(k.words(swung < 0 ? 'gcE' : 'gcL')); return; } // a miss: the ball goes on to the stumps
    state = 'hit'; const side = Math.max(-1, Math.min(1, swung * 9)); fly = { v: [side * 4 + (Math.random() - .5) * 2, runs === 6 ? 8.6 : runs === 4 ? 4.2 : 2.2, runs === 6 ? -13 : runs === 4 ? -12 : -6] }; k.FX.hit(); w.shake = runs > 3 ? .7 : .3; k.add(runs); k.toast(`+${runs}`, 'good'); cheer = runs > 3 ? 1.8 : .6; hitter.feeling = 'happy'; w.pop(0, .9, 1.9, [0xffffff, 0xffcb3d], runs * 3); navigator.vibrate?.(25);
    const call = k.lines[{ 6: 'six', 4: 'four' }[runs]]; if (runs > 3) k.sfx('cheer', .5); await k.wait(420); const h = call && k.only(call); await k.wait(runs > 3 ? 900 : 700); while (h && !h.ended() && k.alive()) await k.wait(80); await k.wait(200); if (k.alive()) { hitter.feeling = 'still'; bowl(); }
  }
  async function out() {
    // A practice ball costs nothing.
    if (n <= TRY) { state = 'over'; k.toast(k.words(swung === null ? 'gcL' : swung < 0 ? 'gcE' : 'gcL')); await k.wait(1100); if (k.alive()) bowl(); return; }
    state = 'over'; k.toast(k.words('gmOut'), 'bad'); k.FX.bad(); hitter.feeling = 'sad'; bowler.feeling = 'happy'; w.shake = .6; k.sfx('stumps', .8); if (k.lines.out) { await k.wait(300); k.only(k.lines.out); } await k.wait(1500); if (!(await k.miss())) return; hitter.feeling = 'still'; await k.wait(300); if (k.alive()) bowl();
  }
  const home = () => (w.cam.aspect < .8 ? [.5, 3, 8.6, -.12, 1.0, -2.5] : [.95, 2.5, 7.6, -.05, 1.15, -3.5]);
  w.look(...home()); setTimeout(() => { if (k.alive()) bowl(); }, 500);
  w.run((dt) => {
    let run = 0;
    if (state === 'talk' && (talk?.ended() || talk?.time() > 2.6)) { state = 'run'; at = 0; }
    if (state === 'run') { at += dt; run = 3; if (at > .7) { state = 'ball'; at = 0; shot.visible = true; k.FX.step(); } }
    const bz = state === 'run' ? -10.6 + at * 2.6 : state === 'ball' || state === 'hit' || state === 'over' ? -8.8 : ease(bowler.g.position.z || -10.6, -10.6, 5, dt); bowler.g.position.set(.75, 0, bz); bowler.tick(dt, run); if (state === 'run') bowler.m.arms[0].rotation.x = -at * 8;
    if (state === 'ball') {
      at += dt; const p = at / pace, z = -8.2 + p * 10.1, b = .62; shot.position.set(.35 - .35 * p, p < b ? 1.75 - 1.62 * (p / b) ** 2 : .13 + Math.sin(Math.min(1, (p - b) / (1 - b) * .62) * Math.PI) * .72, z); shot.rotation.x += dt * 14;
      if (n > 14) shot.material.opacity = Math.max(.12, 1 - Math.max(0, p - .35) * 3); // later the ball fades on the way, so the ear has to know
      ringed.visible = n <= 7 && p < 1.05; ringed.position.set(0, .8, 1.9); ringed.scale.setScalar(Math.max(1, 1 + (1 - p) * 3.2)); if (p > 1.02) ringed.visible = false;
      if (z > 3.2 && at > pace + .24) { mine.rotation.x = .5; w.pop(0, .8, 3.3, [0xf6efe2, 0xe3b878], 10); out(); }
    } else ringed.visible = false;
    if (state === 'hit') { fly.v[1] -= 9 * dt; shot.material.opacity = 1; shot.position.x += fly.v[0] * dt; shot.position.y = Math.max(.13, shot.position.y + fly.v[1] * dt); shot.position.z += fly.v[2] * dt; }
    swing = Math.max(0, swing - dt * 3.4); const a = swing > 0 ? Math.sin((1 - swing) * Math.PI) : 0; hand.rotation.set(-.35 + a * 1.9, a * -.6, .15 - a * .9); cheer = Math.max(0, cheer - dt);
    hitter.tick(dt); crowd.forEach((c, i) => { c.feeling = cheer ? 'happy' : 'still'; c.tick(dt); c.g.position.y = cheer ? Math.abs(Math.sin(cheer * 9 + i)) * .5 : 0; }); w.drift(dt);
    if (state === 'hit' && fly.v[2] < -10 && !k.calm) w.look(.7, 2.7, 6.8, shot.position.x * .4, 1.6 + shot.position.y * .3, -6, 4, dt); else w.look(...home(), 5, dt);
  });
}
