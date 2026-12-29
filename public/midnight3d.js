// The night village of Save Midnight: one street with lamps and paper lights. Bulbul walks from person to person, to the clock tower.
import { T, World, Being, ball, box, cloud, ease, group, halo, mat, mesh, star, tree } from '/world.js';
import { Batch, rickshaw } from '/street.js';

const AT = [0, 15, 30], TOWER = 46, BASE = ['angry', 'fear', 'sad'];
export function village(k) {
  const w = new World(k.canvas, { sky: 0x1c2a5e, ground: 0x3c5a72, fov: 40, light: .82, clear: 60, grass: 0, hills: true, far: 74, sun: null }), s = w.scene, lit = (c, r) => { const m = ball(r, new T.MeshBasicMaterial({ color: c })); m.castShadow = m.receiveShadow = false; return m; };
  w.key.color.set(0xcfdcff); w.hemi.color.set(0xb9c8ff);
  // The street, the houses with lit windows and the stars are drawn in a few goes.
  const bricks = new Batch('box'), glow = new Batch('box', { glow: true, shadow: false }), bulbs = new Batch('ball', { glow: true, shadow: false }), poles = new Batch('tube'), INK = [0x6b4c7a, 0x3f6d8f, 0x8a5a52, 0x4c7a68, 0x7a6a45], LIGHT = [0xffcb3d, 0xff7a66, 0x62d9b8, 0x83b8ff, 0xff9dd0];
  bricks.add(0x5a6378, 90, .06, 4.6, 20, .02, 1.2); for (let i = 0; i < 16; i++) bricks.add(0x8792a8, 1.5, .02, .16, -10 + i * 4.4, .065, 2.5);
  for (let i = 0; i < 17; i++) { const x = -13 + i * 4.3, h = 3 + ((i * 7) % 5) * .65; if (Math.abs(x - TOWER) < 3.6) continue; bricks.add(INK[i % 5], 3.9, h, 3, x, h / 2, -6.2); bricks.add(0x2c3350, 4.2, .22, 3.3, x, h + .1, -6.2); for (const dx of [-1, 1]) { const on = (i * 3 + dx) % 4 !== 0; glow.add(on ? 0xffd98a : 0x2b3560, .8, .95, .06, x + dx, h - 1.15, -4.68); } bricks.add(0x3a2b3f, .9, 1.7, .08, x, .85, -4.67); }
  for (let i = 0; i < 9; i++) { const x = -8 + i * 7.4; poles.add(0x39435a, .13, 4.4, .13, x, 2.2, -2.4); bulbs.add(0xffe2a0, .42, .42, .42, x, 4.45, -2.4); for (let j = 1; j < 12; j++) { const q = j / 12; bulbs.add(LIGHT[(i + j) % 5], .17, .17, .17, x + q * 7.4, 4.25 - Math.sin(q * Math.PI) * .9, -2.4); } }
  for (let i = 0; i < 90; i++) bulbs.add(0xe9eeff, .11 + (i % 3) * .05, .11, .11, ((i * 37) % 110) - 26, 11 + ((i * 13) % 19), -30);
  [bricks, glow, bulbs, poles].forEach((b) => b.build(s)); const moon = lit(0xfff3cf, 2.2); moon.position.set(12, 15, -34); s.add(moon);
  for (let i = 0; i < 4; i++) { const l = new T.PointLight(0xffd08a, 16, 11, 1.7); l.position.set([...AT, TOWER][i] - .6, 3.7, 2); s.add(l); }
  // ---- the three people
  const raju = new Being('person', .52, { shirtTone: 0xc78f3c, collarTone: 0x9b6b24 }), chinni = new Being('bird', .3, { coat: 0x4f8f7a }), nani = new Being('person', .5, { shirtTone: 0xa3436f, collarTone: 0x7a2c50, hairTone: 0xdedee6 }), who = [raju, chinni, nani];
  const auto = rickshaw(); auto.position.set(AT[0] + 2.35, 0, -.7); auto.rotation.y = -.75; s.add(auto); const wheel = (r) => group(mesh(new T.TorusGeometry(r, r * .2, 12, 30), mat(0xffc52e, { roughness: .3, metalness: .4 })), ...[0, 1, 2].map((i) => { const b = box(r * 1.9, r * .16, r * .12, 0xffc52e, 0, 0, 0, .01); b.rotation.z = (i * Math.PI) / 3; return b; })), gear = wheel(.42); gear.position.set(0, 2.45, .15); auto.add(gear);
  const wood = tree(2.7, 0x2f6b57), branch = box(1.9, .2, .34, 0x6b4a33, AT[1] + .2, 1.18, -.05, .05); wood.position.set(AT[1] + 1.35, 0, -.5); s.add(wood, branch);
  const shop = group(box(3.4, 2.9, 2, 0x7a4b5f, 0, 1.45, 0, .06), box(3.8, .2, 2.5, 0xffcb3d, 0, 2.98, .1, .05), box(2.6, .9, .3, 0x5b3646, 0, .45, 1.12, .04)); for (let i = 0; i < 5; i++) { const f = mesh(new T.CylinderGeometry(.27, .27, .08, 24), 0xffffff, -1.2 + i * .6, 2.05 + (i % 2) * .34, 1.06); f.rotation.x = Math.PI / 2; const h = box(.04, .19, .03, 0x16243b, -1.2 + i * .6, 2.12 + (i % 2) * .34, 1.13, .005); h.rotation.z = i; shop.add(f, h); } shop.position.set(AT[2] + 2.1, 0, -1.7); s.add(shop);
  raju.g.position.set(AT[0] + .35, 0, .35); chinni.g.position.set(AT[1] + .15, 1.28, 0); nani.g.position.set(AT[2] + .25, 0, .4); who.forEach((b, i) => { b.feeling = BASE[i]; b.look = [-.5, 0]; s.add(b.g); });
  // ---- the tower, with a face that really turns
  const face = document.createElement('canvas'); face.width = face.height = 256; const g = face.getContext('2d'), skin = new T.CanvasTexture(face); let shown = 708;
  const paint = (at) => { g.fillStyle = '#fff8e1'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate((i * Math.PI) / 6); g.fillStyle = '#16243b'; g.fillRect(-4, -112, 8, i % 3 ? 14 : 24); g.restore(); } for (const [a, l, t, c] of [[((at % 720) / 720) * 6.2832, 58, 14, '#16243b'], [((at % 60) / 60) * 6.2832, 92, 9, '#d2482a']]) { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); } skin.needsUpdate = true; }; paint(shown);
  const dial = new T.Mesh(new T.CircleGeometry(1.25, 48), new T.MeshBasicMaterial({ map: skin, fog: false })), tower = group(box(3.3, 8.2, 3, 0x8b6f9c, 0, 4.1, 0, .06), box(3.8, .35, 3.5, 0xffcb3d, 0, 8.3, 0, .05), mesh(new T.ConeGeometry(2.7, 2.6, 4), 0xc0503f, 0, 9.75, 0), box(1.2, 2.2, .1, 0x4a3350, 0, 1.1, 1.52, .04), dial); dial.position.set(0, 6.1, 1.53); tower.children[2].rotation.y = Math.PI / 4; tower.position.set(TOWER, 0, -3.6); s.add(tower); const shine = mesh(new T.PlaneGeometry(7, 7), new T.MeshBasicMaterial({ map: halo(), color: 0xffe2a0, transparent: true, opacity: .25, depthWrite: false, fog: false })); shine.castShadow = false; shine.position.set(TOWER, 6.1, -1.9); s.add(shine);
  // ---- Bulbul walks along with the lantern
  const hero = new Being('bird', .4), lamp = group(lit(0xffd36b, .16), box(.05, .42, .05, 0x39435a, 0, .3, 0, .01)); hero.g.position.set(-7, 0, 1.4); lamp.position.set(1.1, -1.4, .9); hero.m.all.add(lamp); s.add(hero.g);
  let goal = -1.65, at = 0, aim = AT[0], cam = null, talk = () => 0, end = false, hop = 0, ring = 0, sparks = 0; const gifts = [];
  const tall = () => w.cam.aspect < .8, view = () => (end ? (tall() ? [TOWER, 3.4, 15.5, TOWER, 4.9, -3] : [TOWER, 2.6, 11.5, TOWER, 4.4, -3]) : tall() ? [aim + .2, 2.8, 10.8, aim + .2, 2.75, 0] : [aim + .1, 2.4, 8.2, aim + .1, 2.15, 0]); w.look(-3, 3, 13, 0, 2.4, 0);
  w.run((dt) => {
    const t = performance.now() / 1000, d = goal - hero.g.position.x, v = Math.abs(d) > .05 ? Math.min(6.5, Math.abs(d) * 2.6 + .8) : 0; hero.g.position.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); hero.g.rotation.y = ease(hero.g.rotation.y, v > .5 ? 1.25 : .55, 7, dt); hero.tick(dt, v * .55); hop = Math.max(0, hop - dt);
    who.forEach((b, i) => { b.level = i === at && !end ? talk : () => 0; b.tick(dt); const base = i === 1 ? 1.28 : 0; b.g.position.y = base + (i === at && hop ? Math.abs(Math.sin(hop * 9)) * .5 : b.feeling === 'happy' && i < at ? Math.abs(Math.sin(t * 5 + i)) * .12 : 0); if (i === 1 && b.feeling === 'fear') b.g.rotation.z = Math.sin(t * 34) * .035; });
    if (end) { hero.level = talk; hero.feeling = 'happy'; } gear.rotation.z += dt * .6; ring = Math.max(0, ring - dt); shine.material.opacity = .25 + ring * .9 + (end ? .15 : 0);
    if (end) { shown = ease(shown, 720, 2.4, dt); paint(shown); } for (const o of gifts) { o.life += dt; o.m.position.set(o.x + (hero.g.position.x - o.x) * Math.min(1, o.life), 2.2 + Math.sin(Math.min(1, o.life) * Math.PI) * 1.3, 1); o.m.rotation.y += dt * 6; o.m.scale.setScalar(Math.max(.001, 1 - Math.max(0, o.life - .8) * 4)); }
    if (sparks > 0) { sparks -= dt; if (Math.random() < dt * 5) w.pop(TOWER + (Math.random() - .5) * 13, 6.5 + Math.random() * 5, -4 - Math.random() * 3, [LIGHT[Math.floor(Math.random() * 5)], 0xffffff, LIGHT[Math.floor(Math.random() * 5)]], 26); }
    cam = view(); w.look(...cam, 2.6, dt); w.follow(w.eye.x, 0); w.drift(dt);
  });
  return {
    async go(n) { at = n; aim = AT[n]; goal = AT[n] - 1.65; const until = Date.now() + 9000; while (Math.abs(hero.g.position.x - goal) > .5 && k.alive() && Date.now() < until) await k.wait(60); },
    feel(f) { (end ? hero : who[at]).feeling = f; }, mouth(f) { talk = f; },
    async win(sign) { hop = 1.4; who[at].feeling = 'happy'; hero.feeling = 'happy'; const m = at === 0 ? wheel(.34) : at === 1 ? group(mesh(new T.TorusGeometry(.17, .05, 10, 24), 0xffc52e, 0, .28, 0), box(.08, .5, .08, 0xffc52e, 0, -.08, 0, .02), box(.2, .07, .08, 0xffc52e, .1, -.28, 0, .02)) : mesh(star(.3, .1), mat(0xffc52e, { emissive: 0x7a4c00, emissiveIntensity: .4 })); s.add(m); gifts.push({ m, x: who[at].g.position.x, life: 0 }); if (at === 0) gear.visible = false; w.pop(who[at].g.position.x, 2.4, 1); await k.wait(1500); hero.feeling = 'still'; },
    async tower() { talk = () => 0; end = true; goal = TOWER - 2.6; at = 3; who.forEach((b, i) => { b.feeling = 'happy'; b.look = [0, 0]; b.g.position.set(TOWER - .7 + i * 1.7, 0, .5); }); const until = Date.now() + 6500; while (Math.abs(hero.g.position.x - goal) > .6 && k.alive() && Date.now() < until) await k.wait(60); },
    strike() { ring = .7; w.shake = .25; }, party() { sparks = 60; hop = 2; }
  };
}
