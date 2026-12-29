// What the quick games share: a drawn bird that moves, a stage without 3D, confetti, and the voices of fixed lines.
// Everything here is drawn by the page itself, so it adds almost nothing to the size of the app and works on phones without 3D.
import { portrait } from '/cast.js';

export const calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The bird. move: dance, hop, shake, breathe or nothing. */
export const birdie = (feeling = 'still', move = '') => `<div class="birdie ${move}" aria-hidden="true">${portrait('bulbul', feeling)}</div>`;
export function mood(el, feeling, move = '') { if (!el) return; const b = el.classList.contains('birdie') ? el : el.querySelector('.birdie'); b.innerHTML = portrait('bulbul', feeling); b.className = 'birdie'; void b.offsetWidth; if (move) b.classList.add(move); }
/** The place where a quick game is drawn. It goes away with the game. */
export function stage(k, cls, html) { const d = document.createElement('div'); d.className = `flatg ${cls}`; d.innerHTML = html; k.box.append(d); return d; }
/** Starts a short CSS animation again, however often it is asked for. */
export function kick(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
export function confetti(n = 70) {
  if (calmly()) return; const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true'); document.body.append(box); const ink = ['#ffcb3d', '#ff5d73', '#5f9df2', '#4fbf73', '#9a78f0'];
  for (let i = 0; i < n; i++) { const b = document.createElement('i'); b.style.cssText = `left:${Math.random() * 100}%;background:${ink[i % 5]};width:${6 + Math.random() * 7}px;height:${8 + Math.random() * 10}px`; box.append(b); b.animate([{ transform: `translateY(-12vh) rotate(0)` }, { transform: `translate(${(Math.random() - .5) * 26}vw, 112vh) rotate(${(Math.random() - .5) * 1400}deg)` }], { duration: 1900 + Math.random() * 1700, delay: Math.random() * 500, easing: 'cubic-bezier(.25,.5,.6,1)', fill: 'both' }); } setTimeout(() => box.remove(), 4300);
}
const kept = new Map();
/** The voice of a fixed line. A line without a voice gives null, and the game shows the words alone. */
export function fixed(k, name) { if (!kept.has(name)) { kept.set(name, fetch('/api/audio?zone=' + name).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${name}: ${r.status}`)))).then((b) => k.decode(b)).catch((e) => { console.warn(e.message); kept.delete(name); return null; })); if (kept.size > 40) kept.delete(kept.keys().next().value); } return kept.get(name); }
/** Waits until a voice has finished, or the game is over. */
export async function heard(k, h, most = 9000) { const end = Date.now() + most; while (h && !h.ended() && k.alive() && Date.now() < end) await k.wait(50); }
export const shuffle = (list, r = Math.random) => list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
/** A clock that stops while the game is paused. `draw` gets the part that is left, from 1 to 0. */
export function clock(k, ms, draw, done) { let left = ms, last = performance.now(), on = true; const tick = (now) => { if (!on || !k.alive()) return; if (!k.held() && !document.hidden) left -= Math.min(100, now - last); last = now; draw(Math.max(0, left / ms)); if (left <= 0) { on = false; return done(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); return { stop() { on = false; return Math.max(0, left); } }; }
/** The score as a square picture for a status or a chat. It is drawn on the phone and goes only where the player sends it. */
export async function scoreCard({ game, score, name, dare, rank }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1080; await document.fonts?.ready; const font = (w, s) => `${w} ${s}px Anek, 'Nirmala UI', system-ui, sans-serif`;
  g.fillStyle = '#ffcb3d'; g.fillRect(0, 0, 1080, 1080); g.fillStyle = '#ffe08a'; for (let i = 0; i < 16; i++) { g.save(); g.translate(540, 470); g.rotate((i * Math.PI) / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1100); g.lineTo(90, -1100); g.fill(); g.restore(); }
  const svg = portrait('bulbul', 'happy').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="580" '), img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); g.save(); g.beginPath(); g.arc(300, 420, 235, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); g.drawImage(img, 75, 175, 450, 502); g.restore();
  const fit = (t, w, s, most) => { do { g.font = font(w, s); s -= 4; } while (g.measureText(t).width > most && s > 24); }; g.fillStyle = '#16243b'; g.textAlign = 'center'; fit(String(score), 800, 300, 460); g.fillText(String(score), 790, 520); fit(game, 800, 92, 960); g.fillText(game, 540, 118); fit(name || '', 700, 64, 480); g.fillText(name || '', 790, 610); fit(rank || '', 600, 46, 480); g.fillText(rank || '', 790, 672);
  g.fillStyle = '#16243b'; g.beginPath(); g.roundRect ? g.roundRect(60, 770, 960, 230, 48) : g.rect(60, 770, 960, 230); g.fill(); g.fillStyle = '#fff'; fit(dare, 700, 58, 880); g.fillText(dare, 540, 868); g.fillStyle = '#ffcb3d'; g.font = font(700, 46); g.fillText(location.host, 540, 948); return new Promise((r) => { c.toBlob((b) => r(new File([b], 'bulbul-score.png', { type: 'image/png' })), 'image/png'); });
}
