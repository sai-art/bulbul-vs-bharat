// Save Midnight without 3D: the same story on a drawn stage, for phones and browsers that cannot show the village.
import { mood, stage } from '/flat.js';
import { portrait } from '/cast.js';
export function drawn(k) {
  const d = stage(k, 'nightstage', '<div class="skyline" aria-hidden="true"><i>🌙</i><b>🏠</b><b>🌳</b><b>🏠</b><b>🕰️</b><b>🏠</b></div><div class="birdie" aria-hidden="true"></div>'), who = d.querySelector('.birdie'), row = d.querySelector('.skyline'); let kind = 'person', now = 'still', level = () => 0, on = true;
  const draw = (f, move = '') => { now = f; who.innerHTML = portrait(kind, f); who.className = 'birdie'; void who.offsetWidth; if (move) who.classList.add(move); }, beat = () => { if (!k.alive() && !on) return; if (!who.isConnected) return; who.style.scale = String(1 + Math.min(1, level()) * .06); requestAnimationFrame(beat); }; beat();
  return {
    async go(n) { kind = n === 1 ? 'bulbul' : 'person'; who.style.opacity = 0; row.style.transform = `translateX(${-n * 60}px)`; await k.wait(350); draw(['angry', 'fear', 'sad'][n], 'hop'); who.style.opacity = 1; },
    feel(f) { if (f !== now) draw(f, f === 'happy' ? 'hop' : ''); }, mouth(f) { level = f; }, async win() { draw('happy', 'dance'); await k.wait(1100); },
    async tower() { kind = 'bulbul'; row.style.transform = 'translateX(-180px)'; draw('happy', 'hop'); await k.wait(500); }, strike() { mood(who, 'happy', 'hop'); }, party() { draw('happy', 'dance'); on = false; }
  };
}
