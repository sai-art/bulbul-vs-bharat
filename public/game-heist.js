// Mango Heist: three paths through a garden, and a gardener who stands with his back to you. Only his voice can warn you.
// Happy: run. Angry: freeze. Scared: his dog is loose, so leave the middle path. Sad and confused are harmless. Every garden is
// another place with another mission. The time from the first angry sound to letting go is kept: it shows how fast people feel anger.
import { T, World, Being, ball, box, cloud, ease, group, halo, mango, mat, mesh, tree } from '/world.js';
import { Batch } from '/street.js';

const SIDE = 1.2;
/** Each place: sky, ground, path, light, and what stands in it. */
const PLACES = [
  { sky: 0xcfebff, ground: 0x9bd58a, path: 0xe8cf9b, leaf: 0x58b368, key: 0xfff0d8, light: 1 },               // the backyard
  { sky: 0xffe2b0, ground: 0xb9cf7a, path: 0xd9b27c, leaf: 0x79c257, key: 0xffd9a0, light: 1, hay: true },     // a village orchard
  { sky: 0x9fb2c4, ground: 0x6fa873, path: 0xa98d6d, leaf: 0x3f9c6b, key: 0xdbe7f5, light: .72, rain: true },  // a farm in the rain
  { sky: 0x1d2b57, ground: 0x2f5a52, path: 0x8d8496, leaf: 0x2f7a5b, key: 0xa9bfff, light: .5, night: true },  // the orchard at night
  { sky: 0xffc3b8, ground: 0x9cc487, path: 0xf0d6b0, leaf: 0x58b368, key: 0xffe0c0, light: 1, flags: true },   // a garden party
  { sky: 0xffd77a, ground: 0xd3b14e, path: 0xf6e2a8, leaf: 0xe0b02c, key: 0xffe7a0, light: 1.05, gold: true }  // the golden orchard
];
const MISSIONS = ['take', 'key', 'gold', 'quick', 'clean'];
/** The gardener's dog. It runs along -z of its own group. */
function hound() {
  const fur = mat(0xc98a4b, { roughness: .9 }), pale = mat(0xf3dcb8), g = new T.Group(), legs = [[-.16, .34], [.16, .34], [-.16, -.34], [.16, -.34]].map(([x, z]) => { const l = group(box(.11, .46, .11, fur, 0, -.2, 0, .04)); l.position.set(x, .46, z); return l; });
  const head = group(ball(.26, fur, 0, 0, 0), box(.2, .16, .3, pale, 0, -.07, .26, .06), ball(.06, 0x1b1b26, 0, 0, .42), ...[-1, 1].flatMap((s) => [ball(.045, 0x1b1b26, s * .11, .08, .22), box(.1, .24, .06, 0x8a5a2e, s * .21, .1, -.02, .03)])); head.position.set(0, .92, .56);
  const tail = box(.08, .08, .4, fur, 0, .82, -.62, .03); tail.rotation.x = .7; g.add(box(.44, .42, .98, fur, 0, .64, 0, .18), head, tail, ...legs); g.legs = legs; g.tail = tail; return g;
}
const cage = () => { const g = group(mesh(new T.CylinderGeometry(.46, .46, .08, 20), 0xc58a2a, 0, .04, 0), mesh(new T.SphereGeometry(.46, 18, 10, 0, 6.3, 0, 1.57), 0xc58a2a, 0, .92, 0)); g.bars = group(...Array.from({ length: 10 }, (_, i) => mesh(new T.CylinderGeometry(.022, .022, .9, 6), 0xe8b04a, Math.cos(i * .628) * .44, .48, Math.sin(i * .628) * .44))); g.add(g.bars); return g; };
const goldKey = () => { const m = mat(0xffc52e, { roughness: .25, metalness: .4, emissive: 0x6b4300, emissiveIntensity: .4 }), g = group(mesh(new T.TorusGeometry(.16, .05, 10, 24), m, 0, .26, 0), box(.07, .42, .07, m, 0, -.06, 0, .02), box(.18, .06, .07, m, .09, -.2, 0, .02), box(.14, .06, .07, m, .07, -.08, 0, .02)); return g; };

export default function heist(k) {
  const w = new World(k.canvas, { sky: PLACES[0].sky, ground: PLACES[0].ground, fov: 46, clear: 3.9 }), bird = new Being('bird', .34), man = new Being('person', .56, { shirtTone: 0xf3f0e6, collarTone: 0xd9d2bd, hairTone: 0xd8d8de }), pet = new Being('bird', .17, { coat: 0xffb02e }), dog = hound();
  const hat = group(mesh(new T.CylinderGeometry(1.35, 1.45, .1, 32), 0xe6bf62), mesh(new T.CylinderGeometry(.62, .82, .55, 32), 0xe6bf62, 0, .3, 0), mesh(new T.CylinderGeometry(.84, .86, .16, 32), 0xc4432f, 0, .1, 0)); hat.position.set(0, 1.02, 0); man.m.top.add(hat);
  bird.g.rotation.y = Math.PI; dog.visible = pet.g.visible = false; w.scene.add(bird.g, man.g, pet.g, dog);
  let set = null, garden = 0, len = 0, z = 0, speed = 0, holding = false, vel = 0, clip = null, phase = 'calm', next = .6, happy = 0, caught = false, busy = true, turn = Math.PI, clock = 0, time = 0, seen = null, hop = 0, cheer = 0, reactAt = null, mad = 0, stride = 0, lane = 0, x = 0, bump = 0, chase = null, told = false, said = 0, mission = null, r = null, wave = 0, safe = true;
  const bar = document.createElement('i'); bar.className = 'timebar'; const tag = document.createElement('p'); tag.className = 'mission'; k.box.append(bar, tag);
  /** The path bends a little, another way in every garden. */
  const bendAt = (zz) => (set ? Math.sin(zz * .3 + set.twist) * set.sway : 0), px = (l, zz) => l * SIDE + bendAt(zz);
  const say = (done) => { const m = mission; if (!m) return; tag.innerHTML = `<b>${k.t(m.word).replace('{n}', m.n)}</b>${m.need > 1 ? `<span>${Math.min(m.have, m.need)} / ${m.need}</span>` : ''}`; tag.classList.toggle('done', Boolean(done)); };

  function plant() {
    if (set) { w.scene.remove(set.all); set.all.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); } garden++; r = k.dice(`garden${garden}`); said = 0; told = false; safe = true; const P = PLACES[(garden - 1) % PLACES.length], first = garden === 1;
    len = Math.min(26, 11 + garden * 2.2); speed = Math.min(3.9, 2.7 + garden * .11); z = len; lane = 0; time = clock = Math.max(20, 29 - garden) * (garden > 6 ? .92 : 1); w.paint(P.sky, P.ground); w.hemi.intensity = 1.7 * P.light; w.key.intensity = 2.1 * P.light; w.key.color.set(P.key); if (w.sun) { w.sun.visible = !P.rain; w.sun.material.color.set(P.night ? 0xc9d6ff : 0xffffff); }
    const all = new T.Group(), flat = new Batch('box', { shadow: false }), boxes = new Batch(), balls = new Batch('ball'), glow = new Batch('ball', { shadow: false, glow: true }); set = { all, twist: r() * 6, sway: first ? 0 : .35 + r() * .55, fruit: [], stuff: [], drops: null, flies: null, P }; const wide = SIDE * 2 + 1.25;
    for (let q = -2; q < len + 7; q += .8) { const c = bendAt(q), a = Math.atan((bendAt(q + .4) - bendAt(q - .4)) / .8); flat.add(P.path, wide, .04, .92, c, .01, q, a); for (const s of [-1, 1]) if (Math.round(q / .8) % 2 === 0) balls.add(0xffffff, .16, .1, .16, c + s * (wide / 2 + .02), .03, q); if (Math.round(q / .8) % 3 === 0) for (const s of [-.5, .5]) balls.add(new T.Color(P.path).multiplyScalar(.82).getHex(), .12, .05, .2, c + s * SIDE, .03, q); }
    for (let q = -2; q < len + 7; q += 2) for (const s of [-1, 1]) { const a = bendAt(q) + s * (wide / 2 + .75), b = bendAt(q + 2) + s * (wide / 2 + .75), t = Math.atan((b - a) / 2), white = P.night ? 0x9aa4c4 : 0xf6efe2; boxes.add(white, .12, .9, .12, a, .45, q); for (const h of [.36, .68]) boxes.add(white, .07, .1, 2.04, (a + b) / 2, h, q + 1, t); }
    const big = tree(3.4, P.gold ? 0xf0c33c : 0x3f9c4f, 14); big.position.set(bendAt(-1.5) + 1.75, 0, -1.7); all.add(big); set.big = big; for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, a = tree(1.7 + (i * 7 % 5) * .28, P.leaf, i % 3 === 0 ? 4 : 0); a.position.set(s * (4.9 + (i * 5 % 4) * .7), 0, i * 3 - 5); all.add(a); }
    if (P.hay) for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; const h = mesh(new T.ConeGeometry(.9, 1.7, 16), 0xe3b557, s * 4.3, .85, 3 + i * 5); all.add(h); }
    if (first) { all.add(box(3.4, 2.6, 2.6, 0xf6d9b8, -6.4, 1.3, -3.6, .06), box(3.7, .3, 2.9, 0xd9563c, -6.4, 2.7, -3.6, .05), box(.8, 1.5, .08, 0x7a5238, -5.7, .75, -2.28, .02), box(.8, .7, .08, 0xbfe6f7, -7.1, 1.6, -2.28, .02)); for (let i = 0; i < 5; i++) boxes.add([0xffffff, 0xe8503a, 0x2458c5, 0xffcb3d, 0x62b58f][i], .6, .75, .03, -5.4 + i * .8, 1.7, 1.6); boxes.add(0x39435a, 4.6, .03, .03, -3.8, 2.1, 1.6); }
    if (P.flags) for (let q = 1; q < len + 3; q += 4) for (let i = -7; i <= 7; i++) flat.add([0xe8503a, 0xffcb3d, 0x1f9d61, 0x2458c5, 0xd6336c][(i + 15) % 5], .32, .38, .03, bendAt(q) + i * .5, 4.5 + (i / 7) ** 2 * .7, q);
    if (P.flags) for (let q = 3; q < len + 3; q += 4) for (const s of [-1, 1]) glow.add([0xffd76a, 0xff9a8a, 0x9be8c8][Math.round(q) % 3], .36, .46, .36, bendAt(q) + s * 3.1, 3.4, q);
    if (P.night) { const m = mesh(new T.CircleGeometry(1.7, 36), new T.MeshBasicMaterial({ color: 0xf6f1d8, fog: false }), 9, 11, -40); m.castShadow = false; all.add(m); const lamp = ball(.16, new T.MeshBasicMaterial({ color: 0xffd76a }), -.4, .7, -.2), shine = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: 0xffc860, transparent: true, depthWrite: false })); shine.scale.setScalar(3.4); shine.position.copy(lamp.position); all.add(lamp, shine); set.flies = Array.from({ length: 22 }, (_, i) => ({ i: glow.add(0xe8ff9a, .07, .07, .07, 0, 0, 0), x: (r() - .5) * 11, y: .6 + r() * 2.2, z: r() * (len + 4), p: r() * 9 })); }
    if (P.rain) set.drops = Array.from({ length: 170 }, () => ({ i: flat.add(0xdcecff, .02, .5, .02, 0, 0, 0), x: (r() - .5) * 13, y: r() * 7, z: r() * 16 }));
    if (P.rain) for (let i = 0; i < 6; i++) balls.add(0x9fc3dd, .9 + r() * .6, .03, .5 + r() * .3, bendAt(i * 4) + (r() - .5) * 2.6, .035, i * 4 + 1);
    if (!P.night) for (let i = 0; i < 4; i++) { const c = cloud(1.1, P.rain ? 0x8e9fb2 : 0xffffff); c.position.set(-9 + i * 6, 6.6 + (i % 2) * 1.5, -16); all.add(c); }
    for (const b of [flat, boxes, balls, glow]) b.build(all); set.flat = flat; set.glow = glow;

    // ---- the mission, and what lies on the three paths. The first garden is only for the two basic voices.
    const kind = first ? 'take' : MISSIONS[(garden - 2 + Math.floor(k.dice('order')() * MISSIONS.length)) % MISSIONS.length], rows = Math.floor((len - 3) / 1.55), put = (o, l, q, y = .34) => { o.position.set(px(l, q), y, q); all.add(o); return o; }; let run = 0;
    for (let i = 0; i < rows; i++) { const q = len - 1.6 - i * 1.55, l = first ? 0 : i % 3 === 0 ? (run = Math.floor(r() * 3) - 1) : run, m = mango(); put(m, l, q, .34); set.fruit.push({ m, l, z: q, n: 1 }); }
    if (garden > 1) for (let i = 0, last = null; i < 1 + Math.min(4, garden - 1); i++) { const q = len - 4 - i * ((len - 6) / (1 + Math.min(4, garden - 1))), l = [-1, 0, 1].filter((v) => v !== last)[Math.floor(r() * 2)]; last = l; const o = [() => group(mesh(new T.CylinderGeometry(.42, .34, .46, 16), 0xc98f4e, 0, .23, 0), ...[0, 1, 2, 3].map((j) => { const m = mango(); m.position.set((j % 2) * .3 - .15, .52, (j > 1 ? .15 : -.15)); return m; })), () => { const g = mesh(new T.CylinderGeometry(.2, .2, 1.05, 14), 0x7a5238, 0, .2, 0); g.rotation.z = Math.PI / 2; return group(g); }, () => group(box(.7, .5, .5, 0xa86a3d, 0, .25, 0, .04), box(.74, .06, .54, 0x8a5430, 0, .36, 0, .02))][Math.floor(r() * 3)](); put(o, l, q, 0); set.stuff.push({ m: o, l, z: q }); set.fruit = set.fruit.filter((f) => { if (f.l === l && Math.abs(f.z - q) < 1) { all.remove(f.m); return false; } return true; }); }
    const side = r() < .5 ? -1 : 1, clear = (l, q) => { set.fruit = set.fruit.filter((f) => { if (f.l === l && Math.abs(f.z - q) < .9) { all.remove(f.m); return false; } return true; }); set.stuff = set.stuff.filter((f) => { if (f.l === l && Math.abs(f.z - q) < 1.1) { all.remove(f.m); return false; } return true; }); };
    pet.g.visible = false; mission = { kind, word: { take: 'hm1', key: 'hm2', gold: 'hm3', quick: 'hm4', clean: 'hm5' }[kind], n: 1, need: 1, have: 0, done: false };
    if (kind === 'take') mission.n = mission.need = Math.min(set.fruit.length, first ? 5 : 6 + Math.min(4, garden));
    if (kind === 'quick') { mission.n = Math.round(len / speed + 7); clock = time = mission.n + 6; mission.limit = time - mission.n; }
    if (kind === 'key') { const a = len * .68, b = len * .34; clear(side, a); clear(-side, b); set.key = { m: put(goldKey(), side, a, .5), l: side, z: a }; set.cage = { m: put(cage(), -side, b, 0), l: -side, z: b }; pet.g.visible = true; pet.free = false; pet.feeling = 'sad'; pet.g.position.set(px(-side, b), .06, b); }
    if (kind === 'gold') { const a = len * (.3 + r() * .35), m = mango(); clear(side, a); m.scale.setScalar(1.9); m.traverse((o) => { if (o.material?.color?.getHex() === 0xffa91f) { o.material = mat(0xffd23a, { roughness: .15, metalness: .5, emissive: 0x9a6a00, emissiveIntensity: .7 }); } }); put(m, side, a, .5); set.fruit.push({ m, l: side, z: a, n: 5, gold: true }); }
    w.scene.add(all); man.g.position.set(bendAt(-.6) - .95, 0, -.6); phase = 'calm'; next = first ? .3 : 1.1; happy = 0; caught = false; chase = null; dog.visible = false; k.hush(); clip = null; turn = Math.PI; man.feeling = 'still'; if (P.rain) k.sfx('rain', .3); say(); tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop');
  }
  /** He starts with happy lines. Then one that means something: anger, or from the third garden on, fear of his own dog. */
  function speak() {
    const d = k.dice(`voice${garden}.${said++}`), news = garden === 3 && !told && happy >= 1, hot = happy >= 1 && d() < .34 + happy * .22, scared = garden > 2 && k.voices.fear?.length && (news || (hot && d() < .42)), angry = hot && !scared, harmless = [...(k.voices.sad || []), ...(garden > 3 ? k.voices.confused || [] : [])], odd = !hot && !scared && garden > 1 && happy >= 1 && harmless.length && d() < .35;
    const list = scared ? k.voices.fear : angry ? k.voices.angry : odd ? harmless : k.voices.happy, c = k.any(list, d); clip = k.only(c); if (!clip) return; phase = scared ? 'scared' : angry ? 'angry' : 'calm'; happy = hot || scared ? 0 : happy + 1; reactAt = angry ? c.onset : null; seen = null; mad = 0; man.level = () => clip?.level() || 0; if (scared) told = true;
  }
  const letGo = () => { holding = false; if (reactAt !== null && phase === 'angry' && clip) { const ms = Math.round((clip.time() - reactAt) * 1000); if (ms > 0) { k.react.push(ms); reactAt = null; } } };
  const steer = (by) => { if (busy || bump > 0) return; const to = Math.max(-1, Math.min(1, lane + by)); if (to !== lane) { lane = to; k.sfx('pop', .2); } };
  k.pad.classList.add('drive', 'soft'); k.button('lf', '<span aria-hidden="true">◀</span>', ['ArrowLeft', 'a'], () => steer(-1)).b.setAttribute('aria-label', '◀'); k.button('run', `<span>${k.t('gmHold')}</span>`, [' ', 'ArrowUp', 'Enter', 'w'], () => { holding = true; }, letGo); k.button('rt', '<span aria-hidden="true">▶</span>', ['ArrowRight', 'd'], () => steer(1)).b.setAttribute('aria-label', '▶');
  let from = null; k.on(k.canvas, 'pointerdown', (e) => { e.preventDefault(); from = e.clientX; if (!busy) holding = true; }); k.on(k.canvas, 'pointermove', (e) => { if (from !== null && Math.abs(e.clientX - from) > 42) { steer(Math.sign(e.clientX - from)); from = e.clientX; } }); k.on(window, 'pointerup', () => { if (from !== null) { from = null; letGo(); } });

  async function spotted(by) {
    caught = busy = true; holding = false; if (reactAt !== null) k.react.push(-1); reactAt = null; if (by === 'angry' || by === 'fear') k.cue(by, false); k.toast(k.words('gmCaught'), 'bad'); k.FX.bad(); k.sfx('gasp', .6); w.shake = 1; bird.feeling = 'fear'; man.feeling = by === 'fear' ? 'fear' : 'angry'; navigator.vibrate?.(80);
    await k.wait(1300); if (!(await k.miss())) return; z = Math.min(len, z + 4); clock = Math.max(clock, 10); if (mission.kind === 'quick') mission.limit = -1; again();
  }
  function again() { bird.feeling = 'still'; phase = 'calm'; man.feeling = 'still'; next = .7; happy = 0; clip = null; caught = busy = false; chase = null; dog.visible = false; }
  const fulfil = () => { if (mission.done) return; mission.done = true; k.add(8); k.toast(`${k.words('hmOk')} +8`, 'good'); k.FX.good(); say(true); const p = [px(lane, z), 1, z]; w.pop(...p, undefined, 24); };
  async function won() {
    busy = true; k.hush(); holding = false; if (mission.kind === 'quick' && clock > mission.limit) fulfil(); if (mission.kind === 'clean' && safe) fulfil(); k.add(5); if (!mission.done || mission.kind === 'take' || mission.kind === 'key' || mission.kind === 'gold') { k.FX.good(); k.toast('+5', 'good'); } k.sfx('leaves', .6); bird.feeling = 'happy'; hop = 1; cheer = garden % 3; wave = 0; w.pop(set.big.position.x, 3.2, -.9, [0xffa91f, 0xffcb3d, 0x3f9c4f], 26); set.big.fruit.forEach((f, i) => { if (i % 2) f.visible = false; });
    await k.wait(1700); if (!k.alive()) return; plant(); again(); hop = 0; w.look(...view(), 0);
  }
  const view = () => { const c = bendAt(z) + (x - bendAt(z)) * .5; return w.cam.aspect < .8 ? [c + .35, 3.05, z + 5.2, c * .6 + .05, 1.05, z - 5] : [c + 1.5, 2.6, z + 4.8, c * .6 - .05, 1.15, z - 5]; };
  plant(); w.look(...view()); setTimeout(() => { busy = false; }, 400);

  w.run((dt) => {
    if (!k.alive()) { bar.remove(); tag.remove(); if (!k.canvas.isConnected) w.close(); }
    const t = performance.now() / 1000, moving = holding && !busy && !(bump > 0); bump = Math.max(0, bump - dt); vel = ease(vel, moving ? speed : 0, moving ? 9 : 22, dt); if (!busy) z = Math.max(1.35, z - vel * dt); x = ease(x, px(lane, z), 12, dt);
    if (!busy && k.alive()) {
      clock -= dt; const grace = Math.max(540, 1350 - garden * 105), started = !clip || clip.time() > clip.clip.onset; if (phase !== 'calm' && started) mad += dt * 1000;
      if (clip?.ended() && (phase === 'calm' || (phase === 'angry' && mad > grace + 650) || (phase === 'scared' && chase?.gone))) { if (phase === 'angry') k.cue('angry', true); clip = null; next = phase === 'calm' ? .18 + Math.random() * .35 : .7; }
      if (!clip) { next -= dt; if (next < 0) speak(); else if (phase !== 'calm' && next < .35) phase = 'calm'; }
      // He turns a moment after his voice does. The moment gets shorter in each garden.
      if (phase === 'angry' && clip) { if (mad > 60 && garden === 1 && seen === null) { seen = 1; k.toast(k.words('gmFreeze'), 'bad'); } if (mad > grace && (vel > .5 || holding)) spotted('angry'); else if (mad > grace - 170) man.feeling = 'angry'; }
      // The dog comes down the middle path. By the time you can see it, it is too late to think.
      if (phase === 'scared' && clip) { if (!chase && mad > grace + 260) { chase = { z: Math.min(-1.5, z - 13), gone: false }; dog.visible = true; k.sfx('step1', .5); } if (chase && !chase.gone) { chase.z += dt * 15; if (!chase.met && chase.z > z - .5) { chase.met = true; if (Math.abs(x - px(0, z)) < SIDE * .55) spotted('fear'); else { k.cue('fear', true); k.add(3); k.toast('+3', 'good'); k.FX.pick(); } } if (chase.z > z + 7) { chase.gone = true; dog.visible = false; } } }
      if (phase === 'calm') { man.feeling = 'still'; if (chase?.gone) chase = null; }
      if (clock <= 0 && !busy) spotted('time'); if (z <= 1.4 && !busy) won();
      const here = (o) => Math.abs(o.z - z) < .42 && Math.abs(px(o.l, o.z) - x) < .62;
      for (const f of set.fruit) if (!f.got && here(f)) { f.got = true; f.m.visible = false; k.add(f.n); k.FX.pick(); w.pop(f.m.position.x, .5, f.z, [0xffa91f, 0xffe08a], f.gold ? 26 : 7); if (mission.kind === 'take') { mission.have++; say(mission.done); if (mission.have >= mission.need) fulfil(); } if (f.gold) fulfil(); }
      for (const o of set.stuff) if (!o.hit && here(o)) { o.hit = true; safe = false; bump = .75; vel = 0; w.shake = .5; k.sfx('step2', .8); k.FX.bad(); clock -= 1.5; o.m.rotation.x = -.6; o.m.position.z -= .5; }
      if (set.key && !set.key.got && here(set.key)) { set.key.got = true; set.key.m.visible = false; k.sfx('chime', .5); k.add(2); w.pop(x, .8, z, [0xffc52e, 0xffffff], 12); }
      if (set.cage && !pet.free && set.key?.got && here(set.cage)) { pet.free = true; pet.feeling = 'happy'; set.cage.m.bars.visible = false; k.sfx('leaves', .5); fulfil(); }
    }
    // everybody moves
    turn = ease(turn, man.feeling === 'angry' ? 0 : Math.PI, 13, dt); man.g.rotation.y = turn; man.tick(dt); man.g.scale.setScalar(.56 * (caught ? 1.08 : 1)); if (chase && dog.visible) { dog.position.set(bendAt(chase.z), Math.abs(Math.sin(t * 13)) * .16, chase.z); dog.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 26 + (i > 1 ? 1.6 : 0)) * .9; }); dog.tail.rotation.y = Math.sin(t * 20) * .5; }
    wave += dt; bird.tick(dt, vel); const up = hop ? [Math.abs(Math.sin(t * 7.7)) * .5, wave < 1.4 ? Math.sin(wave / 1.4 * Math.PI) * 1.5 : 0, Math.min(2.6, wave * 1.9)][cheer] : bump > 0 ? Math.sin((bump / .75) * Math.PI) * .3 : 0; bird.g.position.set(x, up, z); bird.g.rotation.y = hop ? (cheer === 1 ? Math.PI + wave * 9 : ease(bird.g.rotation.y, 0, 9, dt)) : caught ? ease(bird.g.rotation.y, .4, 12, dt) : Math.PI - (px(lane, z) - x) * .5; bird.g.rotation.x = bump > 0 ? -.5 * (bump / .75) : 0;
    if (pet.g.visible) { pet.tick(dt); if (pet.free) { const q = pet.g.position; q.x = ease(q.x, x + .7, 3, dt); q.y = ease(q.y, 1.5 + Math.sin(t * 5) * .15, 3, dt); q.z = ease(q.z, z + .1, 4, dt); pet.g.rotation.y = Math.PI; } }
    if (vel > .6 && (stride += vel * dt) > .85) { stride = 0; k.FX.step(); } for (const f of set.fruit) f.m.rotation.y += dt * 2; if (set.key) set.key.m.rotation.y += dt * 2.4;
    if (set.drops) for (const p of set.drops) { p.y -= dt * 11; if (p.y < 0) p.y += 7; set.flat.set(p.i, [0, .02, .5, .02, p.x + bendAt(z), p.y, z + 5 - p.z]); } if (set.flies) for (const p of set.flies) { const a = .5 + Math.sin(t * 2 + p.p) * .5; set.glow.set(p.i, [0, .08 * a, .08 * a, .08 * a, p.x + Math.sin(t * .7 + p.p) * .8, p.y + Math.sin(t * 1.1 + p.p) * .3, p.z]); }
    bar.style.transform = `scaleX(${Math.max(0, clock / time)})`; w.drift(dt); if (caught) w.look(x * .5 + .5, 2, z + 3.2, x * .3 - .5, 1.4, -.6, 5, dt); else w.look(...view(), k.calm ? 30 : 7, dt);
  });
}
