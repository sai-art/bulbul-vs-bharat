// The Daily Challenge: ten voices, the same for everyone who plays in this language today. Name each feeling as fast as you can.
import { T, mat } from '/world.js';
import { faces, show } from '/game-echo.js';

const KINDS = ['happy', 'sad', 'angry', 'fear', 'confused'], C = [0xffcb3d, 0x5f9df2, 0xf4523c, 0x9a78f0, 0x3fc9a2], TIME = 7;
export default function daily(k) {
  const beams = [], st = show(k, C, { sky: 0x2a2f78, ground: 0x3a3f8c, light: .62, grass: 0, tick: (dt, t) => beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .7 + i * 1.3) * .35; }) }), s = st.w.scene;
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.ConeGeometry(1.5, 12, 28, 1, true), new T.MeshBasicMaterial({ color: C[i], transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false, fog: false })); m.geometry.translate(0, -6, 0); m.position.set((i - 2) * 2.6, 10, -5); beams.push(m); s.add(m); }
  // The crowd and the stars are each drawn in one go, so that a slow phone keeps up with the voices.
  const put = new T.Object3D(), many = (geo, m, n, at) => { const o = new T.InstancedMesh(geo, m, n); for (let j = 0; j < n; j++) { at(j, put); put.updateMatrix(); o.setMatrixAt(j, put.matrix); } o.frustumCulled = false; s.add(o); return o; }, seat = (j) => [(j % 15 - 7) * 1.05 + (Math.floor(j / 15) % 2) * .5, 1 + Math.floor(j / 15) * .7, -6.4 - Math.floor(j / 15)], dark = mat(0x1d2360);
  many(new T.SphereGeometry(.3, 12, 9), dark, 45, (j, o) => { o.position.set(...seat(j)); o.scale.set(1, 1, 1); }); many(new T.SphereGeometry(.42, 12, 9), dark, 45, (j, o) => { const [x, y, z] = seat(j); o.position.set(x, y - .6, z); o.scale.set(1, .9, .7); });
  many(new T.SphereGeometry(.05, 6, 5), new T.MeshBasicMaterial({ color: 0xe6ecff, fog: false }), 70, (j, o) => { o.position.set(((j * 37) % 60) - 30, 6 + (j * 13) % 17, -26); o.scale.setScalar(1 + (j % 3) * .6); });
  const bar = document.createElement('i'); bar.className = 'timebar'; const dots = document.createElement('div'); dots.className = 'prog'; k.box.append(bar, dots); const list = Array.from({ length: 10 }, (_, i) => k.lines[`q${i}`]); dots.innerHTML = list.map(() => '<i></i>').join('');
  let i = -1, open = false, quiet = 0, rest = 0, clip = null, clock = null, seen = performance.now(); const left = () => (clip ? Math.max(0, TIME - (clip.ended() ? (performance.now() - (quiet ||= performance.now()) - rest) / 1000 : 0)) : TIME); // the clock starts when the voice has finished, and stands still during a pause
  const f = faces(k, KINDS, (e) => { if (open) answer(e); });
  async function answer(e) {
    // The phone does not know the answers. The server keeps them, checks each guess and counts the points.
    open = false; if (e) f.pick(e); f.lock(true); const body = { daily: { run: k.run, i, guess: e || 'late', left: left() }, session: k.session }; let r = await k.api('vote', body).catch(() => k.wait(500).then(() => k.api('vote', body)).catch((x) => { console.warn(x.message); return null; })); if (!k.alive()) return; if (!r) { k.toast('…'); return next(); }
    const { want, n } = r, ok = n > 0; if (e) f.mark(e, ok ? 'yes' : 'no'); f.mark(want, 'yes'); st.light(KINDS.indexOf(want)); st.bird.feeling = want; dots.children[i].className = ok ? 'yes' : 'no';
    if (ok) { k.add(n); k.sfx('chime', .5, .9 + i * .03); k.toast(`+${n}`, 'good'); st.w.pop(0, 2.7, 1, undefined, 9); } else { k.sfx('bad', .35); k.toast(k.feel(want).replace(/<[^>]+>/g, ' '), 'bad'); } await k.wait(ok ? 650 : 1100); if (k.alive()) next();
  }
  async function next() {
    if (++i >= list.length) { st.bird.feeling = 'happy'; st.jump = 1.2; await k.wait(700); return k.end(); } st.bird.feeling = 'still'; clip = null; await k.wait(120); const c = list[i]; if (!c) return next(); dots.children[i].className = 'on'; quiet = rest = 0; clip = st.say(c); f.lock(false); open = true;
  }
  clock = setInterval(() => { const now = performance.now(); if (quiet && (k.held() || document.hidden)) rest += now - seen; seen = now; if (!k.alive()) { clearInterval(clock); bar.remove(); dots.remove(); return; } bar.style.transform = `scaleX(${left() / TIME})`; if (open && clip && left() <= 0) answer(null); }, 60); k.toast(k.words('gmL1')); setTimeout(() => k.alive() && next(), 700);
}
