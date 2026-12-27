// Mango Heist: run while the gardener sounds happy, stop when his voice turns angry. He stands with his back to you, so only the
// voice can warn you. The time from the first angry sound to letting go is kept: it shows how fast people feel anger.
import { T, World, Being, ball, box, ease, group, mango, mat, mesh, tree } from '/world.js';

const SKY = [[0xcfebff, 0x9bd58a], [0xffe2b0, 0xb9cf7a], [0xffc3b8, 0x9cc487], [0x9fb4f2, 0x6fae92]];
export default function heist(k) {
  const w = new World(k.canvas, { sky: SKY[0][0], ground: SKY[0][1], fov: 44 }), bird = new Being('bird', .34), man = new Being('person', .56, { shirtTone: 0xf3f0e6, collarTone: 0xd9d2bd, hairTone: 0xd8d8de });
  const hat = group(mesh(new T.CylinderGeometry(1.35, 1.45, .1, 32), 0xe6bf62), mesh(new T.CylinderGeometry(.62, .82, .55, 32), 0xe6bf62, 0, .3, 0), mesh(new T.CylinderGeometry(.84, .86, .16, 32), 0xc4432f, 0, .1, 0)); hat.position.set(0, 1.02, 0); man.m.top.add(hat);
  bird.g.rotation.y = Math.PI; w.scene.add(bird.g, man.g); let set = null, garden = 0, len = 0, z = 0, speed = 0, holding = false, vel = 0, clip = null, phase = 'calm', next = .6, happy = 0, caught = false, busy = true, turn = Math.PI, clock = 0, time = 0, seen = null, hop = 0, reactAt = null, mad = 0;
  const bar = document.createElement('i'); bar.className = 'timebar'; k.box.append(bar);
  const fence = (x, zz) => group(box(.12, .9, .12, 0xf6efe2, x, .45, zz), box(.08, .1, 2, 0xf6efe2, x, .68, zz - 1), box(.08, .1, 2, 0xf6efe2, x, .36, zz - 1));
  function plant() {
    if (set) w.scene.remove(set.all); garden++; len = 10 + garden * 2; len = Math.min(24, len); speed = Math.min(3.6, 2.6 + garden * .1); z = len; time = clock = Math.max(18, 27 - garden); const [sky, ground] = SKY[(garden - 1) % SKY.length]; w.scene.background.set(sky); w.floor.material.color.set(ground);
    const big = tree(3.4, 0x3f9c4f, 14); big.position.set(1.15, 0, -1.5); const all = group(big, mesh(new T.CylinderGeometry(1.5, 1.5, .04, 40), 0xe8cf9b, 0, .01, -.4), box(1.9, .04, len + 7, 0xe8cf9b, 0, 0, len / 2 + 2, .02)); const fruit = [];
    for (let i = 0; i < len / 2; i++) { const m = mango(); m.position.set(0, .32, len - 1 - i * 2); all.add(m); fruit.push(m); }
    for (let i = -1; i < len / 2 + 3; i++) all.add(fence(-2.5, i * 2 + 2), fence(2.7, i * 2 + 2));
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, a = tree(1.7 + (i * 7 % 5) * .28, [0x58b368, 0x79c257, 0x3f9c6b][i % 3]); a.position.set(s * (4.3 + (i * 5 % 4) * .7), 0, i * 3.1 - 5); all.add(a); }
    for (let i = 0; i < 4; i++) { const c = group(ball(.9, mat(0xffffff, { roughness: 1 }), 0, 0, 0, 1.5, .8, .8), ball(.7, 0xffffff, 1.1, -.1, 0, 1.3, .7, .8)); c.position.set(-9 + i * 6, 6.6 + (i % 2) * 1.5, -16); all.add(c); }
    set = { all, fruit, big }; w.scene.add(all); man.g.position.set(-.95, 0, -.5); phase = 'calm'; next = garden === 1 ? .3 : .8; happy = 0; caught = false; k.hush(); clip = null; turn = Math.PI; man.feeling = 'still';
  }
  /** He says happy lines, and at some point an angry one. Later he also sounds sad or puzzled, which is harmless. */
  function speak() {
    const angry = happy >= 1 && Math.random() < .3 + happy * .22, odd = !angry && garden > 1 && happy >= 1 && Math.random() < .35, other = [...(k.voices.sad || []), ...(k.voices.confused || [])], list = angry ? k.voices.angry : odd && other.length ? other : k.voices.happy; const c = k.any(list);
    clip = k.say(c); phase = angry ? 'angry' : 'calm'; happy = angry ? 0 : happy + 1; reactAt = angry ? c.onset : null; seen = null; mad = 0; man.level = () => clip?.level() || 0;
  }
  k.button('run', `<span>${k.t('gmHold')}</span>`, [' ', 'ArrowUp', 'Enter'], () => { holding = true; }, () => {
    holding = false; if (reactAt !== null && phase === 'angry' && clip) { const ms = Math.round((clip.time() - reactAt) * 1000); if (ms > 0) { k.react.push(ms); reactAt = null; } }
  });
  k.on(k.canvas, 'pointerdown', (e) => { e.preventDefault(); if (!busy) holding = true; }); k.on(window, 'pointerup', () => { holding = false; });
  async function spotted() {
    caught = busy = true; holding = false; if (reactAt !== null) k.react.push(-1); reactAt = null; k.toast(k.words('gmCaught'), 'bad'); k.FX.bad(); w.shake = 1; bird.feeling = 'fear'; man.feeling = 'angry'; navigator.vibrate?.(80);
    await k.wait(1300); if (!(await k.miss())) return; z = Math.min(len, z + 4); clock = Math.max(clock, 9); again();
  }
  function again() { bird.feeling = 'still'; phase = 'calm'; man.feeling = 'still'; next = .7; happy = 0; clip = null; caught = busy = false; }
  async function won() {
    busy = true; k.hush(); holding = false; k.add(5); k.FX.good(); k.toast('+5', 'good'); bird.feeling = 'happy'; hop = 1; w.pop(1.1, 3.2, -.9, [0xffa91f, 0xffcb3d, 0x3f9c4f], 26); set.big.fruit.forEach((f, i) => { if (i % 2) f.visible = false; });
    await k.wait(1500); if (!k.alive()) return; plant(); again(); hop = 0;
  }
  plant(); w.look(1.5, 2.5, z + 4.6, -.1, 1.15, z - 5); setTimeout(() => { busy = false; }, 400);
  w.run((dt) => {
    if (!k.alive()) { bar.remove(); if (!k.canvas.isConnected) w.close(); }
    const moving = holding && !busy; vel = ease(vel, moving ? speed : 0, moving ? 9 : 22, dt); if (!busy) z = Math.max(1.35, z - vel * dt);
    if (!busy && k.alive()) {
      clock -= dt; const grace = Math.max(560, 1350 - garden * 110); if (phase === 'angry' && (!clip || clip.time() > clip.clip.onset)) mad += dt * 1000;
      if (clip?.ended() && (phase !== 'angry' || mad > grace + 650)) { clip = null; next = phase === 'angry' ? .75 : .18 + Math.random() * .35; }
      if (!clip) { next -= dt; if (next < 0) speak(); else if (phase === 'angry' && next < .35) phase = 'calm'; }
      // He turns a moment after his voice does. The moment gets shorter in each garden.
      if (phase === 'angry' && clip) { if (mad > 60 && garden === 1 && seen === null) { seen = 1; k.toast(k.words('gmFreeze'), 'bad'); } if (mad > grace && (vel > .5 || holding)) spotted(); else if (mad > grace - 170) man.feeling = 'angry'; }
      if (phase === 'calm') man.feeling = 'still';
      if (clock <= 0 && !busy) spotted(); if (z <= 1.4 && !busy) won();
      for (const f of set.fruit) if (f.visible && f.position.z > z - .35) { f.visible = false; k.add(1); k.FX.pick(); w.pop(0, .5, f.position.z, [0xffa91f, 0xffe08a], 7); }
    }
    turn = ease(turn, man.feeling === 'angry' ? 0 : Math.PI, 13, dt); man.g.rotation.y = turn; man.tick(dt); man.g.scale.setScalar(.56 * (caught ? 1.08 : 1));
    bird.tick(dt, vel); bird.g.position.set(Math.sin(z * 1.3) * .08, hop ? Math.abs(Math.sin(performance.now() / 130)) * .5 : 0, z); bird.g.rotation.y = hop ? ease(bird.g.rotation.y, 0, 9, dt) : caught ? ease(bird.g.rotation.y, .4, 12, dt) : Math.PI;
    for (const f of set.fruit) f.rotation.y += dt * 2; bar.style.transform = `scaleX(${Math.max(0, clock / time)})`; w.drift(dt);
    if (caught) w.look(.5, 2, z + 3.2, -.5, 1.4, -.6, 5, dt); else w.look(1.45, 2.5, z + 4.6, -.1, 1.15, z - 5, k.calm ? 30 : 7, dt);
  });
}
