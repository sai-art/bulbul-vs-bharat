// Bulbul Grand Prix: a race through an Indian town that you drive by ear. Coloured smoke hides what is ahead. The bird on your
// roof can see it, and only its voice tells you what to do. Happy: the road is free, so boost. Angry: cows are crossing, so
// brake. Scared: something stands in your lane, so change it. Confused: oil on the road, so touch nothing. Its face stays
// blank until the answer is known, and the smoke looks the same every time.
import { T, World, Being, box, cloud, ease, group, halo, mat, mesh } from '/world.js';
import { Batch, cart, cone, cow, rickshaw } from '/street.js';

const LAPS = 3, LANE = 2.05, HALF = 3.5, CRUISE = 15.5, KINDS = ['happy', 'angry', 'fear', 'confused'];
const WAY = [[50, 0, 4], [50, 0, -11], [38, 0, -24], [20, 2.9, -14.5], [0, 6.3, 0], [-20, 2.9, 14.5], [-38, 0, 24], [-51, 0, 10], [-51, 0, -10], [-38, 0, -24], [-20, 0, -14.5], [0, 0, 0], [20, 0, 14.5], [37, 0, 25], [48, 0, 17]];
const SKINS = [[0x1f9d61, 0xffc21f], [0x2458c5, 0xf4efe2], [0xd6336c, 0xffd6e4], [0xf08c00, 0x3b2f63]], BIRDS = [0x7a5238, 0x3f86c9, 0x9c3f6a, 0x4c8c6b];

/** The road as a list of points, a third of a metre apart: where it is, which way it goes and how it bends. */
function lay() {
  const c = new T.CatmullRomCurve3(WAY.map((p) => new T.Vector3(...p)), true, 'centripetal'), n = 900, pts = Array.from({ length: n }, (_, i) => { const p = c.getPointAt(i / n); p.y = Math.max(0, p.y); return p; }), len = c.getLength(), step = len / n;
  const dir = pts.map((p, i) => { const q = pts[(i + 1) % n], o = pts[(i - 1 + n) % n], x = q.x - o.x, z = q.z - o.z, l = Math.hypot(x, z); return [x / l, z / l, (q.y - o.y) / l]; }), bend = dir.map((d, i) => { const e = dir[(i + 6) % n], b = dir[(i - 6 + n) % n]; return (b[0] * e[1] - b[1] * e[0]) / (12 * step); });
  /** The point at a distance s along the road and x metres to its right. */
  const at = (s, x = 0) => { const f = ((s % len) + len) % len / step, i = Math.floor(f) % n, j = (i + 1) % n, k = f - Math.floor(f), a = pts[i], b = pts[j], tx = dir[i][0] + (dir[j][0] - dir[i][0]) * k, tz = dir[i][1] + (dir[j][1] - dir[i][1]) * k; return { x: a.x + (b.x - a.x) * k - tz * x, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k + tx * x, tx, tz, yaw: Math.atan2(-tx, -tz), up: dir[i][2], bend: bend[i] }; };
  const near = (x, z, from = 0) => pts.reduce((m, p) => Math.min(m, p.y < from ? 99 : Math.hypot(p.x - x, p.z - z)), 99);
  return { len, at, near, n, step, pts };
}

/** The town: city on one side, a village on the other, a flyover between them and a market street below it. */
function build(w, way, d) {
  const s = w.scene, bricks = new Batch(), flat = new Batch('box', { shadow: false }), balls = new Batch('ball'), cones = new Batch('cone'), tubes = new Batch('tube'), lamps = new Batch('ball', { shadow: false, glow: true }), { at, len, near } = way, pick = (l) => l[Math.floor(d() * l.length)];
  // The road itself, one long ribbon.
  const n = 450, pos = new Float32Array(n * 6), idx = []; for (let i = 0; i < n; i++) { const l = at((i / n) * len, -HALF), r = at((i / n) * len, HALF); pos.set([l.x, l.y + .04, l.z, r.x, r.y + .04, r.z], i * 6); const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const road = new T.Mesh(g, mat(0x4c5263, { roughness: .95, side: T.DoubleSide })); road.receiveShadow = true; road.frustumCulled = false; s.add(road);
  for (let i = 0; i * 1.8 < len; i++) for (const side of [-1, 1]) { const p = at(i * 1.8, side * (HALF + .16)); flat.add(i % 2 ? 0xf6f2e8 : 0xe5484d, .34, .16, 1.8, p.x, p.y + .09, p.z, p.yaw, Math.atan(p.up)); }
  for (let i = 0; i * 4.2 < len; i++) for (const x of [-LANE / 2, LANE / 2]) { const p = at(i * 4.2, x); flat.add(0xe9edf5, .1, .02, 1.7, p.x, p.y + .055, p.z, p.yaw, Math.atan(p.up)); }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { const p = at(j * .45, -HALF + .22 + i * .437); flat.add((i + j) % 2 ? 0x16243b : 0xffffff, .43, .02, .45, p.x, p.y + .07, p.z, p.yaw); }
  // The flyover: deck, walls and pillars.
  for (let q = 0; q < len; q += 2) { const p = at(q); if (p.y < .5) continue; const tilt = Math.atan(p.up); bricks.add(0xcfd5e0, HALF * 2 + .9, .42, 2.05, p.x, p.y - .2, p.z, p.yaw, tilt); for (const side of [-1, 1]) { const e = at(q, side * (HALF + .5)); bricks.add(Math.round(q / 2) % 6 < 3 ? 0xffc21f : 0x16243b, .16, .55, 2.05, e.x, e.y + .3, e.z, e.yaw, tilt); } if (Math.round(q / 2) % 5 === 0 && p.y > 1.4) for (const side of [-1, 1]) { const e = at(q, side * 2.7); if (Math.hypot(e.x, e.z) > 9) tubes.add(0xaab3c4, .62, e.y, .62, e.x, e.y / 2 - .2, e.z); } }
  const tree = (x, z, h = 2.4 + d() * 1.4, leaf = pick([0x58b368, 0x79c257, 0x3f9c6b])) => { tubes.add(0x7a5238, .36, h, .36, x, h / 2, z); for (const [a, b, c, r] of [[0, .5, 0, 2.3], [-.8, .1, .2, 1.6], [.8, .15, -.1, 1.7], [.1, .1, .75, 1.6]]) balls.add(leaf, r, r, r, x + a, h + b, z + c); };
  const PAINT = [0xf2a65a, 0x74b9c9, 0xf6d365, 0x9ad0a0, 0xf28f8f, 0x8fa8e8, 0xe7b0d0];
  const house = (p, side) => { const h = 4 + Math.floor(d() * 4) * 1.5, c = pick(PAINT), W = 4.6, put = (col, a, b, e, dx, dy, dz, to = bricks) => { const q = p.yaw, X = p.x + Math.cos(q) * dx + Math.sin(q) * dz, Z = p.z - Math.sin(q) * dx + Math.cos(q) * dz; to.add(col, a, b, e, X, dy, Z, q); }; put(c, W, h, 5.4, 0, h / 2, 0); put(0xfff3d6, W + .3, .22, 5.7, 0, h, 0); const f = -side * (W / 2 + .03); put(0x7a5238, .1, 1.7, 1, f, .85, 1.5); for (let y = 2.4; y < h - .6; y += 1.5) for (const z of [-1.5, .1, 1.7]) put(d() < .3 ? 0xfff0b0 : 0xbfe6f7, .1, .85, .8, f, y, z, flat); if (d() < .5) put(pick([0xe8503a, 0x2458c5, 0x1f9d61]), 1.4, .1, 2.6, f - side * .7, 2.05, -1.2); if (d() < .4) tubes.add(0x39435a, 1.1, 1.1, 1.1, p.x, h + .6, p.z); };
  const hut = (p) => { const c = pick([0xf3d9b1, 0xe9c79a, 0xf6e3c0]); bricks.add(c, 3.4, 2, 3.2, p.x, 1, p.z, p.yaw); cones.add(0xb9803f, 5.6, 1.9, 5.6, p.x, 2.9, p.z, p.yaw); bricks.add(0x7a5238, 1, 1.4, .1, p.x + Math.sin(p.yaw) * 1.62, .7, p.z + Math.cos(p.yaw) * 1.62, p.yaw); };
  const stall = (p) => { const c = pick([0xe8503a, 0x2458c5, 0x1f9d61, 0x8d5bb5]); bricks.add(0xa86a3d, 2.4, .9, 1.2, p.x, .45, p.z, p.yaw + Math.PI / 2); for (let i = -2; i < 3; i++) bricks.add(i % 2 ? 0xffffff : c, .5, .08, 1.9, p.x + Math.cos(p.yaw + Math.PI / 2) * i * .5, 2.3, p.z - Math.sin(p.yaw + Math.PI / 2) * i * .5, p.yaw + Math.PI / 2); for (let i = 0; i < 6; i++) balls.add(pick([0xff8a2b, 0x62b84a, 0xe2483d, 0xffcb3d]), .34, .34, .34, p.x + (d() - .5) * 1.1, 1.05, p.z + (d() - .5) * 1.1); };
  for (let q = 4; q < len - 3; q += 6.4) for (const side of [-1, 1]) {
    const mid = at(q); if (mid.y > .4) continue; const market = Math.hypot(mid.x, mid.z) < 27, far = side * (market ? 6 : 8.2 + d() * 1.6), p = at(q, far), room = near(p.x, p.z); if (room < (market ? 5.2 : 6.9)) { const t = at(q, side * 5.3); if (near(t.x, t.z) > 4.9 && d() < .6) balls.add(0x58b368, 1.3, 1, 1.3, t.x, .4, t.z); continue; }
    if (market) stall(p); else if (mid.x > 0) house(p, side); else if (d() < .45) hut(p); else tree(p.x, p.z);
  }
  for (let i = 0; i < 70; i++) { const x = (d() - .5) * 150, z = (d() - .5) * 100; if (near(x, z) > (x > 0 ? 15 : 9)) tree(x, z); }
  // Paper flags and lamps over the market, and an arch at the start.
  for (let q = 0; q < len; q += 7) { const p = at(q); if (p.y > .2 || Math.hypot(p.x, p.z) > 30 || Math.hypot(p.x, p.z) < 8) continue; for (let i = -6; i <= 6; i++) { const f = at(q, i * .72), y = 7.4 + (i / 6) ** 2 * .8; flat.add([0xe8503a, 0xffcb3d, 0x1f9d61, 0x2458c5, 0xd6336c][(i + 12) % 5], .44, .5, .03, f.x, y, f.z, f.yaw); } for (const side of [-1, 1]) { const f = at(q, side * 4.6); tubes.add(0x39435a, .14, 8.4, .14, f.x, 4.2, f.z); } }
  for (let q = 10; q < len; q += 17) { const p = at(q, 4.5), o = at(q, 3.7); if (p.y > .3 || near(p.x, p.z) < 4.2) continue; tubes.add(0x39435a, .12, 4.2, .12, p.x, 2.1, p.z); bricks.add(0x39435a, .9, .08, .08, (p.x + o.x) / 2, 4.2, (p.z + o.z) / 2, p.yaw); lamps.add(0xfff2c4, .34, .26, .34, o.x, 4.1, o.z); }
  for (const side of [-1, 1]) { const p = at(.4, side * 4.3); bricks.add(0x2458c5, .5, 5.4, .5, p.x, 2.7, p.z, p.yaw); } for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) { const p = at(.4, -4.25 + i * .5); bricks.add((i + j) % 2 ? 0x16243b : 0xffffff, .5, .5, .3, p.x, 5.1 + j * .5, p.z, p.yaw); }
  [bricks, flat, balls, cones, tubes, lamps].forEach((b) => b.build(s));
}

export default function prix(k) {
  const w = new World(k.canvas, { sky: 0x9fd6f5, ground: 0x9ccf83, fov: 54, grass: 0, far: 96, sun: [-20, 15, -40] }), s = w.scene, way = lay(), { at, len } = way, goal = len * LAPS, d = k.dice('town'); build(w, way, d);
  // ---- the plan of the race. The same number gives the same race, for a friend and for a room.
  const bag = (list, r) => list.map((e) => [r(), e]).sort((a, b) => a[0] - b[0]).map(([, e]) => e), pr = k.dice('plan'), odd = k.voices.confused?.length ? 'confused' : 'happy', plan = [];
  for (let lap = 0; lap < LAPS; lap++) { const kinds = lap ? bag(lap > 1 ? [odd, 'happy', 'angry', 'fear'] : ['happy', 'angry', 'fear', pr() < .5 ? 'angry' : 'fear'], pr) : bag(['happy', 'angry', 'fear'], pr).concat('happy'); kinds.forEach((e, i) => plan.push({ e, s: (lap + .1 + i * .235 + pr() * .03) * len })); }
  const gold = new Batch('tube', { shadow: false }), coins = []; for (let i = 0; i < 9; i++) { const q = (i + .35 + pr() * .3) / 9 * len, lane = Math.floor(pr() * 3) - 1; for (let j = 0; j < 4; j++) coins.push({ s: (q + j * 1.7) % len, x: lane * LANE, lap: -1, i: gold.add(0xffc52e, .56, .08, .56, 0, -5, 0) }); } gold.build(s); gold.mesh.material.emissive = new T.Color(0x6b4300); gold.mesh.material.roughness = .3;
  const posts = Array.from({ length: 5 }, (_, i) => { const o = { s: (i + .12 + pr() * .2) / 5 * len, x: (Math.floor(pr() * 3) - 1) * LANE, lap: -1, m: cone() }, p = at(o.s, o.x); o.m.position.set(p.x, p.y + .04, p.z); s.add(o.m); return o; }), jump = { s: .205 * len, x: (Math.floor(pr() * 3) - 1) * LANE, lap: -1 };
  { const p = at(jump.s, jump.x), m = box(1.7, .5, 2.2, 0xffcb3d, 0, .1, 0, .04), g = group(m, ...[-.6, 0, .6].map((z) => box(1.5, .02, .22, 0xe8503a, 0, .37, z, .01))); g.children.forEach((c) => { c.rotation.x = .22; }); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; s.add(g); }
  // ---- cars
  const drive = (skin, coat) => { const car = rickshaw(...SKINS[skin % 4]), b = new Being('bird', .27, { coat }); b.g.position.set(0, 2.02, .2); car.add(b.g); s.add(car); return { car, b, x: 0, s: 0, v: 0, roll: 0 }; }, room = k.room, me = drive(room ? room.coat : 0, BIRDS[0]), GRID = [[0, 0], [-1, 3.4], [1, 6.8], [0, 10.2]], rivals = [];
  const pilot = me.b; pilot.g.scale.setScalar(.36); pilot.g.rotation.y = Math.PI * .92;
  // A friend's earlier race drives along as a see-through car. The others are computer birds, and only a live room has real people.
  const ghost = k.rivals[0]; if (ghost) { const o = drive(2, BIRDS[2]); o.trace = ghost.trace; o.name = ghost.name || k.words('duFr'); o.car.traverse((m) => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = .5; m.castShadow = false; } }); rivals.push(o); }
  if (!room) for (let i = rivals.length; i < 3; i++) { const o = drive(i + 1, BIRDS[i + 1]); o.bot = 14.9 + i * .75; o.way = i * 2.1; rivals.push(o); }
  const start = room ? room.coat : 3; me.s = -GRID[start][1] - 1.5; me.x = GRID[start][0] * LANE; let lane = GRID[start][0]; if (room?.resume) me.s = room.resume; let slot = 0; rivals.forEach((o) => { if (slot === start) slot++; o.s = -GRID[slot][1] - 1.5; o.x = o.at = GRID[slot][0] * LANE; slot++; });
  // ---- what the smoke hides
  const smoke = group(...Array.from({ length: 7 }, (_, i) => { const c = cloud(1.2 + (i % 3) * .2, [0xf5c3d9, 0xc9d8ff, 0xffe3a8][i % 3]); c.position.set(-3.3 + i * 1.1, 1 + (i % 2) * 1.1, (i % 3) * .7 - .7); return c; })), herd = group(...[0, 1, 2].map((i) => { const c = cow([0xfaf3e6, 0xd8b48a, 0xfaf3e6][i]); c.position.set(-2.7 + i * 2.7, 0, (i % 2) * .5); return c; })), block = cart(), oil = mesh(new T.CircleGeometry(2.6, 30), mat(0x20242f, { roughness: .12, metalness: .3 })); oil.rotation.x = -Math.PI / 2; oil.scale.y = .7; oil.position.y = .07; const oily = group(oil); [smoke, herd, block, oily].forEach((o) => { o.visible = false; s.add(o); });
  const set = (o, q, x) => { const p = at(q, x); o.position.set(p.x, p.y + .03, p.z); o.rotation.y = p.yaw; o.visible = true; };
  const fire = [-.42, .42].map((x) => { const f = mesh(new T.ConeGeometry(.16, .9, 12), new T.MeshBasicMaterial({ color: 0xffa31f }), x, .5, 1.5); f.rotation.x = Math.PI / 2; f.castShadow = false; f.visible = false; me.car.add(f); return f; }), puffs = Array.from({ length: 16 }, () => { const m = mesh(new T.PlaneGeometry(.8, .8), new T.MeshBasicMaterial({ map: halo(), transparent: true, opacity: 0, depthWrite: false })); m.castShadow = false; m.age = 9; s.add(m); return m; });
  // ---- the panel: place, lap, speed, boost and a small map
  const hud = document.createElement('div'); hud.className = 'race'; hud.innerHTML = `<div class="rplace"><b></b><small></small></div><div class="rlap"></div><canvas width="168" height="112" aria-hidden="true"></canvas><div class="rgas"><div class="rboost"><i></i><i></i><i></i></div><b class="rspeed"></b><small>km/h</small></div>`; k.box.append(hud); const $h = (q) => hud.querySelector(q), map = $h('canvas').getContext('2d'), spot = (o) => { const p = at(o.s, 0); return [84 + p.x * 1.42, 56 + p.z * 1.75]; };
  const base = document.createElement('canvas'); base.width = 168; base.height = 112; { const g = base.getContext('2d'); g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 90; i++) g.lineTo(...spot({ s: (i / 90) * len })); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#9fb0c9'; g.stroke(); }
  // ---- the player
  let phase = 'grid', ms = 0, charge = .34, rush = 0, nitro = 0, braking = false, spin = 0, wob = 0, hopV = 0, hopY = 0, done = 0, ev = null, talk = null, step = 0, hot = 0, got = 0, row = 0, slow = 1, drawn = 0, puff = 0, place = 4, lapAt = 0, best = 0, saved = 0, ran = false; const trace = [], motor = k.engine(), key = { steer: false, boost: false, brake: false };
  let acted = false, right = 0, asked = 0; const touch = (what) => { acted = true; if (ev && ev.t0 !== undefined) ev[what] = true; };
  const steer = (by) => { if (phase !== 'go' || spin > 0) return; const to = Math.max(-1, Math.min(1, lane + by)); if (to === lane) return; lane = to; touch('steer'); k.sfx('pop', .2); };
  const boost = () => { if (phase !== 'go' || spin > 0) return; touch('boost'); if (ev?.e === 'happy' && talk && talk.time() > talk.clip.onset) { rush = 2.1; k.sfx('good', .4); return; } if (charge >= .333) { charge -= .3333; nitro = 1.15; k.sfx('flap', .5); } };
  const pad = (id, label, keys, down, up) => k.button(id, label, keys, down, up).b; k.pad.classList.add('drive');
  pad('lf', '<span aria-hidden="true">◀</span>', ['ArrowLeft', 'a'], () => steer(-1)).setAttribute('aria-label', '◀'); const mid = document.createElement('div'); mid.className = 'mid'; k.pad.append(mid);
  mid.append(pad('bst', `<span>${k.t('pxB')}</span>`, ['ArrowUp', 'w', ' '], boost), pad('brk', `<span>${k.t('pxK')}</span>`, ['ArrowDown', 's'], () => { braking = true; if (phase === 'go') { touch('brake'); if (ev?.e === 'angry' && talk && !ev.hit) { ev.hit = true; const t = Math.round((talk.time() - talk.clip.onset) * 1000); if (t > 80 && t < 3000) k.react.push(t); } } }, () => { braking = false; })); pad('rt', '<span aria-hidden="true">▶</span>', ['ArrowRight', 'd'], () => steer(1)).setAttribute('aria-label', '▶');
  let sx = null; k.on(k.canvas, 'pointerdown', (e) => { sx = e.clientX; }); k.on(k.canvas, 'pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 34) steer(Math.sign(e.clientX - sx)); sx = null; });

  const hope = [1.75, 1.4, 1.15];
  function speak(q) {
    const list = k.voices[q.e] || [], lap = Math.floor(q.s / len), c = k.any(list, k.dice(`v${step}`)); step++; if (!c) return; ev = { ...q, lane, t0: undefined }; talk = k.only(c); if (!talk) { ev = null; return; } pilot.level = () => talk?.level() || 0; ev.at = q.s + (CRUISE + lap) * (c.end + hope[Math.min(2, lap)] * .72); set(smoke, ev.at + 3, 0); smoke.scale.setScalar(1); smoke.gone = 0; [herd, block, oily].forEach((o) => { o.visible = false; });
  }
  /** The car has reached the smoke. Did the player do what the voice asked for? */
  function meet() {
    const e = ev.e, ok = { happy: ev.boost && rush > 0, angry: me.v < 9.2, fear: lane !== ev.lane, confused: !ev.steer && !ev.boost && !ev.brake }[e]; k.cue(e, ok && acted); asked++; if (ok && acted) right++; pilot.feeling = e; setTimeout(() => { pilot.feeling = 'still'; }, 1100); const was = ev; ev = null;
    if (e === 'angry') { set(herd, was.at + 4.4, 0); herd.off = 0; } if (e === 'fear') set(block, was.at + 2.6, was.lane * LANE); if (e === 'confused') set(oily, was.at + 2.2, 0);
    if (ok && !acted) return; // nobody is driving: keeping still by chance earns nothing
    if (ok) { row++; k.add(20); k.toast('+20', 'good'); k.FX.good(); if (e === 'angry') rush = 1.3; if (e === 'fear') nitro = 1; if (e === 'happy') { rush = 2.3; w.shake = .3; const p = at(me.s, me.x); w.pop(p.x, p.y + 1.6, p.z); } if (row && row % 4 === 0) { charge = 1; } return; }
    row = 0; if (e === 'happy') return; // a boost that nobody used costs only time
    k.toast(k.words(e === 'confused' ? 'pxN' : 'gmLost'), 'bad'); navigator.vibrate?.(80); if (e === 'confused') { wob = 1.3; me.v *= .5; k.sfx('skid', .6); return; } spin = 1.45; rush = nitro = 0; w.shake = 1; k.FX.bad(); k.sfx('bump', .8); k.sfx('horn', .4); const p = at(me.s, me.x); w.pop(p.x, p.y + 1, p.z, [0xffffff, 0xffcb3d, 0xe8503a]);
  }
  async function over() {
    phase = 'end'; done = ms; k.hush(); slow = k.calm ? 1 : .28; k.sfx('cheer', .6); if (place === 1) k.FX.good(); const lap = Math.min(best || 1e9, ms - lapAt), old = k.store.get('races', []), top = Math.min(...old.map((r) => r[0]), 1e9), t = Math.round(ms); k.more.ms = t; k.more.place = place; k.trace = trace.slice(0, 500);
    const heard = asked ? right / asked : 0; /* place and time count as far as the player listened */ k.add(Math.round((([60, 40, 20, 0][place - 1] || 0) + Math.max(0, (105 - t / 1000) * 3)) * heard)); k.stat(k.t('pxPl'), `${place} / ${rivals.length + 1}`, place === 1); k.stat(k.t('pxTm'), k.clock(t), t < top); k.stat(k.t('pxLapB'), k.clock(Math.round(lap))); k.stat(k.t('pxCn'), got); if (top < 1e9) k.stat(k.t('pxBest'), k.clock(Math.min(top, t))); k.store.set('races', [...old, [t, place]].slice(-20)); room?.finish({ s: me.s, x: me.x * 100, v: 0, ms: t, score: k.score });
    k.toast(k.clock(t), 'good'); const p = at(me.s, me.x); if (place === 1) w.pop(p.x, p.y + 2.4, p.z, undefined, 34); pilot.feeling = place < 3 ? 'happy' : 'still'; await k.wait(1500); slow = 1; await k.wait(1500); if (k.alive()) k.end();
  }
  (async () => {
    if (room) { while (room.until() > 2650 && k.alive()) await new Promise((r) => { setTimeout(r, 40); }); if (room.until() > 600) k.count(k.words('pxGo')); while (room.until() > 0 && k.alive()) await new Promise((r) => { setTimeout(r, 16); }); if (room.until() < -4000) ms = -room.until(); }
    else { await k.wait(500); await k.count(k.words('pxGo')); }
    if (k.alive()) { phase = 'go'; ran = true; while (step < plan.length && plan[step].s < me.s) step++; }
  })();

  const tall = () => w.cam.aspect < .8;
  const show = (o, dt, lead = 0) => { const p = at(o.s, o.x), v = o.v; o.roll = ease(o.roll, Math.max(-.16, Math.min(.16, p.bend * v * .09)), 6, dt); o.car.position.set(p.x, p.y + .04 + (o.hop || 0), p.z); o.car.rotation.set(0, 0, 0); o.car.rotation.order = 'YXZ'; o.car.rotation.y = p.yaw - p.bend * v * .045 + (o.turn || 0); o.car.rotation.x = Math.atan(p.up) + (o.hop ? .1 : 0); o.car.rotation.z = o.roll + (o.lean || 0); o.car.wheels.forEach((q) => { q.children[0].rotation.x += v * dt * 2.6; }); o.b.tick(dt); return p; };
  function camera(dt, p) {
    if (phase === 'end' && slow < 1) { const c = at(me.s + 7, 5.6), q = at(me.s, me.x); return w.look(c.x, q.y + 1.5, c.z, q.x, q.y + 1.3, q.z, 5, dt); }
    const back = tall() ? 8.4 : 7.2, up = tall() ? 4.7 : 3.7, m = at(me.s, me.x * .72), h = at(me.s + 9, me.x * .4), c = { x: m.x - m.tx * back, y: at(me.s - back).y, z: m.z - m.tz * back }, a = { x: m.x + (m.tx * 9) * .62 + (h.x - m.x) * .38, y: h.y, z: m.z + (m.tz * 9) * .62 + (h.z - m.z) * .38 }; if (phase === 'grid' && !k.calm) { const t = Math.min(1, performance.now() / 1e3 - born) ** .6, o = at(me.s + 6 - t * (6 + back), 5.5 * (1 - t) + me.x * .62 * t); return w.look(o.x, p.y + 1.6 + t * (up - 1.6), o.z, a.x * t + p.x * (1 - t), p.y + 1.3, a.z * t + p.z * (1 - t)); }
    w.look(c.x, c.y + up, c.z, a.x, a.y + 1.25, a.z, k.calm ? 40 : 13, dt); w.cam.fov = ease(w.cam.fov, w.fov + (tall() ? 14 : 0) + (rush > 0 && !k.calm ? 11 : nitro > 0 ? 6 : 0), 5, dt); w.cam.updateProjectionMatrix();
  }
  const born = performance.now() / 1e3; { const p = at(me.s, me.x), c = at(me.s + 6, 5.5); w.look(c.x, p.y + 1.6, c.z, p.x, p.y + 1.3, p.z); }
  w.run((real) => {
    const dt = real * slow, lap = Math.max(0, Math.floor(me.s / len)), go = phase === 'go', cruise = CRUISE + Math.min(2, lap);
    if (go) { ms = room ? -room.until() : ms + dt * 1000; while (trace.length / 2 * 500 < ms && trace.length < 498) trace.push(Math.max(0, Math.round(me.s * 10)), Math.round(me.x * 10) + 50); }
    // speed
    rush = Math.max(0, rush - dt); nitro = Math.max(0, nitro - dt); spin = Math.max(0, spin - dt); wob = Math.max(0, wob - dt); const p0 = at(me.s, me.x), inside = Math.abs(p0.bend) > .03 && Math.sign(p0.bend) === Math.sign(lane) && lane !== 0;
    const want = phase === 'grid' ? 0 : phase === 'end' ? 6 : spin > 0 ? 2 : braking ? (ev?.e === 'angry' ? 7.6 : 3) : rush > 0 ? 27 : nitro > 0 ? 22 : cruise; me.v = ease(me.v, want, spin > 0 ? 5 : braking ? 3.4 : want > me.v ? (rush > 0 ? 3.4 : 1.7) : 1.6, dt); me.s += me.v * dt; const px = me.x; me.x = ease(me.x, lane * LANE, 9, dt); me.lean = ease(me.lean || 0, (me.x - px) / Math.max(dt, .001) * -.03, 9, dt);
    me.turn = spin > 0 ? (1.45 - spin) / 1.45 * Math.PI * 2 : wob > 0 ? Math.sin(wob * 13) * .42 * Math.min(1, wob) : ((me.x - px) / Math.max(dt, .001)) * -.035; if (hopY > 0 || hopV > 0) { hopY = Math.max(0, hopY + hopV * dt); hopV -= 17 * dt; if (!hopY) { hopV = 0; k.sfx('bump', .35); w.shake = .35; } } me.hop = hopY;
    if (go && inside && me.v > 12 && !braking) { charge = Math.min(1, charge + dt * .16); if ((hot -= dt) < 0) { hot = .06; const m = puffs.reduce((a, b) => (b.age > a.age ? b : a)), q = at(me.s - .9, me.x - Math.sign(lane) * .6); m.age = 0; m.position.set(q.x, q.y + .3, q.z); } }
    // the voice and what it was about
    if (go && !ev && step < plan.length && me.s >= plan[step].s) speak(plan[step]); if (ev) { if (ev.t0 === undefined && talk.time() >= talk.clip.onset) { ev.t0 = 1; ev.lane = lane; } if (me.s > ev.at - 5) smoke.gone = Math.min(1, smoke.gone + dt * 5); if (me.s >= ev.at) meet(); } else if (smoke.visible) { smoke.gone = Math.min(1, smoke.gone + dt * 5); }
    if (smoke.visible) { smoke.scale.setScalar(1 + smoke.gone * .4); smoke.children.forEach((c, i) => { c.rotation.y += dt * .3; c.position.y = 1 + (i % 2) * 1.1 + smoke.gone * 4; }); if (smoke.gone >= 1) smoke.visible = false; }
    if (herd.visible) { herd.off += dt * 2.6; herd.children.forEach((c, i) => { c.position.x = -2.7 + i * 2.7 + herd.off; c.legs.forEach((l, j) => { l.rotation.z = Math.sin(herd.off * 5 + j * 2) * .4; }); c.visible = c.position.x < 9; }); if (herd.off > 14) herd.visible = false; }
    // coins, cones and the ramp
    if (go) {
      const q = ((me.s % len) + len) % len; for (const c of coins) if (c.lap !== lap && Math.abs(c.s - q) < .9 && Math.abs(c.x - me.x) < .95 && hopY < 1.2) { c.lap = lap; got++; charge = Math.min(1, charge + .09); if (acted) k.add(2); k.FX.pick(); }
      for (const c of posts) if (c.lap !== lap && Math.abs(c.s - q) < .9 && Math.abs(c.x - me.x) < .9 && hopY < .5) { c.lap = lap; me.v *= .62; w.shake = .5; k.sfx('bump', .6); c.fly = 1; } if (jump.lap !== lap && Math.abs(jump.s - q) < 1 && Math.abs(jump.x - me.x) < .9) { jump.lap = lap; hopV = 6.4; hopY = .3; if (acted) { k.add(5); k.toast('+5', 'good'); } k.sfx('flap', .5); }
      if (lap > saved) { best = Math.min(best || 1e9, ms - lapAt); lapAt = ms; saved = lap; if (lap < LAPS) { k.toast(`${k.words('pxLap')} ${lap + 1} / ${LAPS}`); k.sfx('chime', .4); } } if (me.s >= goal) over();
    }
    const near = me.s, t = performance.now() / 1000; for (const c of coins) { let q = c.s - (((near % len) + len) % len); if (q < -len / 2) q += len; const on = c.lap !== lap && q > -4 && q < 70; if (on || c.on) { const p = at(c.s, c.x); gold.set(c.i, on ? [0, .56, .08, .56, p.x, p.y + .62, p.z, p.yaw + t * 3, Math.PI / 2] : [0, 0, 0, 0, 0, -5, 0]); } c.on = on; }
    for (const c of posts) if (c.fly) { c.fly -= dt; c.m.position.y += (c.fly > .5 ? 6 : -4) * dt; c.m.rotation.x += dt * 9; if (c.fly <= 0) { c.fly = 0; const p = at(c.s, c.x); c.m.position.set(p.x, p.y + .04, p.z); c.m.rotation.x = 0; } }
    // the others
    if (room) { const list = room.others(); for (const o of list) { let r = rivals.find((q) => q.id === o.id); if (!r) { r = drive(o.coat, BIRDS[o.coat]); r.id = o.id; r.x = GRID[o.coat][0] * LANE; r.s = -GRID[o.coat][1] - 1.5; rivals.push(r); } r.name = o.name; r.ms = o.ms; r.v = o.v; const to = phase === 'grid' && !o.s ? r.s : o.s; r.s = Math.abs(to - r.s) > 25 ? to : ease(r.s, to, 5, real); r.x = ease(r.x, o.s ? o.x : r.x, 6, real); r.hide = o.gone; } room.tick({ s: Math.max(0, me.s), x: me.x * 100, v: go ? me.v * 10 : 0 }); }
    for (const o of rivals) {
      if (o.trace && ran) { const f = ms / 500, i = Math.min(o.trace.length / 2 - 2, Math.floor(f)), q = Math.min(1, f - i), a = o.trace; if (i >= 0) { const s0 = a[i * 2] / 10, s1 = a[i * 2 + 2] / 10, end = f > a.length / 2 - 1; o.v = (s1 - s0) * 2; o.s = end ? o.s + 6 * dt : s0 + (s1 - s0) * q; o.x = (a[i * 2 + 1] - 50 + (a[i * 2 + 3] - a[i * 2 + 1]) * q) / 10; } }
      if (o.bot && phase !== 'grid') { const gap = o.s - me.s, want2 = (o.bot + Math.sin(t * .6 + o.way) * 1.3) * (gap > 26 ? .9 : gap < -26 ? 1.1 : 1); o.v = ease(o.v, want2, 1.6, dt); o.s += o.v * dt; if ((o.think = (o.think ?? 2) - dt) < 0) { o.think = 2 + Math.random() * 3; o.at = (Math.floor(Math.random() * 3) - 1) * LANE; } if (Math.abs(gap) < 3.2 && Math.abs(o.at - lane * LANE) < 1) o.at = lane > 0 ? -LANE : LANE * (lane < 0 ? 1 : -1); o.x = ease(o.x, o.at, 2.6, dt); }
      if (o.s >= goal && !o.ms) o.ms = o.trace ? ms : ms; o.car.visible = !o.hide && Math.abs(o.s - me.s) < 95; if (o.car.visible) show(o, dt);
    }
    if (phase !== 'end') place = 1 + rivals.filter((o) => (o.ms && !room) || (room && o.ms && o.ms < ms) || o.s > me.s).length;
    const p = show(me, dt); const flame = rush > 0 || nitro > 0; fire.forEach((f, i) => { f.visible = flame; f.scale.set(1, .7 + Math.random() * .7 + (rush > 0 ? .6 : 0), 1); }); motor.set(phase === 'grid' ? .12 : me.v / 27); pilot.g.scale.setScalar(ease(pilot.g.scale.x, talk && !talk.ended() ? .46 : .36, 10, dt));
    puff -= dt; if (puff < 0 && me.v > 2) { puff = .1; const m = puffs.reduce((a, b) => (b.age > a.age ? b : a)), q = at(me.s - 1.3, me.x + .4); m.age = 0; m.position.set(q.x, q.y + .4, q.z); } puffs.forEach((m) => { m.age += dt; m.position.y += dt * .5; m.scale.setScalar(.4 + m.age * 1.6); m.material.opacity = Math.max(0, .42 - m.age * .55); m.quaternion.copy(w.cam.quaternion); });
    camera(real, p); w.follow(w.eye.x, w.eye.z); w.drift(dt);
    if ((drawn -= real) < 0) { drawn = .09; $h('.rplace b').textContent = place; $h('.rplace small').textContent = `/ ${rivals.length + 1}`; $h('.rlap').textContent = `${k.words('pxLap')} ${Math.min(LAPS, lap + 1)} / ${LAPS}`; $h('.rspeed').textContent = Math.round(me.v * 3.6); [...$h('.rboost').children].forEach((o, i) => { o.style.setProperty('--on', Math.max(0, Math.min(1, charge * 3 - i))); }); map.clearRect(0, 0, 168, 112); map.drawImage(base, 0, 0); for (const o of [...rivals, me]) { const [x, y] = spot(o); map.beginPath(); map.arc(x, y, o === me ? 7.5 : 5, 0, 7); map.fillStyle = o === me ? '#16243b' : '#' + SKINS[(rivals.indexOf(o) + 1) % 4][0].toString(16).padStart(6, '0'); map.fill(); if (o === me) { map.lineWidth = 2.5; map.strokeStyle = '#ffcb3d'; map.stroke(); } } }
  });
}
