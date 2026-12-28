// The Daily Challenge: ten voices, the same for everyone who plays in this language today. Name each feeling as fast as you can.
import { T, ball, box, group, mat, mesh } from '/world.js';
import { faces, show } from '/game-echo.js';

const KINDS = ['happy', 'sad', 'angry', 'fear', 'confused'], C = [0xffcb3d, 0x5f9df2, 0xf4523c, 0x9a78f0, 0x3fc9a2], TIME = 7;
export default function daily(k) {
  const beams = [], st = show(k, C, { sky: 0x2a2f78, ground: 0x3a3f8c, light: .62, grass: 0, tick: (dt, t) => beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .7 + i * 1.3) * .35; }) }), s = st.w.scene;
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.ConeGeometry(1.5, 12, 28, 1, true), new T.MeshBasicMaterial({ color: C[i], transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false, fog: false })); m.geometry.translate(0, -6, 0); m.position.set((i - 2) * 2.6, 10, -5); beams.push(m); s.add(m); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) { const b = group(ball(.3, mat([0x161b4d, 0x1d2360, 0x252b70][r]), 0, 0, 0), ball(.42, mat([0x161b4d, 0x1d2360, 0x252b70][r]), 0, -.6, 0, 1, .9, .7)); b.position.set((i - 7) * 1.05 + (r % 2) * .5, 1 + r * .7, -6.4 - r); s.add(b); }
  const star = new T.MeshBasicMaterial({ color: 0xe6ecff, fog: false }); for (let i = 0; i < 70; i++) { const m = mesh(new T.SphereGeometry(.05 + (i % 3) * .03, 6, 5), star, ((i * 37) % 60) - 30, 6 + (i * 13) % 17, -26); m.castShadow = false; s.add(m); }
  const bar = document.createElement('i'); bar.className = 'timebar'; const dots = document.createElement('div'); dots.className = 'prog'; k.box.append(bar, dots); const list = Array.from({ length: 10 }, (_, i) => k.lines[`q${i}`]); dots.innerHTML = list.map(() => '<i></i>').join('');
  let i = -1, open = false, from = 0, clip = null, clock = null; const left = () => (clip ? Math.max(0, TIME - Math.max(0, clip.time() - from)) : TIME);
  const f = faces(k, KINDS, (e) => { if (open) answer(e); });
  async function answer(e) {
    // The phone does not know the answers. The server keeps them, checks each guess and counts the points.
    open = false; f.lock(true); const body = { daily: { run: k.run, i, guess: e || 'late', left: left() }, session: k.session }; let r = await k.api('vote', body).catch(() => k.wait(500).then(() => k.api('vote', body)).catch((x) => { console.warn(x.message); return null; })); if (!k.alive()) return; if (!r) { k.toast('…'); return next(); }
    const { want, n } = r, ok = n > 0; if (e) f.mark(e, ok ? 'yes' : 'no'); f.mark(want, 'yes'); st.light(KINDS.indexOf(want)); st.bird.feeling = want; dots.children[i].className = ok ? 'yes' : 'no';
    if (ok) { k.add(n); k.sfx('chime', .5, .9 + i * .03); k.toast(`+${n}`, 'good'); st.w.pop(0, 2.7, 1, undefined, 9); } else { k.sfx('bad', .35); k.toast(k.feel(want).replace(/<[^>]+>/g, ' '), 'bad'); } await k.wait(1150); if (k.alive()) next();
  }
  async function next() {
    if (++i >= list.length) { st.bird.feeling = 'happy'; st.jump = 1.2; await k.wait(700); return k.end(); } st.bird.feeling = 'still'; clip = null; await k.wait(280); const c = list[i]; if (!c) return next(); dots.children[i].className = 'on'; from = c.onset; clip = st.say(c); f.lock(false); open = true;
  }
  clock = setInterval(() => { if (!k.alive()) { clearInterval(clock); bar.remove(); dots.remove(); return; } bar.style.transform = `scaleX(${left() / TIME})`; if (open && clip && left() <= 0) answer(null); }, 60); k.toast(k.words('gmL1')); setTimeout(() => k.alive() && next(), 700);
}
