// Kite Fight: clouds hide the rival kites. Your friend on the roof can see them. A happy voice means the high wind is free, so
// climb. A scared voice means trouble up there, so come down. Hold to climb, let go to sink.
import { T, World, Being, ball, box, cloud, ease, group, mat, mesh, star, tree } from '/world.js';

const HIGH = 5.6, LOW = 2.5, MID = 4.05;
function kite(a, b, size = 1) {
  const flat = (pts, c) => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return mesh(new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }), mat(c, { side: T.DoubleSide, roughness: .55 })); };
  const g = group(flat([[0, .8], [.62, .1], [0, .1]], a), flat([[0, .8], [-.62, .1], [0, .1]], b), flat([[0, .1], [.62, .1], [0, -.75]], b), flat([[0, .1], [-.62, .1], [0, -.75]], a), box(.03, 1.5, .03, 0x7a5238, 0, .03, .06, .01), box(1.2, .03, .03, 0x7a5238, 0, .1, .06, .01));
  g.tail = Array.from({ length: 7 }, (_, i) => { const t = box(.2 - i * .014, .13, .03, i % 2 ? a : b, 0, -.9 - i * .24, 0, .01); g.add(t); return t; }); g.scale.setScalar(size); return g;
}
export default function fly(k) {
  const w = new World(k.canvas, { sky: 0xffb9a0, ground: 0xc98f6a, fov: 46, grass: 0, hills: false, far: 80, sun: [9, 9, -44] }), s = w.scene, mine = kite(0xe8403a, 0xffcb3d, 1.05), pal = new Being('person', .5, { shirtTone: 0x2fb58f, collarTone: 0x1c8a6b });
  // The old town below, in two rows that move at different speeds.
  const roofs = [], C = [0xf2a65a, 0xe98a5b, 0xf6d365, 0xd9756a, 0x9cc7c0, 0xe7b48a];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const h = 1.1 + ((i * 7 + r * 3) % 5) * .3, g = group(box(3, h, 3, new T.Color(C[(i + r * 2) % 6]).multiplyScalar(r ? .82 : 1).getHex(), 0, h / 2, 0, .05), box(3.2, .16, 3.2, 0xfff0d8, 0, h, 0, .04), box(.6, .7, .08, 0x5d3b2a, -.6, h - .75, 1.5, .02), box(.6, .7, .08, 0x5d3b2a, .6, h - .75, 1.5, .02)); if (i % 3 === 1) g.add(mesh(new T.CylinderGeometry(.36, .36, .7, 18), 0x39435a, .8, h + .42, -.4)); if (i % 4 === 2) { const t = tree(1.2, 0x3f9c6b); t.position.set(1.7, 0, 1); g.add(t); } g.position.set(-14 + i * 3.4, -1.1, r ? -9 : -3.4); g.rate = r ? .32 : .6; roofs.push(g); s.add(g); }
  const home = group(box(4.2, 1.3, 3, 0xf6e3c0, 0, -.65, 0, .06), box(4.4, .14, 3.2, 0xffffff, 0, .02, 0, .04)); home.position.set(-2.9, .1, 1); s.add(home, pal.g, mine); pal.g.position.set(-2.55, .2, 1.4); pal.g.rotation.y = .55;
  const line = Array.from({ length: 18 }, () => { const o = box(.03, .03, 1, 0xffffff, 0, 0, 0, .005); o.castShadow = false; s.add(o); return o; }), haze = Array.from({ length: 7 }, (_, i) => { const c = cloud(.7 + (i % 3) * .3); c.position.set(-9 + i * 4, 7.6 + (i % 2) * 1.3, -14 - i); s.add(c); return c; });
  const bank = [HIGH, LOW].map((y) => { const g = group(cloud(1.25), cloud(1.05), cloud(1)); g.children.forEach((c, i) => c.position.set([-.7, .8, .1][i], [.1, -.1, .55][i], [.9, 1, .7][i])); g.y = y; g.visible = false; s.add(g); return g; });
  const foe = [kite(0x5b3fc4, 0xff5d73, 1.25), kite(0x2458c5, 0xffcb3d, 1.05)], stars = Array.from({ length: 3 }, () => mesh(star(.24, .08), mat(0xffc52e, { emissive: 0x7a4c00, emissiveIntensity: .4, roughness: .3 }))), foes = group(...foe); foe[1].position.set(1, .5, -.3); foes.visible = false; s.add(foes, ...stars); stars.forEach((o) => { o.visible = false; });
  let y = MID, vy = 0, up = false, gate = 0, x = 99, speed = 3.4, high = true, state = 'wait', at = .8, talk = null, row = 0, hurt = 0, gone = 1; const X = .2, t0 = performance.now();
  k.button('run', `<span>${k.t('gmFly')}</span>`, [' ', 'ArrowUp', 'Enter'], () => { up = true; k.sfx('flap', .22); }, () => { up = false; }); k.on(k.canvas, 'pointerdown', (e) => { e.preventDefault(); if (!k.held()) up = true; }); k.on(window, 'pointerup', () => { up = false; });
  function next() {
    gate++; speed = Math.min(6.4, 3.5 + gate * .15); high = k.rand() < .5; const e = high ? 'happy' : 'fear', list = k.voices[e], c = k.any(list); talk = k.only(c); pal.level = () => talk?.level() || 0;
    const time = Math.max(c.end * .8, c.onset + .6) + Math.max(1.15, 2.3 - gate * .07); x = X + time * speed; state = 'come'; gone = 0; bank.forEach((b) => { b.visible = true; b.scale.setScalar(1); }); foes.position.y = high ? LOW : HIGH; stars.forEach((o) => { o.visible = false; });
  }
  async function pass() {
    const ok = high ? y > MID : y < MID; k.cue(high ? 'happy' : 'fear', ok); state = 'wait'; at = Math.max(.4, .9 - gate * .03);
    if (ok) { row++; k.add(3); k.FX.pick(); k.toast(row % 5 ? '+3' : '+8', 'good'); if (row % 5 === 0) { k.add(5); k.FX.good(); } w.pop(X, y, .2, [0xffc52e, 0xffe58a, 0xffffff], 10); stars.forEach((o) => { o.visible = false; }); pal.feeling = 'happy'; setTimeout(() => { pal.feeling = 'still'; }, 700); return; }
    row = 0; state = 'cut'; hurt = 1; k.FX.bad(); k.sfx('snap', .7); w.shake = .8; navigator.vibrate?.(80); pal.feeling = 'sad'; k.toast(k.words('gmLost'), 'bad'); await k.wait(1500); if (!(await k.miss())) return; hurt = 0; y = MID; vy = 0; pal.feeling = 'still'; state = 'wait'; at = .5;
  }
  const cam = () => (w.cam.aspect < .8 ? [.35, 4.2, 14, .35, 3.45, 0] : [1.2, 3.9, 10.4, 1.2, 3.5, 0]); w.look(...cam());
  w.run((dt) => {
    const t = (performance.now() - t0) / 1000, go = state === 'cut' ? .6 : speed; if (state === 'wait') { at -= dt; if (at < 0 && k.alive()) next(); }
    vy = ease(vy, hurt ? -2.4 : up ? 3.3 : -2.5, 5.5, dt); y = Math.max(hurt ? -1 : 1.75, Math.min(6.6, y + vy * dt)); mine.position.set(X + Math.sin(t * 1.3) * .08, y + Math.sin(t * 2.2) * .06, .3); mine.rotation.set(0, Math.sin(t * 1.7) * .18, -.25 - vy * .06 + (hurt ? t * 5 : 0)); mine.tail.forEach((q, i) => { q.position.x = Math.sin(t * 5 - i * .7) * .07 * (i + 1); q.rotation.z = Math.sin(t * 5 - i * .7) * .3; });
    // The string hangs a little between the hand and the kite.
    const a = [-1.95, 1.75, 1.6], b = [mine.position.x, mine.position.y - .1, .35], at2 = (q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * .35, a[2] + (b[2] - a[2]) * q]; line.forEach((o, i) => { const p = at2(i / 18), n = at2((i + 1) / 18), v = new T.Vector3(...n); o.position.set((p[0] + n[0]) / 2, (p[1] + n[1]) / 2, (p[2] + n[2]) / 2); o.lookAt(v); o.scale.z = Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]) * 1.04; o.visible = !hurt || i < 5; });
    if (state !== 'cut') x -= go * dt; if (state === 'come' && x <= X) pass();
    const near = x < X + 4.6; if (near) gone = Math.min(1, gone + dt * 3.4); bank.forEach((g) => { g.position.set(x, g.y + gone * (g.y > MID ? 1.2 : -.6), 0); g.scale.setScalar(1 - gone * .75); g.visible = x < 14 && gone < 1; }); foes.visible = x < 14 && x > -11; foe.forEach((f) => f.scale.setScalar(gone > .15 ? 1.2 : .45)); // small and far while the cloud is there, large when it opens foes.position.x = x + .2; foe.forEach((f, i) => { f.rotation.z = .3 + Math.sin(t * 3 + i) * .25; f.tail.forEach((q, j) => { q.position.x = Math.sin(t * 6 - j * .7) * .06 * (j + 1); }); });
    stars.forEach((o, i) => { o.position.set(x + (i - 1) * .75, (high ? HIGH : LOW) + (i === 1 ? .18 : 0), .2); o.rotation.y = t * 3 + i; if (state === 'come' && gone > .15) o.visible = true; });
    roofs.forEach((g) => { g.position.x -= go * dt * g.rate; if (g.position.x < -19) g.position.x += 40.8; }); haze.forEach((c, i) => { c.position.x -= dt * (.25 + i * .04); if (c.position.x < -15) c.position.x += 30; });
    pal.look = [.5, .8]; pal.tick(dt); w.look(...cam(), 6, dt); w.drift(dt);
  });
}
