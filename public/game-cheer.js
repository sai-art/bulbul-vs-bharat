// Cheer Up: the bulbul sits in the rain with one small worry. You have five messages, typed or spoken, to make it smile. Sarvam
// 105B plays the bird, decides how it feels, and Bulbul says the answer in that feeling. The weather follows the mood.
import { whileTyping } from '/react.js';
import { waiting } from '/sayit.js';
import { T, World, Being, ball, box, cloud, ease, group, mat, mesh, ring, tree } from '/world.js';

const TURNS = 5, GOAL = 80;
export default function cheer(k) {
  const w = new World(k.canvas, { sky: 0x8fa3b8, ground: 0x7fae86, fov: 40, clear: 3, grass: 240 }), s = w.scene, bird = new Being('bird', .62), wood = mat(0xa86a3d, { roughness: .8 }); bird.feeling = 'sad'; bird.g.position.set(0, .84, .15);
  s.add(bird.g, ...[-.32, 0, .32].map((z) => box(3.6, .1, .26, wood, 0, .8, z, .03)), ...[.0, .3].map((y) => box(3.6, .22, .08, wood, 0, 1.35 + y, -.55, .03)), ...[-1.5, 1.5].flatMap((x) => [box(.12, .8, .7, 0x39435a, x, .4, 0, .02), box(.1, 1, .08, 0x39435a, x, 1.25, -.55, .02)]));
  [[-4.6, -2.5, 3], [4.8, -3, 3.4], [-7, -6, 3.6], [7.4, -6.5, 3.1]].forEach(([x, z, h], i) => { const t = tree(h, [0x58b368, 0x3f9c6b][i % 2]); t.position.set(x, 0, z); s.add(t); });
  const grey = [[-4, 6.4, 1.5], [0, 7.2, 1.9], [4.2, 6.6, 1.5], [-8, 7, 1.4], [8, 7.1, 1.4]].map(([x, y, q], i) => { const c = cloud(q, 0x8f9bad); c.position.set(x, y, -7 - i % 2); c.x0 = x; s.add(c); return c; });
  const drops = new T.InstancedMesh(new T.CylinderGeometry(.012, .012, .42, 5), new T.MeshBasicMaterial({ color: 0xdcebff, transparent: true, opacity: .65 }), 260), at = Array.from({ length: 260 }, (_, i) => [((i * .7548) % 1 - .5) * 17, (i * .57) % 1 * 9, ((i * .317) % 1) * 11 - 6]), d = new T.Object3D(); drops.frustumCulled = false; s.add(drops);
  const bow = group(...[0xf4523c, 0xff9a3d, 0xffcb3d, 0x4fbf73, 0x5f9df2, 0x9a78f0].map((c, i) => { const o = ring(9 - i * .34, .17, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false }), Math.PI); o.castShadow = false; return o; })); bow.position.set(0, -1, -17); s.add(bow);
  const top = document.createElement('div'); top.className = 'cheer'; top.innerHTML = `<div class="mood"><i></i></div><p class="talk" id="chsay" aria-live="polite"></p><p class="note" id="chn"></p>`; k.box.append(top);
  const form = document.createElement('form'); form.id = 'chf'; form.innerHTML = `<input id="chm" maxlength="200" autocomplete="off" placeholder="${k.t('chType')}" aria-label="${k.t('chType')}"><button type="button" id="chk" aria-label="${k.t('agTalk')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button id="chs" aria-label="${k.t('sendWhy')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 20.5 4l-5.6 16.5-3.6-6.4z M11.3 14.1 20 4.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/></svg></button>`; k.pad.append(form);
  const $ = (q) => k.box.querySelector(q), past = [], worry = ((k.store.get('worry', Math.floor(Math.random() * 8)) + 1) % 8); k.store.set('worry', worry); let level = 20, sun = .1, turn = -1, busy = false, talk = null, rec = null, hop = 0; const lock = (x) => { busy = x; form.querySelectorAll('input,button').forEach((b) => { b.disabled = x; }); }, meter = () => { $('.mood i').style.width = `${level}%`; $('#chn').textContent = k.words('chLeft').replace('{n}', TURNS - Math.max(0, turn)); }; meter();
  async function send(what) {
    if (busy) return; lock(true); k.hush(); const line = $('#chsay'); line.className = 'talk wait'; let stop = waiting(line, k.words('agThink'), k.words('wtL')); bird.feeling = 'confused';
    try {
      const r = await k.api('agent', { do: 'talk', session: k.session, agent: 'friend', lang: k.lang(), past, worry, ...what }); if (!k.alive()) return;
      stop(); line.className = 'talk'; if (r.notice) { line.innerHTML = k.notice(r.notice); bird.feeling = 'still'; form.hidden = true; return; } // a message that needs care ends the game here
      past.push({ me: true, text: r.heard }, { me: false, text: r.say }); if (past.length > 6) past.splice(0, 2); turn++; const to = turn && r.action?.kind === 'mood' ? r.action.level : level, was = level; level = turn ? Math.max(0, Math.min(100, Math.max(was - 35, Math.min(was + 35, to)))) : 20;
      if (level > was) { k.sfx('magic', .35); if (level - was > 9) hop = 1; k.toast(`+${level - was}`, 'good'); } else if (level < was) k.sfx('bad', .3); line.textContent = r.say; k.add(level - k.score); meter(); const f = r.feeling === 'calm' ? (level >= 65 ? 'happy' : 'still') : r.feeling; bird.feeling = f;
      const note = $('#chn'), left2 = note.textContent; stop = waiting(note, k.words('agVoice'), k.words('wtL')); const v = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'voice', session: k.session, id: r.id }) }).then((q) => (q.ok ? q.arrayBuffer() : null)).catch(() => null); stop(); note.textContent = left2; if (!k.alive()) return;
      if (v) { talk = k.only(await k.decode(v)); bird.level = () => talk?.level() || 0; }
      if (level >= GOAL || turn >= TURNS) { while (talk && !talk.ended() && k.alive()) await k.wait(80); if (level >= GOAL) { bird.feeling = 'happy'; hop = 2; k.sfx('great', .5); w.pop(0, 3, 1, undefined, 40); await k.wait(1500); } else await k.wait(800); k.add(level + (level >= GOAL ? (TURNS - turn) * 8 : 0) - k.score); return k.end(); }
      lock(false); if (matchMedia('(hover: hover)').matches) $('#chm').focus({ preventScroll: true });
    } catch (e) { stop(); if (!k.alive()) return; line.className = 'talk'; line.textContent = e.message; bird.feeling = 'sad'; lock(false); if (what.text) $('#chm').value = what.text; }
  }
  whileTyping($('#chm'), (m) => { if (busy) return; k.hush(); bird.feeling = m || (level >= 65 ? 'happy' : 'sad'); });
  form.onsubmit = (e) => { e.preventDefault(); const text = $('#chm').value.trim(); if (!text || busy) return; $('#chm').value = ''; send({ text }); };
  $('#chk').onclick = async () => {
    if (rec?.state === 'recording') return rec.stop(); if (busy) return; k.hush(); let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { $('#chsay').textContent = 'The microphone is blocked. Allow it for this site, or type instead.'; return; } const free = () => stream.getTracks().forEach((q) => q.stop()); if (!k.alive()) return free();
    const parts = [], b = $('#chk'); rec = new MediaRecorder(stream); rec.ondataavailable = (e) => parts.push(e.data); const stop = setTimeout(() => rec.state === 'recording' && rec.stop(), 12000), watch = setInterval(() => { if (!k.alive() && rec.state === 'recording') rec.stop(); }, 300);
    rec.onstop = async () => { clearTimeout(stop); clearInterval(watch); free(); b.classList.remove('on'); if (!k.alive()) return; try { send({ audio: await k.base64(await k.toWav(new Blob(parts, { type: rec.mimeType }))) }); } catch { $('#chsay').textContent = 'This recording could not be read. Try again, or type instead.'; } }; rec.start(); b.classList.add('on');
  };
  const DARK = new T.Color(0x8396ab), LIGHT = new T.Color(0x9fdcff), G1 = new T.Color(0x6f9a78), G2 = new T.Color(0x8fdc84), sky = new T.Color(), ground = new T.Color(); let painted = -1;
  const cam = () => (w.cam.aspect < .8 ? [0, 2.9, 10.6, 0, 2.5, 0] : [0, 2.6, 8.8, 0, 1.95, 0]); w.look(...cam()); send({ text: k.words('chHi') });
  w.run((dt) => {
    const t = performance.now() / 1000; if (!k.alive()) top.hidden = true; sun = ease(sun, Math.max(0, Math.min(1, (level - 18) / 62)), 1.1, dt); if (Math.abs(sun - painted) > .012) { painted = sun; sky.copy(DARK).lerp(LIGHT, sun); ground.copy(G1).lerp(G2, sun); w.paint(sky, ground); w.key.intensity = 1 + sun * 1.5; w.hemi.intensity = 1.25 + sun * .55; w.sun.material.opacity = sun; bow.children.forEach((o) => { o.material.opacity = Math.max(0, sun - .55) * 1.5; }); }
    grey.forEach((c, i) => { c.position.x = c.x0 + Math.sign(c.x0 || 1) * sun * 7 + Math.sin(t * .3 + i) * .2; c.children.forEach((q) => { q.material.color.setHex(0x8f9bad).lerp(new T.Color(0xffffff), sun); }); }); const many = Math.round(260 * Math.max(0, 1 - sun * 1.7)); drops.count = many; for (let i = 0; i < many; i++) { const p = at[i]; p[1] -= dt * 11; if (p[1] < 0) p[1] += 9; d.position.set(p[0], p[1], p[2]); d.updateMatrix(); drops.setMatrixAt(i, d.matrix); } drops.instanceMatrix.needsUpdate = true;
    hop = Math.max(0, hop - dt); bird.g.position.y = .84 + Math.abs(Math.sin(hop * 9)) * .55 * Math.min(1, hop * 2); bird.tick(dt); w.look(...cam(), 5, dt); w.drift(dt);
  });
}
