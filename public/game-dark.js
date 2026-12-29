// Blindfold: the screen is dark. A friend calls you with a happy voice. Turn until the voice is loudest, then go. Later an angry
// voice tries to trick you from another side.
import { T, World, Being, ball, box, ease, mat, mesh, pill, tree } from '/world.js';

const near = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), WIDE = (level) => Math.max(.46, 1.1 - level * .08), TRICK = 4; // easy at first, then narrower. The angry voice joins in round four
export default function dark(k) {
  const w = new World(k.canvas, { sky: 0x24386f, ground: 0x2c4680, fov: 58, light: .7, clear: 9, grass: 60, sun: null }), s = w.scene, friend = new Being('bird', .46), foe = new Being('person', .5, { shirtTone: 0x7d2230, collarTone: 0x5a1622 }); friend.g.visible = foe.g.visible = false; s.add(friend.g, foe.g);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, t = tree(2.2 + (i * 5 % 4) * .5, 0x24427a); t.position.set(Math.sin(a) * (10 + i % 3), 0, -Math.cos(a) * (10 + i % 3)); s.add(t); }
  const glow = new T.MeshBasicMaterial({ color: 0xffe58a }), star = new T.MeshBasicMaterial({ color: 0xdfe8ff }); for (let i = 0; i < 90; i++) { const a = i * 2.4, m = mesh(new T.SphereGeometry(.05 + (i % 3) * .03, 6, 5), star, Math.sin(a) * 30, 6 + (i * 7 % 19), -Math.cos(a) * 30); m.castShadow = false; s.add(m); }
  const flies = Array.from({ length: 16 }, (_, i) => { const m = mesh(new T.SphereGeometry(.05, 8, 6), glow); m.castShadow = false; m.a = i * .9; m.d = 4 + i % 4; s.add(m); return m; }); const moon = ball(1.6, new T.MeshBasicMaterial({ color: 0xfff3cf }), 9, 13, -24); moon.castShadow = false; s.add(moon);
  let face = 0, want = 0, where = 0, liar = null, busy = true, level = 0, left = 0, clock = 1, total = 1, light = 0, voiceA = null, voiceB = null, spin = 0; const bar = document.createElement('i'); bar.className = 'timebar'; k.box.append(bar);
  const gain = (d) => .1 + .9 * ((1 + Math.cos(d)) / 2) ** 3, put = (h, a, v = 1) => { const d = near(a, face); h?.place(Math.sin(d) * .95, gain(d) * v); };
  /** One voice at a time, with a rest in between. From round four the friend and the angry one take turns, so they never talk over each other. */
  async function talk(mine) {
    for (let turn = 0; mine === level && !busy && k.alive(); turn++) {
      const trick = liar !== null && turn % 2 === 1, h = k.say(k.any(trick ? k.voices.angry : k.voices.happy), { gain: 0 }); voiceA = trick ? null : h; voiceB = trick ? h : null; put(h, trick ? liar : where, trick ? .9 : 1);
      while (h && !h.ended() && mine === level && !busy && k.alive()) await k.wait(60); if (mine !== level || busy) return; await k.wait(850);
    }
  }
  // The clock counts only the quiet moments between the calls.
  function deal() { level++; where = face + (k.rand() < .5 ? -1 : 1) * (.8 + k.rand() * (level < 3 ? 1 : 2.1)); liar = level >= TRICK ? where + (k.rand() < .5 ? -1 : 1) * (1.6 + k.rand() * 1.2) : null; total = clock = Math.max(7, 13 - level * .5); friend.g.visible = foe.g.visible = false; light = 0; busy = false; talk(level); }
  const turnBy = (dir) => () => { spin = dir; }; k.pad.classList.add('three'); k.button('lf', '<span aria-hidden="true">◀</span>', 'ArrowLeft', turnBy(-1), () => { spin = 0; }).b.setAttribute('aria-label', '◀'); k.button('gob', `<span>${k.t('gmGo')}</span>`, [' ', 'Enter', 'ArrowUp'], go); k.button('rt', '<span aria-hidden="true">▶</span>', 'ArrowRight', turnBy(1), () => { spin = 0; }).b.setAttribute('aria-label', '▶');
  let drag = null; k.on(k.canvas, 'pointerdown', (e) => { drag = e.clientX; k.canvas.setPointerCapture?.(e.pointerId); }); k.on(k.canvas, 'pointermove', (e) => { if (drag === null || busy) return; want -= (e.clientX - drag) * .0065; drag = e.clientX; }); for (const t of ['pointerup', 'pointercancel']) k.on(window, t, () => { drag = null; });
  async function go() {
    if (busy) return; busy = true; k.hush(); const ok = clock > 0 && Math.abs(near(where, face)) < WIDE(level), quick = total - clock < 3; const place = (b, a, d) => { b.g.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); b.g.rotation.y = -a; b.g.visible = true; }; light = 1;
    if (ok) { want = face + near(where, face); place(friend, where, 4); friend.feeling = 'happy'; k.add(quick ? 20 : 10); k.FX.good(); k.toast(quick ? '+20' : '+10', 'good'); w.pop(Math.sin(where) * 3.6, 2, -Math.cos(where) * 3.6); await k.wait(1500); }
    else { place(friend, where, 4.4); friend.feeling = 'sad'; const tricked = liar !== null && Math.abs(near(liar, face)) < .7; if (tricked) { place(foe, liar, 3.6); foe.feeling = 'angry'; want = face + near(liar, face); w.shake = 1; } else want = face + near(where, face); k.FX.bad(); k.toast(k.words(tricked ? 'gmCaught' : 'gmLost'), 'bad'); await k.wait(1800); if (!(await k.miss())) return; }
    if (k.alive()) deal();
  }
  w.look(0, 1.5, 0, 0, 1.4, -1); setTimeout(() => { if (k.alive()) deal(); }, 400);
  w.run((dt) => {
    if (!k.alive()) bar.remove(); if (!busy) { want += spin * dt * 2; if (!(voiceA && !voiceA.ended()) && !(voiceB && !voiceB.ended())) clock -= dt; if (clock <= 0) go(); } face = ease(face, want, 14, dt); if (!busy) { put(voiceA, where); if (liar !== null) put(voiceB, liar, .9); } bar.style.transform = `scaleX(${Math.max(0, clock / total)})`;
    const v = ease(w.hemi.intensity, light ? 1.7 : 1.05, 9, dt); w.hemi.intensity = v; w.key.intensity = ease(w.key.intensity, light ? 1.8 : .9, 9, dt); friend.tick(dt); foe.tick(dt); friend.g.position.y = friend.feeling === 'happy' ? Math.abs(Math.sin(performance.now() / 150)) * .4 : 0;
    const now = performance.now() / 1000; flies.forEach((f, i) => { if (level && level < 6 && !busy) f.a += near(where + (i - 8) * .09, f.a) * Math.min(1, dt * .8); // for the first five rounds the fireflies drift to the friend, so the eye can help the ear
      f.position.set(Math.sin(f.a + Math.sin(now * .2 + i) * .3) * f.d, 1.2 + Math.sin(now * .9 + i * 2) * .7, -Math.cos(f.a + Math.sin(now * .2 + i) * .3) * f.d); f.visible = Math.sin(now * 1.3 + i * 1.7) > -.3; });
    w.look(0, 1.5, 0, Math.sin(face), 1.42, -Math.cos(face)); w.drift(dt);
  });
}
