// Auto Rush: two small birds sit on the roof and each one watches its own side of the road. Dust hides what is ahead. A happy
// voice means that bird's side is clear. A scared voice means it is blocked. The words never say which.
import { T, World, Being, ball, box, cloud, ease, group, halo, mat, mesh, tree } from '/world.js';

const LANE = 1.35, BEAKS = -.2;
/** A three-wheeled auto, seen from behind. */
function rickshaw() {
  const green = mat(0x1f9d61, { roughness: .35 }), yellow = mat(0xffc21f, { roughness: .4 }), dark = mat(0x1a2438, { roughness: .5 }), chrome = mat(0xe8eef5, { roughness: .2, metalness: .5 }), lamp = new T.MeshBasicMaterial({ color: 0xff4d3d }), g = new T.Group();
  const wheel = (x, z, r = .32) => { const w = group(mesh(new T.CylinderGeometry(r, r, .18, 24), 0x171c28), mesh(new T.CylinderGeometry(r * .5, r * .5, .2, 16), chrome)); w.rotation.z = Math.PI / 2; const h = group(w); h.position.set(x, r, z); return h; }, wheels = [wheel(-.68, .62), wheel(.68, .62), wheel(0, -1.12, .29)];
  g.add(box(1.5, .62, 1.75, green, 0, .66, .15, .14), box(1.52, .1, 1.78, chrome, 0, .42, .15, .04), box(1.42, .7, .16, dark, 0, 1.28, .95, .06), box(1.5, .2, 2.2, yellow, 0, 1.86, .02, .1), box(1.36, .1, 2.0, mat(0xffd65c), 0, 1.98, .02, .05), mesh(new T.CylinderGeometry(.42, .72, .9, 4, 1), green, 0, .78, -.98), box(1.1, .62, .06, mat(0x9fd8f2, { roughness: .1 }), 0, 1.4, -.98, .02));
  for (const s of [-1, 1]) g.add(box(.08, .78, .08, dark, s * .68, 1.46, .9, .02), box(.08, .78, .08, dark, s * .68, 1.46, -.9, .02), mesh(new T.SphereGeometry(.09, 14, 10), lamp, s * .58, .78, 1.04));
  g.add(box(.62, .2, .04, 0xffffff, 0, .62, 1.04, .02), box(.4, .05, .02, 0x16243b, 0, .62, 1.07, .01), ...wheels); g.wheels = wheels; return g;
}
/** What can block a lane. */
const BLOCK = [
  () => { const g = group(mesh(new T.CylinderGeometry(.85, .95, .05, 26), 0x2b2d36, 0, .03, 0)); for (const [x, z] of [[-.8, .5], [.8, .4], [0, -.9]]) g.add(mesh(new T.ConeGeometry(.2, .62, 18), 0xff6a2b, x, .34, z), mesh(new T.CylinderGeometry(.13, .16, .12, 18), 0xffffff, x, .36, z), box(.46, .06, .46, 0xff6a2b, x, .05, z, .02)); return g; },
  () => group(box(1.9, .3, .12, 0xffffff, 0, .95, 0, .03), ...[-.7, -.23, .23, .7].map((x) => box(.24, .32, .13, 0xe8403a, x, .95, 0, .02)), box(.1, 1, .1, 0x8b5a3a, -.8, .5, 0), box(.1, 1, .1, 0x8b5a3a, .8, .5, 0)),
  () => group(box(1.7, .16, 1.1, 0xa86a3d, 0, .72, 0, .03), ...[-1, 1].map((s) => { const w = mesh(new T.TorusGeometry(.36, .06, 10, 26), 0x4a2f20, s * .78, .4, 0); w.rotation.y = Math.PI / 2; return w; }), ...Array.from({ length: 9 }, (_, i) => ball(.2, [0xff8a2b, 0x62b84a, 0xe2483d][i % 3], -.6 + (i % 5) * .3, .95 + Math.floor(i / 5) * .24, (i % 2) * .3 - .15)))
];
const coin = () => { const c = mesh(new T.CylinderGeometry(.24, .24, .07, 26), mat(0xffc52e, { roughness: .25, metalness: .35, emissive: 0x6b4300, emissiveIntensity: .35 })); c.rotation.x = Math.PI / 2; return group(c); };

export default function auto(k) {
  const w = new World(k.canvas, { sky: 0xffd2a6, ground: 0xcdb27a, fov: 50, clear: 6.6, grass: 130, far: 52 }), s = w.scene, car = rickshaw(), birds = [new Being('bird', .235, { coat: 0xc4503a }), new Being('bird', .235, { coat: 0x3f86c9 })]; birds.forEach((b, i) => { b.g.position.set((i ? 1 : -1) * .42, 1.98, .55); b.g.rotation.y = (i ? 1 : -1) * BEAKS; car.add(b.g); }); s.add(car, box(6.2, .06, 130, 0x4b5160, 0, .01, -40, .01), box(.16, .08, 130, 0xf4efe2, -2.95, .02, -40, .01), box(.16, .08, 130, 0xf4efe2, 2.95, .02, -40, .01));
  // The street goes past in a loop: lane marks, houses, trees and lamps.
  const past = [], add = (o, x, z, len) => { o.position.x = x; o.position.z = z; o.len = len; past.push(o); s.add(o); };
  for (let i = 0; i < 16; i++) add(box(.16, .08, 1.7, 0xffffff, 0, .03, 0, .01), 0, 6 - i * 4, 64);
  const PAINT = [0xf2a65a, 0x74b9c9, 0xf6d365, 0x9ad0a0, 0xf28f8f, 0x8fa8e8];
  for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, h = 2.8 + (i * 7 % 5) * .7, c = PAINT[i % 6], g = group(box(3.2, h, 3.7, c, 0, h / 2, 0, .08), box(3.45, .18, 3.95, 0xfff3d6, 0, h, 0, .05), box(.1, 1.5, .85, 0x7a5238, -side * 1.62, .76, .9, .03), box(.1, .75, .8, 0xbfe6f7, -side * 1.62, h - 1, -.7, .03), box(.1, .75, .8, 0xbfe6f7, -side * 1.62, h - 1, .7, .03)); if (i % 3 === 0) { const a = box(.95, .08, 2.4, [0xe8503a, 0x2458c5][i % 2], -side * 2, 1.75, 0, .03); a.rotation.z = side * .28; g.add(a); } add(g, side * 6.4, 4 - i * 4.4, 61.6); }
  for (let i = 0; i < 8; i++) { const side = i % 2 ? -1 : 1, p = group(mesh(new T.CylinderGeometry(.05, .07, 3.1, 10), 0x39435a, 0, 1.55, 0), box(.7, .06, .06, 0x39435a, -side * .32, 3.08, 0), ball(.12, new T.MeshBasicMaterial({ color: 0xfff2c4 }), -side * .62, 3, 0)); add(p, side * 3.6, 2 - i * 7.7, 61.6); }
  for (let i = 0; i < 6; i++) add(tree(1.9 + (i % 3) * .3, [0x58b368, 0x79c257, 0x3f9c6b][i % 3]), (i % 2 ? 1 : -1) * 4.35, -2 - i * 10.3, 61.6);
  const dust = [-1, 1].map((side) => { const g = group(cloud(1.05, 0xe9c79a), cloud(.8, 0xf2d8b2), cloud(.9, 0xe0ba88)); g.children.forEach((c, i) => c.position.set([0, .5, -.45][i], .85 + i * .5, i * .5)); g.side = side; g.visible = false; s.add(g); return g; });
  const wall = new T.Group(), gold = Array.from({ length: 3 }, coin), smoke = Array.from({ length: 10 }, () => { const m = mesh(new T.PlaneGeometry(.7, .7), new T.MeshBasicMaterial({ map: halo(), transparent: true, opacity: 0, depthWrite: false })); m.castShadow = false; m.age = 9; s.add(m); return m; }); wall.visible = false; s.add(wall, ...gold); gold.forEach((c) => { c.visible = false; });
  let lane = -1, x = -LANE, gate = 0, speed = 7, z = 0, left = 0, open = 1, state = 'wait', at = .7, talk = null, who = 0, tilt = 0, row = 0, spin = 0, puff = 0, last = null;
  function next() {
    gate++; speed = Math.min(13, 7 + gate * .28); open = Math.random() < .5 ? -1 : 1; who = Math.random() < .5 ? 0 : 1; const side = who ? 1 : -1, e = side === open ? 'happy' : 'fear', list = k.voices[e], c = k.any(list.length > 1 ? list.filter((v) => v !== last) : list); last = c;
    talk = k.only(c); birds[who].level = () => talk?.level() || 0; left = Math.max(c.end * .75, c.onset + .5) + Math.max(.75, 2 - gate * .07); z = -left * speed; state = 'come';
    wall.clear(); wall.add(BLOCK[gate % BLOCK.length]()); wall.position.set(-open * LANE, 0, z); wall.visible = false; gold.forEach((g, i) => { g.position.set(open * LANE, .62, z - i * 1.3); g.visible = false; }); dust.forEach((d) => { d.position.set(d.side * LANE, 0, z + 1); d.visible = true; d.scale.setScalar(1); d.gone = 0; });
  }
  const go = (side) => () => { if (state === 'crash') return; if (lane !== side) k.sfx('pop', .25); lane = side; };
  k.pad.classList.add('two'); const pad = (id, side, key, mark) => k.button(id, `<span aria-hidden="true">${mark}</span>`, key, go(side)).b.setAttribute('aria-label', mark); pad('lf', -1, 'ArrowLeft', '◀'); pad('rt', 1, 'ArrowRight', '▶'); k.on(k.canvas, 'pointerdown', (e) => { if (!k.held()) go(e.clientX < innerWidth / 2 ? -1 : 1)(); });
  async function pass() {
    const ok = lane === open; birds[who].feeling = ok ? 'happy' : 'fear';
    if (ok) { row++; state = 'wait'; at = Math.max(.35, .8 - gate * .03); k.add(3); k.FX.pick(); if (row % 5 === 0) { k.add(5); k.FX.good(); k.toast(`+8`, 'good'); w.pop(open * LANE, 2, -1); } else k.toast('+3', 'good'); setTimeout(() => { birds.forEach((b) => { b.feeling = 'still'; }); }, 700); return; }
    row = 0; state = 'crash'; k.FX.bad(); k.sfx('skid', .5); k.sfx('bump', .8); w.shake = 1; navigator.vibrate?.(80); birds.forEach((b) => { b.feeling = 'fear'; }); k.toast(k.words('gmLost'), 'bad'); w.pop(-open * LANE, 1, -1, [0xff6a2b, 0xffffff, 0xe9c79a]); spin = 1;
    await k.wait(1500); if (!(await k.miss())) return; birds.forEach((b) => { b.feeling = 'still'; }); wall.visible = false; state = 'wait'; at = .5;
  }
  const seat = () => (w.cam.aspect < .8 ? [4.2, 8.2] : [3.3, 6.3]); { const [h, d] = seat(); w.look(0, h, d, 0, 1.3, -4); }
  w.run((dt) => {
    const v = state === 'crash' ? speed * Math.max(0, spin - .4) : speed; spin = Math.max(0, spin - dt * 1.4); const step = v * dt; w.grass.position.z = (w.grass.position.z + step) % 8;
    past.forEach((o) => { o.position.z += step; if (o.position.z > 12) o.position.z -= o.len; });
    if (state === 'wait') { at -= dt; if (at < 0 && k.alive()) next(); }
    if (state === 'come') { z += step; if (z > -1.1) pass(); }
    else z += step;
    if (gate) { wall.position.z = z; gold.forEach((g, i) => { g.position.z = z - i * 1.3; g.children[0].rotation.z += dt * 5; if (g.visible && lane === open && state !== 'crash' && g.position.z > -.6) { g.visible = false; w.pop(open * LANE, 1, -.4, [0xffc52e, 0xffe58a], 5); } }); const near = z > -5.2 && z < 6; dust.forEach((d) => { d.position.z = z + 1; if (near) d.gone = Math.min(1, d.gone + dt * 5); d.scale.setScalar(1 + d.gone * .5); d.position.y = d.gone * 2.5; d.visible = d.gone < 1 && z < 1; d.children.forEach((c, i) => { c.rotation.y += dt * (i + 1) * .3; }); }); if (near && !wall.visible) { wall.visible = true; if (z < -2) gold.forEach((g) => { g.visible = true; }); } if (z > 6) wall.visible = false; }
    const px = x; x = ease(x, lane * LANE, 11, dt); tilt = ease(tilt, (x - px) / Math.max(dt, .001) * -.045, 9, dt); const t = performance.now() / 1000; car.position.set(x, Math.abs(Math.sin(t * 17)) * .025, 0); car.rotation.set(0, tilt * -1.3 + (spin > 0 ? Math.sin(spin * 22) * .2 : 0), tilt); car.wheels.forEach((q) => { q.children[0].rotation.x += step * 3; });
    puff -= dt; if (puff < 0 && v > 1) { puff = .09; const m = smoke.reduce((a, b) => (b.age > a.age ? b : a)); m.age = 0; m.position.set(x + .5, .35, 1.2); } smoke.forEach((m) => { m.age += dt; m.position.z += dt * 3; m.position.y += dt * .5; m.scale.setScalar(.4 + m.age * 1.6); m.material.opacity = Math.max(0, .4 - m.age * .55); });
    birds.forEach((b, i) => { const on = talk && !talk.ended() && i === who; b.tick(dt); b.g.position.y = ease(b.g.position.y, on ? 2.2 : 1.98, 12, dt); b.g.scale.setScalar(ease(b.g.scale.x, on ? .36 : .25, 12, dt)); if (!on) b.level = () => 0; });
    const [h, d] = seat(); w.look(x * .35, h, d, x * .3, 1.35, -4, 8, dt); w.drift(dt);
  });
}
