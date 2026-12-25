// A short, tall video of the 3D bulbul saying one reply. It is made on the visitor's own phone and is not uploaded.
import { Actor } from '/cast.js';
import { Stage } from '/stage3d.js';
const W = 720, H = 1280, INK = '#16243b', FONT = "Anek, 'Nirmala UI', 'Noto Sans', sans-serif";

export async function makeClip({ wav, env, text, agent, feeling, title, colour, on, stop }) {
  const type = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) throw new Error('This browser cannot make videos. Try Chrome.');
  await document.fonts.load('800 60px Anek').catch(() => {});
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const g = canvas.getContext('2d');
  const pic = document.createElement('canvas'), stage = await new Stage(pic, { ratio: 1, still: true }).ready(), actor = new Actor(document.createElement('div'), { manual: true });
  actor.stage = stage; actor.box = [W, 800, 172, W / 2, 335]; actor.set('bulbul', feeling, '', agent); actor.look = [.12, 0];
  const ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); const voice = await ac.decodeAudioData(wav.slice(0)), out = ac.createMediaStreamDestination(), src = ac.createBufferSource(); src.buffer = voice; src.connect(out);
  // Words appear as they are spoken. The timing is an estimate from the length of each word.
  const words = text.split(' '), total = words.reduce((n, w) => n + w.length + 1, 0); let run = 0; const at = words.map((w) => { const s = run / total; run += w.length + 1; return s; });
  let size = 58, lines; do { size -= 3; g.font = `700 ${size}px ${FONT}`; lines = [[]]; let x = 0; words.forEach((w, i) => { const len = g.measureText(w + ' ').width; if (x + len > W - 96 && x) { lines.push([]); x = 0; } lines.at(-1).push({ w, i, x, len }); x += len; }); } while (lines.length * size * 1.32 > 330 && size > 26);
  const lead = .45, end = lead + voice.duration + 1.1; let t0 = 0;
  const draw = (t, dt) => {
    const said = (t - lead) / voice.duration; actor.level = () => env[Math.floor((t - lead) / .02)] || 0; actor.draw(dt);
    g.fillStyle = colour; g.fillRect(0, 0, W, H); const k = .5 + Math.sin(t * 1.5) * .02; const glow = g.createRadialGradient(W / 2, 520, 40, W / 2, 520, 620 * k * 2); glow.addColorStop(0, 'rgba(255,255,255,.55)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.drawImage(pic, 0, 128); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 868, W, H - 868 + 60, [44, 44, 0, 0]); g.fill();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = `800 44px ${FONT}`; g.fillText(title.slice(0, 22), 48, 92);
    g.font = `700 28px ${FONT}`; const tag = 'AI voice', tw = g.measureText(tag).width + 40; g.fillStyle = INK; g.beginPath(); g.roundRect(W - 48 - tw, 54, tw, 50, 25); g.fill(); g.fillStyle = '#fff'; g.fillText(tag, W - 28 - tw, 89);
    g.font = `700 ${size}px ${FONT}`; const top = 868 + (330 - lines.length * size * 1.32) / 2 + size * .95;
    lines.forEach((l, r) => l.forEach(({ w, i, x }) => { g.globalAlpha = said >= at[i] ? 1 : .22; g.fillStyle = INK; g.fillText(w, 48 + x, top + r * size * 1.32); })); g.globalAlpha = 1;
    g.fillStyle = INK; g.font = `600 27px ${FONT}`; g.textAlign = 'center'; g.fillText(location.host, W / 2, H - 34);
  };
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5e6, audioBitsPerSecond: 128000 }), parts = []; rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => { rec.onstop = r; }); let hid = false, gone = false;
  try {
    draw(0, .03); rec.start(500); t0 = ac.currentTime; src.start(t0 + lead); let last = t0;
    await new Promise((r) => { const tick = () => { const now = ac.currentTime, t = now - t0; hid ||= document.hidden; gone = stop?.(); draw(t, Math.min(.05, Math.max(.001, now - last))); last = now; on?.(Math.min(1, t / end)); if (t >= end || gone) r(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  } finally { if (rec.state !== 'inactive') rec.stop(); await done; stream.getTracks().forEach((k) => k.stop()); ac.close(); actor.leave(); }
  if (hid) throw new Error('The video stopped because you left this page. Please try again and stay here.');
  const kind = type.split(';')[0]; return new File(parts, `bulbul.${kind.endsWith('mp4') ? 'mp4' : 'webm'}`, { type: kind });
}
