// Feeling Echo: the bulbul says a few lines, each with a feeling. Then you tap the feelings in the same order. Every good
// round makes the row one longer.
import { T, World, Being, ball, box, cloud, ease, group, halo, mat, mesh, ring, tree } from '/world.js';

const COLOUR = { happy: 0xffcb3d, sad: 0x5f9df2, angry: 0xf4523c, fear: 0x9a78f0 }, KINDS = Object.keys(COLOUR);
/** The stage that this game and the Daily Challenge share: a round platform, lamps in a ring and one big light. */
export function show(k, colours, look) {
  const w = new World(k.canvas, { sky: look.sky, ground: look.ground, fov: 40, light: look.light, clear: 5, grass: look.grass, sun: null, far: 60 }), s = w.scene, bird = new Being('bird', .6), disc = mesh(new T.CylinderGeometry(2.3, 2.45, .34, 64), mat(0xffffff, { roughness: .5 }), 0, .17, 0), rim = ring(2.32, .07, mat(0xffb800, { roughness: .3 })); rim.rotation.x = Math.PI / 2; rim.position.y = .34;
  bird.g.position.set(0, .34, 0); s.add(bird.g, disc, rim); const lamps = colours.map((c, i) => { const a = (i / (colours.length - 1) - .5) * 2.1, m = mat(c, { emissive: c, emissiveIntensity: .15, roughness: .3 }), g = group(mesh(new T.CylinderGeometry(.1, .16, 1.5, 14), 0x39435a, 0, .75, 0), ball(.34, m, 0, 1.75, 0)), h = mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: halo(), color: c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); h.castShadow = h.receiveShadow = false; h.position.set(0, 1.75, .3); g.add(h); g.position.set(Math.sin(a) * 3.5, 0, -Math.cos(a) * 2.3 + .5); s.add(g); return { m, h, on: 0, c }; });
  const rings = [0, 1, 2].map(() => { const o = ring(1, .03, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); o.castShadow = false; o.rotation.x = Math.PI / 2; o.position.y = .37; s.add(o); return o; }), spot = new T.PointLight(0xffffff, 0, 9, 1.6); spot.position.set(0, 3.4, 2.4); s.add(spot);
  let talk = null, tint = new T.Color(0xffffff);
  const st = { w, bird, lamps, say(c) { talk = k.only(c); bird.level = () => talk?.level() || 0; return talk; }, light(i, v = 1) { lamps[i].on = v; tint.set(lamps[i].c); }, jump: 0, async heard() { while (talk && !talk.ended() && k.alive()) await k.wait(50); } };
  const cam = () => (w.cam.aspect < .8 ? [0, 3.1, 11.2, 0, 1.55, 0] : [0, 2.7, 8.6, 0, 1.45, 0]); w.look(...cam());
  w.run((dt) => {
    const t = performance.now() / 1000, loud = talk && !talk.ended() ? talk.level() : 0; bird.tick(dt); st.jump = Math.max(0, st.jump - dt); bird.g.position.y = .34 + Math.abs(Math.sin(st.jump * 9)) * .5 * Math.min(1, st.jump * 2); let any = 0;
    lamps.forEach((l, i) => { l.on = Math.max(0, l.on - dt * 1.5); any = Math.max(any, l.on); l.m.emissiveIntensity = .15 + l.on * 1.3; l.h.material.opacity = l.on * .9; }); spot.intensity = 6 * loud + 26 * any; spot.color.lerp(any > .02 ? tint : new T.Color(0xffffff), Math.min(1, dt * 8)); rings.forEach((o, i) => { const q = (t * .7 + i / 3) % 1; o.scale.setScalar(.9 + q * 1.35); o.material.opacity = Math.min(.8, loud) * (1 - q); }); look.tick?.(dt, t, w); w.look(...cam(), 5, dt); w.drift(dt);
  }); return st;
}
/** Buttons with faces. Keys 1, 2, 3... work too. */
export function faces(k, list, pick) {
  const row = document.createElement('div'); row.className = `faces n${list.length}`; row.innerHTML = list.map((e) => `<button data-e="${e}" disabled>${k.face(e)}<b>${k.feel(e)}</b></button>`).join(''); k.pad.append(row); const all = [...row.children];
  all.forEach((b) => { b.onclick = () => { if (!b.disabled && !k.held()) pick(b.dataset.e, b); }; }); k.on(window, 'keydown', (e) => { const b = all[Number(e.key) - 1]; if (b && !b.disabled && !e.repeat && !k.held()) pick(b.dataset.e, b); });
  return { row, all, pick: (e) => { const b = all.find((q) => q.dataset.e === e); b.classList.add('mine'); setTimeout(() => b.classList.remove('mine'), 900); }, lock: (x) => all.forEach((b) => { b.disabled = x; }), mark: (e, c) => { const b = all.find((q) => q.dataset.e === e); b.classList.add(c); setTimeout(() => b.classList.remove(c), 650); } };
}
export default function echo(k) {
  const trees = [], st = show(k, KINDS.map((e) => COLOUR[e]), { sky: 0xbfe6ff, ground: 0x8fd0a0, light: 1, grass: 200 }); for (let i = 0; i < 6; i++) { const g = tree(2.1 + (i % 3) * .35, [0x58b368, 0x79c257, 0x3f9c6b][i % 3]); g.position.set((i % 2 ? 1 : -1) * (4.6 + (i % 3) * 1.1), 0, -3 - i * 1.1); st.w.scene.add(g); trees.push(g); } [[-6, 7], [1, 8.4], [7, 7.2]].forEach(([x, y]) => { const c = cloud(1.2); c.position.set(x, y, -15); st.w.scene.add(c); });
  const dots = document.createElement('div'); dots.className = 'prog'; k.box.append(dots); let said = [], row = [], at = 0, len = 2, last = null, open = false;
  const f = faces(k, KINDS, async (e) => {
    if (!open) return; const want = row[at], i = KINDS.indexOf(want); f.mark(e, e === want ? 'yes' : 'no'); st.light(i); st.bird.feeling = want; dots.children[at].style.background = `#${COLOUR[want].toString(16).padStart(6, '0')}`;
    if (e !== want) { open = false; more.hidden = true; f.lock(true); f.mark(want, 'yes'); k.FX.bad(); st.w.shake = .5; k.toast(`${k.feel(want).replace(/<[^>]+>/g, ' ')}`, 'bad'); await k.wait(1500); if (!(await k.miss())) return; len = Math.max(2, row.length - 1); row = []; said = []; return play(); }
    k.sfx('chime', .4, .85 + at * .06); if (++at < row.length) return;
    open = false; f.lock(true); more.hidden = true; k.add(row.length * 5); k.FX.good(); k.toast(`+${row.length * 5}`, 'good'); st.bird.feeling = 'happy'; st.jump = 1; st.w.pop(0, 2.6, 1); len = Math.min(12, row.length + 1); await k.wait(1300); if (k.alive()) play();
  });
  // Hear the row once more, as often as you like. The tapping starts again from the first one.
  const more = document.createElement('button'); more.className = 'quiet more'; more.innerHTML = k.t('again'); more.hidden = true; k.pad.append(more); more.onclick = () => { if (!open || k.held()) return; open = false; more.hidden = true; f.lock(true); play(); };
  async function play() {
    while (row.length < len) { const last2 = row.slice(-2), pool = KINDS.filter((e) => (e !== 'fear' || row.length > 3) && !(last2.length === 2 && last2[0] === e && last2[1] === e)); row.push(k.any(pool)); } at = 0; st.bird.feeling = 'still'; dots.innerHTML = row.map(() => '<i></i>').join(''); k.toast(k.words('gmL1')); await k.wait(650);
    for (const [i, e] of row.entries()) { if (!k.alive()) return; const list = k.voices[e], c = said[i] ||= k.any(list.length > 1 ? list.filter((v) => v !== last) : list); last = c; dots.children[i]?.classList.add('on'); st.say(c); await st.heard(); dots.children[i]?.classList.remove('on'); await k.wait(170); }
    if (!k.alive()) return; f.lock(false); open = true; more.hidden = false; k.toast(k.words('gmEcho'));
  }
  play();
}
