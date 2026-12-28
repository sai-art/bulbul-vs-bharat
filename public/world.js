// The 3D world that every game shares: the light, the camera, the clock, and characters that walk and speak.
import * as T from '/vendor/three.js';
import { POSE } from '/cast.js';
import { ball, bird, box, group, mat, mesh, person, pill, ring, star } from '/stage3d.js';
export { T, ball, box, group, mat, mesh, pill, ring, star };

export const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

/** One character. It breathes, blinks, shows a feeling, moves its mouth with the sound and swings its legs when it walks. */
export class Being {
  constructor(kind, size, look) {
    this.m = kind === 'bird' ? bird(look) : person(look); this.kind = kind; this.feeling = 'still'; this.p = [...POSE.still]; this.t = Math.random() * 9; this.loud = 0; this.level = () => 0; this.walk = 0; this.blink = 1 + Math.random() * 3; this.look = [0, 0];
    this.g = group(this.m.all); this.m.all.position.y = 2.9; this.g.scale.setScalar(size); this.tilt = 0;
  }
  /** speed is how fast it walks, for the legs and the bounce. */
  tick(dt, speed = 0) {
    this.t += dt; this.loud = ease(this.loud, Math.min(1, this.level() || 0), 26, dt); const to = POSE[this.feeling] || POSE.still;
    for (let i = 0; i < 10; i++) this.p[i] = ease(this.p[i], to[i], 14, dt);
    const p = [...this.p]; p[5] = this.look[0] * 9; p[6] = -this.look[1] * 9; p[8] = Math.max(p[8], this.loud * 1.1); this.blink -= dt; if (this.blink < 0) { p[3] = .06; if (this.blink < -.11) this.blink = 1.6 + Math.random() * 3.4; }
    this.m.pose(p, { feeling: this.feeling, t: this.t, loud: this.loud, kind: this.kind === 'bird' ? 'bulbul' : 'person' });
    this.walk += dt * speed * 5; const go = Math.min(1, speed / 2), s = Math.sin(this.walk);
    this.m.legs.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * s * .35 * go; }); this.m.all.position.y = 2.9 + Math.abs(s) * .28 * go; this.m.all.rotation.z = s * .07 * go; this.m.all.rotation.x = .16 * go + this.tilt;
    if (go > .1 && this.m.arms) this.m.arms.forEach((a, i) => { a.rotation.x = (i ? -1 : 1) * s * .7 * go; });
    this.m.top.rotation.y = this.look[0] * .5; this.m.top.rotation.x = this.look[1] * .4 + ({ sad: .25, fear: -.08 }[this.feeling] || 0) + Math.sin(this.t * 2) * .02;
    return this;
  }
}

/** A tree with round leaves and hanging fruit. */
export function tree(h = 3, leaf = 0x4fae5b, fruit = 0) {
  const g = group(mesh(new T.CylinderGeometry(.16, .26, h, 10), 0x7a5238, 0, h / 2, 0)); const at = [[0, h + .5, 0, 1.15], [-.85, h + .1, .2, .8], [.85, h + .15, -.1, .85], [.1, h + .1, .75, .8], [0, h + .2, -.75, .8]]; g.fruit = [];
  at.forEach(([x, y, z, r]) => g.add(ball(r, mat(leaf, { roughness: .9 }), x, y, z)));
  for (let i = 0; i < fruit; i++) { const a = i * 2.4, m = mango(); m.position.set(Math.cos(a) * (.7 + (i % 3) * .35), h - .5 + (i % 4) * .22, .35 + Math.abs(Math.sin(a)) * .95); g.fruit.push(m); g.add(m); }
  return g;
}
const gold = () => mat(0xffa91f, { roughness: .4 });
export function mango() { const b = ball(.2, gold(), 0, 0, 0, .85, 1.12, .8), l = ball(.07, 0x2f8f46, .05, .25, 0, 1.7, .35, .8); b.rotation.z = .25; return group(b, l); }

let soft = null;
/** A round glow that fades out, for the sun, lamps and dust. */
export function halo() { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 4, 64, 64, 64); a.addColorStop(0, 'rgba(255,250,225,1)'); a.addColorStop(.18, 'rgba(255,246,205,.85)'); a.addColorStop(.45, 'rgba(255,240,190,.25)'); a.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); soft = new T.CanvasTexture(c); return soft; }
/** A cloud of a few soft balls. */
export const cloud = (s = 1, c = 0xffffff) => { const m = new T.MeshStandardMaterial({ color: c, roughness: 1, emissive: c, emissiveIntensity: .25 }), g = group(ball(.9, m, 0, 0, 0, 1.4, .85, .9), ball(.7, m, 1.05, -.12, 0, 1.25, .75, .8), ball(.65, m, -1.05, -.14, .1, 1.2, .72, .8), ball(.6, m, .35, .42, -.1)); g.traverse((o) => { o.castShadow = o.receiveShadow = false; }); g.scale.setScalar(s); return g; };

export class World {
  /** clear: how far from the middle grass and hills stay away. grass, hills: how much of each. far: where the haze hides everything. */
  constructor(canvas, { sky = 0xcfebff, ground = 0x9bd58a, fov = 46, light = 1, clear = 3.4, grass = 220, hills = true, far = 58, sun = [-16, 13, -44] } = {}) {
    this.canvas = canvas; this.fov = fov; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.ratio = Math.min(2, devicePixelRatio || 1); r.setPixelRatio(this.ratio); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.06;
    const s = this.scene = new T.Scene(); s.background = new T.Color(sky); s.fog = new T.Fog(sky, far * .38, far); this.cam = new T.PerspectiveCamera(fov, 1, .1, 120); this.eye = new T.Vector3(); this.aim = new T.Vector3();
    this.hemi = new T.HemisphereLight(0xffffff, 0xb9c9a8, 1.7 * light); const k = this.key = new T.DirectionalLight(0xfff0d8, 2.1 * light); k.position.set(-5, 9, 6); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); k.shadow.radius = 4; k.shadow.bias = -.0005; k.shadow.normalBias = .04; const back = this.back = new T.DirectionalLight(0xbfd8ff, .9 * light); back.position.set(6, 5, -9); s.add(this.hemi, k, k.target, back);
    this.floor = mesh(new T.CylinderGeometry(70, 70, .2, 48), mat(ground, { roughness: 1 }), 0, -.1, 0); this.floor.castShadow = false; s.add(this.floor);
    this.dome = new T.Mesh(new T.SphereGeometry(100, 24, 18), new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, toneMapped: false })); this.dome.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(this.dome.geometry.attributes.position.count * 3), 3)); s.add(this.dome);
    if (sun) { const glow = new T.Mesh(new T.CircleGeometry(16, 40), new T.MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false, fog: false, toneMapped: false })); glow.position.set(...sun.map((v) => v * 1.9)); glow.lookAt(0, 2, 0); this.sun = glow; s.add(glow); }
    this.hillsM = mat(ground, { roughness: 1 }); if (hills) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 1.3 - Math.PI * .65, o = ball(1, this.hillsM, Math.sin(a) * 44, -2.5, -Math.cos(a) * 44, 11 + (i * 5 % 4) * 2.5, 6 + (i * 7 % 5), 9); o.castShadow = o.receiveShadow = false; s.add(o); }
    this.tufts = []; if (grass) this.sow(grass, clear); this.paint(sky, ground);
    this.watch = new ResizeObserver(() => this.fit()); this.watch.observe(canvas.parentElement); this.fit(); this.slow = []; this.shake = 0;
  }
  /** Grass and small flowers, each kind drawn in one go so that phones can keep up. */
  sow(n, clear) {
    const spot = (i) => { const u = (i * .754877) % 1, v = (i * .569840) % 1, side = i % 2 ? 1 : -1; return [side * (clear + u * u * 13), v * 40 - 26]; }, d = new T.Object3D();
    const blade = new T.ConeGeometry(.055, .42, 4); blade.translate(0, .2, 0); const g = new T.InstancedMesh(blade, this.grassM = mat(0xffffff, { roughness: 1 }), n * 3), f = new T.InstancedMesh(new T.SphereGeometry(.075, 8, 6), mat(0xffffff, { roughness: .8 }), Math.round(n / 4));
    for (let i = 0; i < n; i++) { const [x, z] = spot(i + 1); for (let j = 0; j < 3; j++) { d.position.set(x + (j - 1) * .11, 0, z + (j % 2) * .1); d.rotation.set((j - 1) * .2, i, (1 - j) * .32); d.scale.setScalar(.7 + ((i * 7 + j) % 5) * .16); d.updateMatrix(); g.setMatrixAt(i * 3 + j, d.matrix); } }
    for (let i = 0; i < f.count; i++) { const [x, z] = spot(i * 3 + 2); d.position.set(x + .3, .2 + (i % 3) * .07, z + .2); d.rotation.set(0, 0, 0); d.scale.set(1, .6, 1); d.updateMatrix(); f.setMatrixAt(i, d.matrix); f.setColorAt(i, new T.Color([0xffffff, 0xffcb3d, 0xff8fa3, 0xb79bff][i % 4])); }
    g.castShadow = f.castShadow = false; g.receiveShadow = true; g.frustumCulled = f.frustumCulled = false; this.grass = g; this.scene.add(g, f);
  }
  /** Colours the sky from the ground up, the haze, the floor, the hills and the grass. */
  paint(sky, ground) {
    const top = new T.Color(sky), low = new T.Color(sky).lerp(new T.Color(0xffffff), .45), h = {}; top.getHSL(h); top.setHSL(h.h, Math.min(1, h.s * 1.15), h.l * (h.l > .5 ? .8 : .7)); if (h.l < .3) low.set(sky).lerp(new T.Color(0x6f86c9), .25);
    const at = this.dome.geometry.attributes, c = new T.Color(); for (let i = 0; i < at.position.count; i++) { c.copy(low).lerp(top, Math.min(1, Math.max(0, at.position.getY(i) / 62)) ** .7); at.color.setXYZ(i, c.r, c.g, c.b); } at.color.needsUpdate = true;
    this.scene.background.copy(low); this.scene.fog.color.copy(low); this.floor.material.color.set(ground); this.hillsM.color.set(ground).multiplyScalar(.86); if (this.grassM) this.grassM.color.set(ground).multiplyScalar(.78);
  }
  fit() { const b = this.canvas.parentElement.getBoundingClientRect(); this.w = Math.max(2, b.width); this.h = Math.max(2, b.height); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.fov = this.cam.aspect < .8 ? this.fov + 14 : this.fov; this.cam.updateProjectionMatrix(); }
  /** Where a point of the world is on the screen, in pixels. */
  spot(x, y, z) { const v = new T.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  /** For a world larger than the view: the sky, the ground, the sun and the hills travel with the camera. */
  follow(x, z) { this.dome.position.set(x, 0, z); this.floor.position.set(x, -.1, z); if (this.sun) { this.sunAt ||= this.sun.position.clone(); this.sun.position.set(this.sunAt.x + x, this.sunAt.y, this.sunAt.z + z); } (this.ridge ||= this.scene.children.filter((o) => o.material === this.hillsM).map((o) => [o, o.position.x, o.position.z])).forEach(([o, a, b]) => { o.position.x = a + x; o.position.z = b + z; }); }
  look(ex, ey, ez, ax, ay, az, rate = 0, dt = 1) { if (rate) { const k = 1 - Math.exp(-rate * dt); this.eye.x += (ex - this.eye.x) * k; this.eye.y += (ey - this.eye.y) * k; this.eye.z += (ez - this.eye.z) * k; this.aim.x += (ax - this.aim.x) * k; this.aim.y += (ay - this.aim.y) * k; this.aim.z += (az - this.aim.z) * k; } else { this.eye.set(ex, ey, ez); this.aim.set(ax, ay, az); } }
  run(step) {
    let last = performance.now(); this.step = step;
    const frame = (now) => {
      if (this.closed) return; if (!this.frozen) requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (document.hidden || document.body.classList.contains('held') || !this.canvas.isConnected) { if (!this.canvas.isConnected) this.close(); return; }
      const dt = Math.min(.05, raw); this.step(dt); this.shake = Math.max(0, this.shake - dt * 1.8); const j = this.shake * this.shake * .25; this.cam.position.set(this.eye.x + (Math.random() - .5) * j, this.eye.y + (Math.random() - .5) * j, this.eye.z); this.cam.lookAt(this.aim.x, this.aim.y, this.aim.z);
      this.key.position.set(this.aim.x - 5, 9, this.aim.z + 6); this.key.target.position.set(this.aim.x, 0, this.aim.z); this.r.render(this.scene, this.cam);
      // A phone that cannot keep up gets fewer pixels first, and then no shadows.
      this.slow.push(raw); if (this.slow.length > 50) { const avg = this.slow.reduce((a, b) => a + b) / 51; this.slow = []; if (avg > .03 && this.ratio > 1) { this.ratio = 1; this.r.setPixelRatio(1); this.fit(); } else if (avg > .036 && this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } }
    };
    requestAnimationFrame(frame);
  }
  /** Small coloured bits that fly up and fall. */
  pop(x, y, z, colours = [0xffcb3d, 0xffffff, 0xff7a66, 0x62d9b8], n = 18) {
    const bits = Array.from({ length: n }, (_, i) => { const m = mesh(new T.BoxGeometry(.12, .12, .04), new T.MeshBasicMaterial({ color: colours[i % colours.length] }), x, y, z); m.castShadow = m.receiveShadow = false; this.scene.add(m); return { m, v: [(Math.random() - .5) * 5, 2.5 + Math.random() * 3.5, (Math.random() - .5) * 5], life: .9 + Math.random() * .5 }; });
    (this.bits ||= []).push(...bits);
  }
  drift(dt) { this.bits = (this.bits || []).filter((b) => { b.life -= dt; b.v[1] -= 11 * dt; b.m.position.x += b.v[0] * dt; b.m.position.y = Math.max(.05, b.m.position.y + b.v[1] * dt); b.m.position.z += b.v[2] * dt; b.m.rotation.x += dt * 8; b.m.rotation.y += dt * 6; b.m.scale.setScalar(Math.min(1, b.life * 3)); if (b.life > 0) return true; this.scene.remove(b.m); return false; }); }
  close() { if (this.closed) return; this.closed = true; this.watch.disconnect(); this.scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) m.dispose?.(); }); this.r.dispose(); this.r.forceContextLoss(); }
}
