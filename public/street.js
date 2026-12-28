// Things for games on a road: the auto, coins, a cow, a cart, and a quick way to draw hundreds of boxes and balls at once.
import { T, ball, box, group, mat, mesh } from '/world.js';

/** A three-wheeled auto. It drives towards -z. */
export function rickshaw(body = 0x1f9d61, roof = 0xffc21f) {
  const green = mat(body, { roughness: .35 }), yellow = mat(roof, { roughness: .4 }), dark = mat(0x1a2438, { roughness: .5 }), chrome = mat(0xe8eef5, { roughness: .2, metalness: .5 }), lamp = new T.MeshBasicMaterial({ color: 0xff4d3d }), g = new T.Group();
  const wheel = (x, z, r = .32) => { const w = group(mesh(new T.CylinderGeometry(r, r, .18, 24), 0x171c28), mesh(new T.CylinderGeometry(r * .5, r * .5, .2, 16), chrome)); w.rotation.z = Math.PI / 2; const h = group(w); h.position.set(x, r, z); return h; }, wheels = [wheel(-.68, .62), wheel(.68, .62), wheel(0, -1.12, .29)];
  g.add(box(1.5, .62, 1.75, green, 0, .66, .15, .14), box(1.52, .1, 1.78, chrome, 0, .42, .15, .04), box(1.42, .7, .16, dark, 0, 1.28, .95, .06), box(1.5, .2, 2.2, yellow, 0, 1.86, .02, .1), box(1.36, .1, 2.0, mat(new T.Color(roof).lerp(new T.Color(0xffffff), .25).getHex()), 0, 1.98, .02, .05), mesh(new T.CylinderGeometry(.42, .72, .9, 4, 1), green, 0, .78, -.98), box(1.1, .62, .06, mat(0x9fd8f2, { roughness: .1 }), 0, 1.4, -.98, .02));
  for (const s of [-1, 1]) g.add(box(.08, .78, .08, dark, s * .68, 1.46, .9, .02), box(.08, .78, .08, dark, s * .68, 1.46, -.9, .02), mesh(new T.SphereGeometry(.09, 14, 10), lamp, s * .58, .78, 1.04));
  g.add(box(.62, .2, .04, 0xffffff, 0, .62, 1.04, .02), box(.4, .05, .02, 0x16243b, 0, .62, 1.07, .01), ...wheels); g.wheels = wheels; return g;
}
export const coin = () => { const c = mesh(new T.CylinderGeometry(.24, .24, .07, 26), mat(0xffc52e, { roughness: .25, metalness: .35, emissive: 0x6b4300, emissiveIntensity: .35 })); c.rotation.x = Math.PI / 2; return group(c); };
/** A cow with a calm face. It walks along +x. */
export function cow(coat = 0xfaf3e6, spot = 0x8a5a3c) {
  const skin = mat(coat, { roughness: .85 }), dark = mat(spot, { roughness: .85 }), g = new T.Group(), legs = [[-.55, .3], [-.55, -.3], [.55, .3], [.55, -.3]].map(([x, z]) => { const l = group(box(.2, .8, .2, skin, 0, -.4, 0, .06), box(.22, .14, .22, 0x3a2b24, 0, -.78, 0, .04)); l.position.set(x, .86, z); return l; });
  const head = group(box(.5, .46, .46, skin, .18, 0, 0, .14), box(.26, .3, .4, mat(0xf2b9a8), .5, -.08, 0, .1), ...[-1, 1].flatMap((s) => [ball(.06, 0x1b1b26, .36, .1, s * .22), mesh(new T.ConeGeometry(.06, .3, 10), 0xe9dcc0, .02, .36, s * .17), box(.1, .1, .28, dark, -.02, .12, s * .34, .04)])); head.position.set(1.02, 1.62, 0);
  g.add(box(1.7, .84, .84, skin, 0, 1.22, 0, .26), box(.6, .5, .88, dark, -.3, 1.34, 0, .18), box(.34, .3, .88, dark, .5, 1.2, 0, .12), head, ...legs, box(.06, .7, .06, dark, -.92, 1.2, 0, .02)); g.legs = legs; g.head = head; return g;
}
/** A cart full of fruit, left in the middle of a lane. */
export const cart = () => group(box(1.7, .16, 1.1, 0xa86a3d, 0, .72, 0, .03), box(1.8, .08, 1.3, 0xe8503a, 0, 1.95, 0, .03), ...[[-.8, .5], [.8, .5], [-.8, -.5], [.8, -.5]].map(([x, z]) => box(.06, 1.2, .06, 0x7a5238, x, 1.35, z, .02)), ...[-1, 1].map((s) => { const w = mesh(new T.TorusGeometry(.36, .06, 10, 26), 0x4a2f20, s * .78, .4, 0); w.rotation.y = Math.PI / 2; return w; }), ...Array.from({ length: 9 }, (_, i) => ball(.2, [0xff8a2b, 0x62b84a, 0xe2483d][i % 3], -.6 + (i % 5) * .3, .95 + Math.floor(i / 5) * .24, (i % 2) * .3 - .15)));
export const cone = () => group(mesh(new T.ConeGeometry(.24, .72, 18), 0xff6a2b, 0, .38, 0), mesh(new T.CylinderGeometry(.15, .19, .14, 18), 0xffffff, 0, .4, 0), box(.54, .06, .54, 0xff6a2b, 0, .05, 0, .02));

/** Collects boxes (or balls, or cones) and draws them all in one go, so that a phone can show a whole town. */
export class Batch {
  constructor(shape = 'box', { shadow = true, glow = false } = {}) { this.items = []; this.shape = shape; this.shadow = shadow; this.glow = glow; }
  /** Colour, size, place, and a turn around the upright axis (then around x and z). */
  add(c, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { this.items.push([c, w, h, d, x, y, z, ry, rx, rz]); return this.items.length - 1; }
  build(scene) {
    if (!this.items.length) return this; // an empty set would show one white shape in the middle of the world
    const geo = { box: () => new T.BoxGeometry(1, 1, 1), ball: () => new T.SphereGeometry(.5, 14, 10), cone: () => new T.ConeGeometry(.5, 1, 14), tube: () => new T.CylinderGeometry(.5, .5, 1, 12) }[this.shape](), m = this.mesh = new T.InstancedMesh(geo, this.glow ? new T.MeshBasicMaterial({ color: 0xffffff }) : mat(0xffffff, { roughness: .82 }), Math.max(1, this.items.length)), o = this.o = new T.Object3D(), c = new T.Color(); o.rotation.order = 'YXZ';
    this.items.forEach((q, i) => { this.set(i, q); m.setColorAt(i, c.set(q[0])); }); m.castShadow = this.shadow; m.receiveShadow = !this.glow; m.frustumCulled = false; scene.add(m); return this;
  }
  /** Moves one of them. A size of zero hides it. */
  set(i, [, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0]) { const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(w || 1e-4, h || 1e-4, d || 1e-4); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.mesh.instanceMatrix.needsUpdate = true; }
}
