// The same cast in 3D. The Actor in cast.js decides how everyone moves. This file only builds and lights the models.
import * as T from '/vendor/three.js';
const INK = 0x16243b, BLACK = 0x1b1b26, WHITE = 0xffffff, SUN = 0xffb800, CORAL = 0xf4452f;
const mat = (color, more = {}) => new T.MeshStandardMaterial({ color, roughness: .68, metalness: 0, ...more });
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new T.SphereGeometry(r, 40, 28), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const pill = (r, len, m, x, y, z, rz = 0) => { const o = mesh(new T.CapsuleGeometry(r, len, 6, 16), m, x, y, z); o.rotation.z = rz; return o; };
const ring = (r, tube, m, arc = Math.PI * 2) => mesh(new T.TorusGeometry(r, tube, 14, 56, arc), m);
const box = (w, h, d, m, x = 0, y = 0, z = 0, r = .05) => mesh(new T.RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
const group = (...all) => { const g = new T.Group(); g.add(...all); return g; };
/** Two colours on one body, split by a rule on the position. The edge stays sharp at any size. */
function twoTone(a, b, rule) {
  const m = mat(a);
  m.onBeforeCompile = (s) => {
    s.uniforms.other = { value: new T.Color(b) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 at;').replace('#include <begin_vertex>', '#include <begin_vertex>\nat = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 at; uniform vec3 other;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat k = ${rule}; diffuseColor.rgb = mix(diffuseColor.rgb, other, smoothstep(-.008, .008, k));`);
  };
  m.customProgramCacheKey = () => rule; return m;
}

function eyes(gap, y, z, r, brow) {
  const parts = [-1, 1].map((s) => {
    const white = ball(r, mat(WHITE, { roughness: .25 }), 0, 0, 0, 1, 1, .62), pupil = ball(r * .46, mat(INK, { roughness: .12 }), 0, 0, r * .5, 1, 1, .5), dot = ball(r * .15, new T.MeshBasicMaterial({ color: WHITE }), 0, 0, 0);
    const lid = ring(.17, .032, brow, 1.7); lid.geometry.rotateZ(Math.PI / 2 - .85); lid.geometry.translate(0, -.17, 0);
    const open = group(white, pupil, dot), one = group(open, lid); one.position.set(s * gap, y, z); one.rotation.y = s * .28;
    return { open, pupil, dot, lid, one };
  });
  return {
    all: group(...parts.map((e) => e.one)),
    pose(p) {
      const [by, tl, tr, size, pu, lx, ly] = p;
      parts.forEach((e, i) => { e.open.scale.y = Math.max(.08, size); e.pupil.position.set(lx * .0085, -ly * .009, r * .5); e.pupil.scale.set(pu, pu, .5); e.dot.position.set(lx * .0085 + .026, -ly * .009 + .03, r * .76); e.lid.position.y = .27 - by * .011 + (size - 1) * .1; e.lid.position.z = r * .3; e.lid.rotation.z = -(i ? tr : tl) * Math.PI / 180; });
    }
  };
}

function bird({ coat = 0x7a5642 } = {}) {
  const feather = mat(0x15151f, { roughness: .5 }), brown = coat, red = mat(0xe3242b);
  const head = ball(.72, twoTone(0x15151f, WHITE, '(.0 - at.y - .17 + .07 * cos(at.x * 9.0)) * step(-.3, at.z) - step(at.z, -.3)'), 0, 0, 0, 1, 1.02, .96);
  const crest = mesh(new T.ConeGeometry(.33, .86, 32, 14), feather, .02, .92, -.06); { const a = crest.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const k = (a.getY(i) + .43) / .86; a.setX(i, a.getX(i) + k * k * .15); a.setZ(i, a.getZ(i) - k * k * .2); } crest.geometry.computeVertexNormals(); }
  const cheek = [-1, 1].map((s) => { const c = ball(.13, red, s * .55, -.13, .42, 1, .62, .4); c.rotation.set(0, s * .92, s * -.5); return c; });
  const eye = eyes(.33, .09, .56, .155, mat(WHITE));
  const up = mesh(new T.ConeGeometry(.2, .46, 28), mat(0x525c6d, { roughness: .35 }), 0, 0, .16); up.rotation.x = Math.PI / 2 + .28; up.scale.set(1.05, 1, .72);
  const low = group(mesh(new T.ConeGeometry(.155, .34, 28), mat(0x39414f, { roughness: .4 }), 0, 0, .13)); low.children[0].rotation.x = Math.PI / 2; low.children[0].scale.z = .5;
  const inside = ball(.13, mat(0xb8252f), 0, -.02, .02), beak = group(up, low, inside); beak.position.set(0, -.27, .62);
  const top = group(head, crest, ...cheek, eye.all, beak);
  const body = ball(1, twoTone(brown, 0xfff4e6, '.5 * at.z - at.x * at.x * 1.5 - .06 - max(0., at.y - .55) * .4'), 0, -1.62, -.08, .86, 1.12, .76);
  const wings = [-1, 1].map((s) => { const w = ball(1, 0x64452f, s * .1, -.56, 0, .17, .68, .42), g = group(w); g.position.set(s * .74, -1.02, -.02); return g; });
  const tail = pill(.17, .7, 0x4d3626, 0, -2.42, -.86); tail.rotation.x = .9; tail.scale.z = .4;
  const feet = [-1, 1].map((s) => group(pill(.045, .22, 0x39414f, s * .3, -2.72, .1), ball(.13, 0x39414f, s * .3, -2.83, .22, 1, .35, 1.4)));
  return {
    top, all: group(top, body, ...wings, tail, ...feet), body, legs: feet, wings, crest,
    pose(p, a) {
      eye.pose(p); const o = p[8]; low.rotation.x = o * .75; up.rotation.x = Math.PI / 2 + .28 - o * .16; inside.scale.setScalar(.5 + o * .7);
      const flap = a.feeling === 'happy' ? .35 + Math.abs(Math.sin(a.t * 12)) * .7 : a.feeling === 'fear' ? .1 + Math.sin(a.t * 40) * .05 : a.feeling === 'angry' ? .42 : a.feeling === 'sad' ? -.06 : .05 + Math.sin(a.t * 1.8) * .03;
      this.flap = (this.flap || 0) + (flap + a.loud * .4 - (this.flap || 0)) * .3; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * this.flap; });
      crest.rotation.x = a.feeling === 'fear' || a.feeling === 'angry' ? .12 : a.feeling === 'sad' ? -.5 : Math.sin(a.t * 2) * .04 - .05;
    }
  };
}

function person({ skinTone = 0xb97a50, hairTone = 0x221b2e, shirtTone = 0x2458c5, collarTone = 0x1b459c } = {}) {
  const skin = mat(skinTone), hairy = mat(hairTone, { roughness: .7 });
  const head = ball(.68, skin, 0, 0, 0, .94, 1.08, .94), ears = [-1, 1].map((s) => ball(.13, skin, s * .64, -.03, 0, .6, 1, 1));
  const hair = mesh(new T.SphereGeometry(.74, 48, 28, 0, Math.PI * 2, 0, 1.62), hairy, 0, .06, -.05); hair.rotation.x = -.5; hair.scale.set(.98, 1.08, 1);
  const fringe = [[-.38, .52, .36, .27], [-.08, .63, .42, .29], [.24, .6, .4, .27], [.46, .44, .3, .22]].map(([x, y, z, r]) => ball(r, hairy, x, y, z, 1.15, .75, .8));
  const eye = eyes(.28, .04, .54, .14, hairy), nose = ball(.075, skin, 0, -.13, .66, 1, .9, .9);
  const N = 22, geo = new T.BufferGeometry(), pos = new Float32Array((N + 1) * 6), idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mouth = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x6d1722, side: T.DoubleSide })); mouth.frustumCulled = false;
  const top = group(head, ...ears, hair, ...fringe, eye.all, nose, mouth);
  const shirt = mat(shirtTone), body = ball(1, shirt, 0, -1.72, -.05, .84, 1.06, .6), neck = mesh(new T.CylinderGeometry(.21, .25, .42, 24), skin, 0, -.78, -.02), collar = ring(.27, .06, mat(collarTone)); collar.rotation.x = Math.PI / 2; collar.position.set(0, -.86, -.02);
  const arms = [-1, 1].map((s) => { const g = group(pill(.17, .62, shirt, 0, -.42, 0), ball(.16, skin, 0, -.94, .02)); g.position.set(s * .74, -1.12, .02); return g; });
  const legs = [-1, 1].map((s) => group(pill(.2, .24, INK, s * .27, -2.52, .02), ball(.2, WHITE, s * .28, -2.78, .12, 1, .55, 1.5)));
  return {
    top, all: group(top, body, neck, collar, ...arms, ...legs), body, arms, legs, hair, fringe,
    pose(p, a) {
      eye.pose(p); const smile = p[7], o = p[8] * .4, w = .23 * p[9], c = smile * .17;
      for (let i = 0; i <= N; i++) {
        const u = i / N, b = 2 * u * (1 - u), x = w * (2 * u - 1), e = c * .35 * (1 - b), y1 = e - b * (c - o * .25) + .022, y2 = e - b * (c + o) - .022;
        [y1, y2].forEach((y, k) => { const yy = -.34 + y, z = .64 * Math.sqrt(Math.max(.05, 1 - (x / .64) ** 2 - (yy / .735) ** 2)) + .012; pos.set([x, yy, z], (i * 2 + k) * 3); });
      }
      geo.attributes.position.needsUpdate = true;
      const lift = a.feeling === 'happy' ? 1.9 + Math.sin(a.t * 12) * .3 : a.feeling === 'fear' ? .75 : a.feeling === 'angry' ? .5 : a.feeling === 'confused' ? .3 : .16;
      this.lift = (this.lift || 0) + (lift + a.loud * .25 - (this.lift || 0)) * .18; arms.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (a.feeling === 'confused' && i ? this.lift * 5 : this.lift); });
    }
  };
}

/** The hidden speaker: a drop of ink whose surface is the sound. */
function hidden() {
  const geo = new T.SphereGeometry(.92, 72, 48), base = geo.attributes.position.array.slice(), blob = mesh(geo, mat(INK, { roughness: .3 }));
  const white = mat(WHITE, { roughness: .2 }), eyes3 = [-1, 1].map((s) => { const w = ball(.17, white, 0, 0, 0, .9, 1.1, .5), q = ball(.08, mat(INK), 0, 0, .09, 1, 1, .4), g = group(w, q); g.position.set(s * .32, .08, .9); g.rotation.y = s * .25; return { g, q }; }), mouth = ball(.2, white, 0, -.36, .86, 1, .2, .3);
  const top = group(blob, ...eyes3.map((e) => e.g), mouth);
  return {
    top, all: group(top), body: null,
    pose(p, a) {
      const at = geo.attributes.position.array, W = a.wave, L = W.length;
      for (let i = 0; i < at.length; i += 3) {
        const x = base[i], y = base[i + 1], z = base[i + 2], ang = Math.atan2(x, y), f = (Math.abs(ang) / Math.PI) * (L / 2 - 1), k = Math.floor(f), w = W[k] + (W[Math.min(k + 1, L - 1)] - W[k]) * (f - k), side = 1 - Math.min(1, Math.max(0, z) / .92) * .85;
        const m = 1 + Math.sin(x * 3 + a.t * 1.6) * .025 + Math.sin(y * 4 - a.t * 1.3) * .025 + w * side * (.26 + .34 * (Math.sin(ang * 14) * .5 + .5) * (1 - Math.abs(z)));
        at[i] = x * m; at[i + 1] = y * m; at[i + 2] = z * m;
      }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      const blink = Math.max(.08, p[3]); eyes3.forEach((e) => { e.g.scale.y = blink; e.q.position.set(p[5] * .008, -p[6] * .01, .09); });
      mouth.scale.set(1, .2 + a.loud * .95, .3);
    }
  };
}

export { ball, bird, box, group, mat, mesh, person, pill, ring };
export const star = (r, depth) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, d = i % 2 ? r * .46 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }); };
/** What each agent wears. `head` moves with the head and `chest` with the body. */
const WEAR = {
  guide: () => { const s = mat(0x5b93e0), a = ring(.52, .11, s); a.rotation.x = Math.PI / 2 - .12; a.scale.z = .8; a.position.y = -.76; const t1 = box(.2, .55, .07, s, -.1, -1.12, .74), t2 = box(.2, .42, .07, s, .12, -1.06, .75); t1.rotation.set(-.22, 0, -.18); t2.rotation.set(-.22, 0, .3); return { chest: [a, t1, t2] }; },
  teacher: () => { const g = mat(SUN, { roughness: .3 }), l = ring(.24, .035, g), r = ring(.24, .035, g), b = pill(.03, .1, g, 0, .11, .73, Math.PI / 2); l.position.set(-.34, .08, .68); r.position.set(.34, .08, .68); l.rotation.y = -.25; r.rotation.y = .25; const book = group(box(.78, .56, .12, CORAL, 0, 0, 0, .04), box(.5, .07, .02, WHITE, 0, .1, .07, .008), box(.34, .07, .02, WHITE, -.08, -.04, .07, .008)); book.position.set(0, -1.32, .82); book.rotation.set(-.2, 0, .08); return { head: [l, r, b], chest: [book] }; },
  story: () => { const c = mat(0x8f6fe8), p = mat(WHITE), half = (s) => { const g = group(box(.58, .5, .06, c, 0, 0, -.03, .03), box(.52, .44, .07, p, 0, .01, .02, .02), ...[.12, .02, -.08].map((y) => box(.34, .035, .01, 0x9aa7ba, 0, y, .06, .004))); g.position.set(s * .27, 0, 0); g.rotation.y = -s * .45; return g; }, b = group(half(-1), half(1)); b.position.set(0, -1.32, .92); b.rotation.x = -.45; const st = [[-1.02, .68, .16], [1, .84, .2], [.98, .1, .11]].map(([x, y, r]) => { const m = mesh(star(r, .03), mat(SUN, { emissive: SUN, emissiveIntensity: .25 }), x, y, 0); m.userData.float = x * 3; return m; }); return { chest: [b], air: st }; },
  music: () => { const c = mat(CORAL, { roughness: .3 }), band = ring(.79, .07, c, Math.PI), cups = [-1, 1].map((s) => { const g = mesh(new T.CylinderGeometry(.21, .21, .17, 32), c, s * .79, 0, 0); g.rotation.z = Math.PI / 2; const pad = mesh(new T.CylinderGeometry(.17, .17, .12, 32), INK, s * .7, 0, 0); pad.rotation.z = Math.PI / 2; return group(g, pad); }), note = group(ball(.1, INK, -.12, -.2, 0, 1.2, .9, .7), ball(.1, INK, .18, -.14, 0, 1.2, .9, .7), pill(.025, .38, INK, -.03, .02, 0), pill(.025, .38, INK, .27, .08, 0), box(.34, .09, .05, INK, .12, .26, 0, .02)); note.position.set(1.12, .72, 0); note.userData.float = 1; return { head: [band, ...cups], air: [note] }; },
  health: () => { const c = mat(0x2fb58f, { roughness: .35 }), r = ring(.42, .05, c, Math.PI * 1.2), a = group(r); r.rotation.z = Math.PI - .31; a.position.set(0, -.95, .64); a.rotation.x = -.42; const stem = pill(.045, .14, c, 0, -1.42, .8), d = mesh(new T.CylinderGeometry(.13, .13, .07, 32), mat(0xdfe7ee, { roughness: .25 }), 0, -1.56, .84); d.rotation.x = Math.PI / 2 - .15; return { chest: [a, stem, d] }; },
  calendar: () => { const g = group(box(.84, .74, .1, WHITE, 0, 0, 0, .05), box(.84, .2, .12, CORAL, 0, .28, .005, .05), ...[-.22, .22].map((x) => pill(.035, .1, INK, x, .4, .03)), ...[[-.24, .05], [0, .05], [.24, .05], [-.24, -.17], [.24, -.17]].map(([x, y]) => ball(.05, INK, x, y, .055, 1, 1, .4)), ball(.085, CORAL, 0, -.17, .055, 1, 1, .4)); g.position.set(0, -1.34, .84); g.rotation.set(-.2, 0, -.07); return { chest: [g] }; },
  cook: () => { const w = mat(WHITE, { roughness: .75 }), b = mesh(new T.CylinderGeometry(.44, .4, .34, 40), w, 0, .74, -.02), puffs = [[-.3, 1.05, .05, .29], [.3, 1.05, .05, .29], [0, 1.18, .02, .34], [0, 1.03, .27, .27], [0, 1.03, -.28, .28]].map(([x, y, z, r]) => ball(r, w, x, y, z)); return { head: [b, ...puffs], bald: true }; },
  practice: () => { const c = mat(0x8f6fe8, { roughness: .3 }), band = ring(.78, .055, c, Math.PI), cups = [-1, 1].map((s) => { const m = mesh(new T.CylinderGeometry(.18, .18, .15, 32), c, s * .77, 0, 0); m.rotation.z = Math.PI / 2; return m; }), arm = pill(.03, .62, c, -.62, -.3, .42); arm.rotation.set(-.95, .3, .35); return { head: [band, ...cups, arm, ball(.08, INK, -.36, -.47, .72)] }; },
  wish: () => { const h = mesh(new T.ConeGeometry(.4, .95, 40), mat(CORAL), .02, 1.0, -.04), dots = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = .72 + i * .07, r = .4 * (1 - (y - .52) / .95); return ball(.05, [WHITE, SUN, 0x62d9b8][i % 3], Math.cos(a) * r + .02, y, Math.sin(a) * r - .04); }); const st = [[-1.05, .5, .13], [1.05, .72, .17], [-.9, 1.12, .1]].map(([x, y, r]) => { const m = mesh(star(r, .03), mat(SUN, { emissive: SUN, emissiveIntensity: .3 }), x, y, 0); m.userData.float = x * 2; return m; }); return { head: [h, ...dots, ball(.13, SUN, .02, 1.5, -.04)], air: st, bald: true }; },
  own: () => { const s = mesh(star(.38, .06), mat(SUN, { roughness: .3 }), 0, -1.32, .7); s.rotation.x = -.18; return { chest: [s] }; }
};

/** Small shapes in the air that match the feeling. */
const AIR = {
  happy: { n: 16, geo: () => star(.09, .02), colours: [WHITE, CORAL, 0x62d9b8], move: (o, i, t) => { const k = (t * .22 + i / 16) % 1, a = i * 2.4 + t * .5; o.position.set(Math.cos(a) * (1.2 + k * .7), -1.6 + k * 3.2, Math.sin(a) * .7 - .5); o.rotation.set(t * 2 + i, t + i, 0); return Math.sin(k * Math.PI); } },
  sad: { n: 18, geo: () => { const g = new T.SphereGeometry(.05, 12, 10); g.scale(1, 1.9, 1); return g; }, colours: [0x3d7fe0, 0x5f9df2], move: (o, i, t) => { const k = (t * .5 + i * .37) % 1; o.position.set(((i * .61) % 1 - .5) * 3.6, 1.7 - k * 3.6, -.9 + ((i * .29) % 1) * .7); o.rotation.set(0, 0, 0); return Math.min(1, (1 - k) * 4); } },
  angry: { n: 14, geo: () => new T.ConeGeometry(.08, .3, 5), colours: [0xd32f2a, SUN, 0x8e1a17], move: (o, i, t) => { const a = (i / 14) * 6.283, k = (t * 1.4 + (i % 3) / 3) % 1, r = 1.15 + k * .75; o.position.set(Math.cos(a) * r, Math.sin(a) * r * .95, -.7); o.rotation.set(0, 0, a - Math.PI / 2); return Math.sin(k * Math.PI); } },
  fear: { n: 12, geo: () => new T.OctahedronGeometry(.09), colours: [0x6b4fc4, WHITE], move: (o, i, t) => { const a = i * 1.7; o.position.set(Math.cos(a) * 1.5 + Math.sin(t * 31 + i) * .025, Math.sin(a * 1.3) * 1.2, -.7 + Math.sin(a) * .3); o.rotation.set(t * 3 + i, t * 2, 0); return .6 + Math.sin(t * 5 + i) * .4; } },
  confused: { n: 9, geo: () => new T.TorusGeometry(.1, .032, 10, 24), colours: [INK, WHITE, SUN], move: (o, i, t) => { const a = (i / 9) * 6.283 + t * .8; o.position.set(Math.cos(a) * 1.35, .95 + Math.sin(a * 2) * .14, Math.sin(a) * .8 - .3); o.rotation.set(t + i, t * 1.3 + i, 0); return .9; } }
};

export class Stage {
  constructor(canvas, { shadows = true, ratio = Math.min(2, devicePixelRatio || 1), still = false } = {}) {
    this.canvas = canvas; this.ratio = ratio;
    const r = this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: still, powerPreference: 'high-performance' });
    r.setPixelRatio(ratio); r.shadowMap.enabled = shadows; r.shadowMap.type = T.PCFShadowMap;
    const s = this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(20, 1, .1, 60);
    s.add(new T.HemisphereLight(0xffffff, 0xbccbe0, 1.6)); const key = new T.DirectionalLight(0xfff1dc, 2.0); key.position.set(-2.6, 3.6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -4 }); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .03;
    const rim = this.rim = new T.DirectionalLight(0xffffff, 1.6); rim.position.set(3.4, 2, -4); s.add(key, rim);
    this.pod = new T.Group(); const p1 = mesh(new T.CylinderGeometry(1.25, 1.25, 7, 72), WHITE, 0, -6.42, 0), p2 = mesh(new T.CylinderGeometry(1.31, 1.31, .16, 72), INK, 0, -3.0, 0); this.pod.add(p1, p2); s.add(this.pod);
    this.rings = [0, 1, 2].map(() => { const o = ring(1, .022, new T.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0 })); o.castShadow = o.receiveShadow = false; o.position.z = -1; s.add(o); return o; });
    this.models = {}; this.hold = new T.Group(); s.add(this.hold); this.spin = 0; this.turn = [0, 0]; this.air = {}; this.bits = []; this.dummy = new T.Object3D();
  }
  /** Prepares every kind of surface in the background, so that the page never waits for the graphics chip. */
  async ready() {
    const all = ['bulbul', 'person', 'hidden'].map((k) => this.who(k).all), one = new T.InstancedMesh(new T.BoxGeometry(.1, .1, .1), mat(WHITE), 1), two = new T.InstancedMesh(new T.BoxGeometry(.1, .1, .1), mat(WHITE, { side: T.DoubleSide }), 1); one.setColorAt(0, new T.Color(WHITE)); two.setColorAt(0, new T.Color(WHITE));
    this.size(64, 64, 20, 32, 32); this.scene.add(...all, one, two); await this.r.compileAsync(this.scene, this.cam); this.scene.remove(...all, one, two); one.dispose(); two.dispose(); return this;
  }
  size(w, h, unit, cx, cy) {
    // unit is the number of screen pixels in one model unit, and (cx, cy) is where the middle of the head goes.
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); }
    const D = 14; this.cam.aspect = w / h; this.cam.fov = 2 * Math.atan(h / unit / 2 / D) * 180 / Math.PI; this.cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); this.cam.position.set(0, .25, D); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix();
  }
  who(kind) { return (this.models[kind] ||= { bulbul: bird, person, hidden }[kind]()); }
  dress(prop, m) {
    m.top.children.filter((c) => c.userData.wear).forEach((c) => m.top.remove(c)); m.all.children.filter((c) => c.userData.wear).forEach((c) => m.all.remove(c)); this.fly = [];
    const w = WEAR[prop]?.() || {}; for (const [part, to] of [['head', m.top], ['chest', m.all], ['air', m.all]]) for (const o of w[part] || []) { o.userData.wear = true; o.userData.y = o.position.y; to.add(o); if (part === 'air') this.fly.push(o); }
    if (m.top.children[1] && prop !== undefined) m.top.children[1].visible = !w.bald || m !== this.models.bulbul;
  }
  /** One frame. `a` is the Actor, `p` its face, and x, y, r, s how far it has moved, turned and grown. */
  draw(a, p, { x, y, r, s, dt }) {
    const m = this.who(a.kind), key = a.kind + '|' + (a.wears || '');
    if (key !== this.now) { this.hold.clear(); this.dress(a.wears, m); this.hold.add(m.all); if (this.now) this.spin = Math.PI * 2; this.now = key; }
    m.pose(p, a);
    this.spin *= Math.exp(-dt * 4.2); this.turn[0] += (a.look[0] - this.turn[0]) * Math.min(1, dt * 7); this.turn[1] += (a.look[1] - this.turn[1]) * Math.min(1, dt * 7);
    this.hold.position.set(x / 100, -y / 100, 0); this.hold.scale.setScalar(s); this.hold.rotation.set(0, this.spin + this.turn[0] * .28 + Math.sin(a.t * .7) * .06, 0);
    const down = { sad: .3, angry: .1, fear: -.12, happy: -.05 }[a.feeling] || 0; this.down = (this.down || 0) + (down - (this.down || 0)) * Math.min(1, dt * 8);
    m.top.rotation.set(this.down + this.turn[1] * .22, this.turn[0] * .4, -r * Math.PI / 180 * 1.5); if (m.body) m.body.scale.z = (a.kind === 'bulbul' ? .76 : .6) * (1 + Math.sin(a.t * 2.2) * .015 + a.loud * .05);
    this.pod.visible = a.kind !== 'hidden'; this.fly?.forEach((o) => { o.position.y = o.userData.y + Math.sin(a.t * 2 + o.userData.float) * .09; o.rotation.y = Math.sin(a.t * 1.4 + o.userData.float) * .6; });
    this.rings.forEach((o, i) => { const k = (a.t * .8 + i / 3) % 1; o.scale.setScalar(1 + k * 1.1); o.material.opacity = Math.min(1, a.loud * 1.5 * (1 - k)); o.visible = o.material.opacity > .01; });
    this.weather(a, dt); this.confetti(dt); this.r.render(this.scene, this.cam);
  }
  weather(a, dt) {
    for (const [f, W] of Object.entries(AIR)) {
      const on = a.kind !== 'hidden' && a.feeling === f && !this.quiet; let g = this.air[f]; if (!on && !g) continue;
      if (!g) { g = this.air[f] = new T.InstancedMesh(W.geo(), mat(WHITE, { roughness: .35 }), W.n); W.colours.length && Array.from({ length: W.n }, (_, i) => g.setColorAt(i, new T.Color(W.colours[i % W.colours.length]))); g.frustumCulled = false; g.power = 0; this.scene.add(g); }
      g.power += ((on ? 1 : 0) - g.power) * Math.min(1, dt * 4); g.visible = g.power > .02; if (!g.visible) continue;
      for (let i = 0; i < W.n; i++) { const k = W.move(this.dummy, i, a.t); this.dummy.scale.setScalar(Math.max(.001, k * g.power)); this.dummy.updateMatrix(); g.setMatrixAt(i, this.dummy.matrix); } g.instanceMatrix.needsUpdate = true;
    }
  }
  celebrate(colour) {
    if (!this.party) { this.party = new T.InstancedMesh(new T.BoxGeometry(.13, .08, .012), mat(WHITE, { side: T.DoubleSide }), 90); this.party.frustumCulled = false; this.scene.add(this.party); }
    const c = [colour, '#ffffff', '#ff7a66', '#62d9b8', '#bda4ff', '#ffcb3d'];
    this.bits = Array.from({ length: 90 }, (_, i) => { this.party.setColorAt(i, new T.Color(c[i % c.length])); const a = Math.random() * 6.283, v = 1.6 + Math.random() * 2.6; return { p: [0, -.4, .4], v: [Math.cos(a) * v * .8, 2.4 + Math.random() * 3.6, Math.sin(a) * v * .5 + .4], r: Math.random() * 6, w: 4 + Math.random() * 9, life: 2.6 + Math.random() }; }); this.party.instanceColor.needsUpdate = true; this.party.visible = true;
  }
  confetti(dt) {
    if (!this.party?.visible) return; let any = false; const d = this.dummy;
    this.bits.forEach((b, i) => { b.life -= dt; b.v[1] -= 5.2 * dt; for (const k of [0, 1, 2]) { b.v[k] *= 1 - 1.1 * dt; b.p[k] += b.v[k] * dt; } b.r += b.w * dt; d.position.set(...b.p); d.rotation.set(b.r, b.r * .7, b.r * .3); d.scale.setScalar(Math.max(.001, Math.min(1, b.life * 2))); d.updateMatrix(); this.party.setMatrixAt(i, d.matrix); any ||= b.life > 0; });
    this.party.instanceMatrix.needsUpdate = true; this.party.visible = any;
  }
  /** Fewer pixels and no shadows, for phones that need it. */
  lighter() { this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false); this.r.shadowMap.enabled = false; this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
  close() { this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.r.dispose(); this.r.forceContextLoss(); }
}

/** Still pictures of every agent, made once on the visitor's own phone. */
export async function portraits(POSE) {
  const LOOK = { wish: 'happy', guide: 'happy', teacher: 'happy', story: 'fear', music: 'happy', health: 'still', calendar: 'still', cook: 'happy', practice: 'angry', own: 'happy' }, out = {};
  const canvas = document.createElement('canvas'), stage = await new Stage(canvas, { ratio: 1, still: true }).ready(); stage.quiet = true; stage.size(360, 300, 86, 180, 122);
  for (const [agent, feeling] of Object.entries(LOOK)) {
    const a = { kind: 'bulbul', feeling, wears: agent, t: .52, loud: 0, look: [agent === 'practice' ? -.3 : .45, .1], wave: [] };
    stage.turn = [...a.look]; stage.spin = 0; stage.down = 0; stage.draw(a, [...POSE[feeling]], { x: 0, y: 0, r: 0, s: 1, dt: .5 }); stage.spin = 0; stage.draw(a, [...POSE[feeling]], { x: 0, y: 0, r: 0, s: 1, dt: .5 });
    out[agent] = URL.createObjectURL(await new Promise((r) => canvas.toBlob(r, 'image/png'))); await new Promise((r) => setTimeout(r, 30));
  }
  stage.close(); return out;
}
