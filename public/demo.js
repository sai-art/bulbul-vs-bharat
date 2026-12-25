// Films the demo inside the owner's browser: a canvas for the picture, Web Audio for the sound, one recorder for both.
import { Actor, COLOURS, face, portrait } from '/cast.js';
import { FEELINGS, LANGUAGES } from '/languages.js';

const INK = '#16243b', W = 1920, H = 1080, FONT = "Anek, 'Nirmala UI', system-ui, sans-serif";
const NAMES = { happy: 'Happy', sad: 'Sad', angry: 'Angry', fear: 'Scared', confused: 'Confused' };
const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

/** Draws our own simple SVG shapes on a canvas. */
function paintNode(g, el) {
  if (el.nodeType !== 1) return;
  g.save(); const a = (k, d = 0) => Number(el.getAttribute(k) ?? d);
  for (const [, op, args] of (el.getAttribute('transform') || '').matchAll(/(\w+)\(([^)]*)\)/g)) { const v = args.split(/[\s,]+/).filter(Boolean).map(Number); if (op === 'translate') g.translate(v[0], v[1] || 0); if (op === 'rotate') g.rotate((v[0] * Math.PI) / 180); if (op === 'scale') g.scale(v[0], v[1] ?? v[0]); }
  if (el.hasAttribute('opacity')) g.globalAlpha *= a('opacity');
  let p = null; const tag = el.tagName.toLowerCase();
  if (tag === 'path') p = new Path2D(el.getAttribute('d') || '');
  if (tag === 'circle' || tag === 'ellipse') { p = new Path2D(); p.ellipse(a('cx'), a('cy'), Math.max(0, a('rx', a('r'))), Math.max(0, a('ry', a('r'))), 0, 0, 7); }
  if (tag === 'rect') { p = new Path2D(); p.roundRect(a('x'), a('y'), a('width'), a('height'), a('rx')); }
  if (p) { const fill = el.getAttribute('fill') || '#000', stroke = el.getAttribute('stroke'); if (fill !== 'none') { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = a('stroke-width', 1); g.lineCap = el.getAttribute('stroke-linecap') || 'butt'; g.lineJoin = el.getAttribute('stroke-linejoin') || 'miter'; g.stroke(p); } }
  for (const c of el.children) paintNode(g, c);
  g.restore();
}
const still = (markup) => new DOMParser().parseFromString(markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement;
const at = (g, x, y, k, node) => { g.save(); g.translate(x, y); g.scale(k, k); paintNode(g, node); g.restore(); };
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('A demo picture is missing. Upload the public folder again.')); i.src = src; });

export async function makeDemo(canvas, { api, clips, say }) {
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type) throw new Error('This browser cannot make videos. Open this page in Chrome on a laptop.');
  const ac = new AudioContext({ sampleRate: 48000 }); await ac.resume();
  const decode = async (buf) => ac.decodeAudioData(buf);
  const voice = {}; for (const e of FEELINGS) { say(`Getting the ${NAMES[e].toLowerCase()} voice…`); const r = await fetch('/api/audio?id=' + clips[e]); if (!r.ok) throw new Error('A voice could not be loaded. Try again.'); voice[e] = await decode(await r.arrayBuffer()); }
  const talk = [];
  for (let i = 0; i < 7; i++) { say(`Recording the narrator, part ${i + 1} of 7. This voice is slow, so keep this page open.`); const n = await api({ action: 'narrate', part: i }); talk.push({ text: n.text.replace('भारत', 'Bharat'), buf: await decode(Uint8Array.from(atob(n.audio), (c) => c.charCodeAt(0)).buffer) }); }
  const shots = Object.fromEntries(await Promise.all(['guess', 'reveal', 'act', 'results'].map(async (k) => [k, await picture(`/demo/${k}.png`)])));
  await Promise.all([document.fonts.load(`800 80px Anek`), document.fonts.load('600 40px Anek'), ...Object.values(LANGUAGES).map((l) => document.fonts.load('600 40px Anek', l.name))]);

  // ---- the plan: every cue starts when the one before it has finished
  const cues = [], add = (kind, buf, extra = {}, gap = .35) => { const start = cues.length ? cues.at(-1).end + cues.at(-1).gap : .8; const c = { kind, start, end: start + buf.duration, buf, gap, ...extra }; cues.push(c); return c; };
  const say0 = add('say', talk[0].buf, { text: talk[0].text }, .4), say1 = add('say', talk[1].buf, { text: talk[1].text }, .5);
  const five = FEELINGS.map((e) => add('voice', voice[e], { feeling: e }, .75));
  const say2 = add('say', talk[2].buf, { text: talk[2].text }, .3), play = add('voice', voice.angry, { feeling: 'angry', hidden: true }, 2.2);
  const say3 = add('say', talk[3].buf, { text: talk[3].text }, .5), say4 = add('say', talk[4].buf, { text: talk[4].text }, .5), say5 = add('say', talk[5].buf, { text: talk[5].text }, .5), say6 = add('say', talk[6].buf, { text: talk[6].text }, .1);
  const total = say6.end + 3.2;
  const env = (c) => (c.level ||= (() => { const d = c.buf.getChannelData(0), n = Math.floor(c.buf.sampleRate * .02), o = []; for (let i = 0; i < d.length; i += n) { let s = 0; for (let j = i; j < Math.min(i + n, d.length); j++) s += d[j] * d[j]; o.push(Math.sqrt(s / n)); } const top = Math.max(.01, ...o); return o.map((v) => v / top); })());

  // ---- sound
  const out = ac.createMediaStreamDestination(), master = ac.createGain(); master.connect(out); master.connect(ac.destination);
  const t0 = ac.currentTime + .4;
  for (const c of cues) { const s = ac.createBufferSource(); s.buffer = c.buf; s.connect(master); s.start(t0 + c.start); }
  const note = (when, hz, vol, len) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.value = hz; v.gain.setValueAtTime(0, when); v.gain.linearRampToValueAtTime(vol, when + .01); v.gain.exponentialRampToValueAtTime(.0001, when + len); o.connect(v).connect(master); o.start(when); o.stop(when + len + .05); };
  const tune = [262, 392, 330, 440, 294, 392, 349, 440]; for (let i = 0, t = 0; t < total - 2; i++, t += .42) { const quiet = cues.some((c) => c.kind === 'voice' && t > c.start - .5 && t < c.end + .3); if (!quiet) note(t0 + t, tune[i % 8] / 2, .035, .5); }
  for (const c of five) note(t0 + c.start - .22, 523, .09, .25); note(t0 + play.end + .75, 659, .1, .5); note(t0 + play.end + .87, 880, .1, .6);

  // ---- picture
  const g = canvas.getContext('2d', { alpha: false }), bird = new Actor(document.createElement('div')), person = new Actor(document.createElement('div')), blob = new Actor(document.createElement('div'));
  person.set('person', 'still'); bird.set('bulbul', 'still'); blob.set('hidden', 'still');
  const facesArt = Object.fromEntries(FEELINGS.map((e) => [e, still(face(e))])), small = { person: still(portrait('person', 'happy')), bird: still(portrait('bulbul', 'confused')) };
  const text = (s, x, y, size, weight = 800, align = 'left', colour = INK) => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.fillStyle = colour; g.fillText(s, x, y); };
  const lines = (s, max) => { const o = ['']; for (const w of s.split(' ')) { const next = (o.at(-1) + ' ' + w).trim(); if (g.measureText(next).width > max && o.at(-1)) o.push(w); else o[o.length - 1] = next; } return o; };
  const heading = (s, x, y, size, max) => { g.font = `800 ${size}px ${FONT}`; lines(s, max).forEach((l, i) => text(l, x, y + i * size * 1.02, size)); };
  const phone = (img, x, y, h, k) => { const w = (h * img.width) / img.height, dy = (1 - ease(k)) * 160; g.save(); g.globalAlpha = ease(k * 1.6); g.translate(0, dy); g.fillStyle = INK; g.beginPath(); g.roundRect(x - 14, y - 14, w + 28, h + 28, 48); g.fill(); g.beginPath(); g.roundRect(x, y, w, h, 36); g.clip(); g.drawImage(img, x, y, w, h); g.restore(); return w; };
  let ground = COLOURS.still, from = ground, turn = 9; const flood = (c) => { if (c !== ground) { from = ground; ground = c; turn = 0; } };
  const inside = (c, t, tail = c.gap) => t >= c.start - .12 && t < c.end + tail;
  const loud = (c, t) => env(c)[Math.floor((t - c.start) / .02)] || 0;

  function draw(t, dt) {
    turn += dt; const now = cues.find((c) => t >= c.start && t < c.end);
    bird.level = person.level = blob.level = () => 0;
    const feel = five.find((c) => inside(c, t, .6)), shown = t > play.end + .7 && t < say3.start - .1;
    flood(feel ? COLOURS[feel.feeling] : shown ? COLOURS.angry : t > say6.start - .2 ? COLOURS.happy : COLOURS.still);
    g.fillStyle = from; g.fillRect(0, 0, W, H); g.fillStyle = ground; g.beginPath(); g.arc(W / 2, H * .6, 1300 * ease(turn / .7), 0, 7); g.fill();
    if (t < say1.end + .3) {
      // Opening: the hidden voice, listening
      blob.level = () => (now ? loud(now, t) : 0); blob.draw(dt); at(g, 480, 520, 2, blob.svg);
      if (t < say1.start - .1) heading(t < (say0.start + say0.end) / 2 ? 'AI voices now promise real feeling' : 'Only people can say if it is true', 900, 440, 120, 900); else { heading('One line. Five feelings.', 900, 440, 130, 900); }
    } else if (t < say2.start - .1) {
      // The heart of the film: the same words, five times
      const c = feel || five.find((x) => x.start > t) || five[4]; bird.set('bulbul', feel ? c.feeling : 'still'); bird.level = () => (now === c ? loud(c, t) : 0); bird.draw(dt); at(g, 960, 640, 2.5, bird.svg);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(610, 60, 700, 110, [55, 55, 55, 10]); g.fill(); text('“Who told you this?”', 960, 134, 58, 700, 'center');
      if (feel) { const k = ease((t - c.start + .12) / .3); g.save(); g.globalAlpha = k; text(NAMES[c.feeling], 110, 620 + (1 - k) * 40, 118); g.restore(); }
      five.forEach((x, i) => { const on = t >= x.start - .1; g.save(); g.globalAlpha = on ? 1 : .25; if (on) { g.fillStyle = '#fff'; g.beginPath(); g.arc(1780, 200 + i * 150, 70, 0, 7); g.fill(); } at(g, 1780, 200 + i * 150, on ? .92 : .8, facesArt[x.feeling]); g.restore(); });
    } else if (t < say3.start - .15) {
      const k = (t - say2.start + .1) / .6; phone(shown ? shots.reveal : shots.guess, 230, 50, 810, k);
      const b = shown ? bird : blob; if (shown) bird.set('bulbul', 'angry'); b.level = () => (now === play ? loud(play, t) : 0); b.draw(dt); at(g, 1270, shown ? 560 : 500, 2.05, b.svg);
      if (shown) text('It was the AI, acting angry', 1270, 130, 76, 800, 'center');
    } else if (t < say4.start - .2) {
      const k = (t - say3.start + .15) / .6; phone(shots.act, 230, 50, 810, k); person.set('person', 'sad'); bird.set('bulbul', 'sad'); person.draw(dt); bird.draw(dt); at(g, 1010, 600, 1.7, person.svg); at(g, 1560, 600, 1.7, bird.svg);
      text('Person', 1010, 200, 66, 800, 'center'); text('AI', 1560, 200, 66, 800, 'center');
    } else if (t < say5.start - .2) {
      const k = (t - say4.start + .2) / .6; phone(shots.results, 230, 50, 810, k); bird.set('bulbul', t < (say4.start + say4.end) / 2 ? 'confused' : 'happy'); bird.draw(dt); at(g, 1270, 640, 1.9, bird.svg); text('Rematch', 1270, 170, 110, 800, 'center');
    } else if (t < say6.start - .2) {
      const names = Object.values(LANGUAGES).filter((l) => !l.ui), p = (t - say5.start) / Math.max(1, say5.end - say5.start);
      names.forEach((l, i) => { const k = ease((p * 1.5 - i * .06) * 3); if (k <= 0) return; g.save(); g.globalAlpha = k; const x = 340 + (i % 4) * 415, y = 190 + Math.floor(i / 4) * 170; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 190, y - 70, 380, 130, 65); g.fill(); text(l.name, x, y + 20, 58, 700, 'center'); g.restore(); });
      text('Bulbul, Saaras, Prism, Translate and Sarvam 105B', 960, 780, 62, 700, 'center');
    } else {
      bird.set('bulbul', 'happy'); person.set('person', 'happy'); bird.level = () => (now ? loud(now, t) : 0); bird.draw(dt); person.draw(dt); at(g, 1330, 620, 1.75, bird.svg); at(g, 1690, 660, 1.45, person.svg);
      heading('Can you feel what an AI feels?', 120, 330, 138, 1000); text(location.host, 120, 700, 62, 700);
    }
    // Captions, one sentence at a time
    const c = cues.find((x) => x.text && t >= x.start - .1 && t < x.end + .25);
    if (c && c !== say6) { const parts = c.text.match(/[^.?!]+[.?!]+/g).map((x) => x.trim()), all = c.text.length; let seen = 0, line = parts.at(-1); for (const x of parts) { seen += x.length + 1; if ((t - c.start) / (c.end - c.start) < seen / all) { line = x; break; } } g.font = `600 46px ${FONT}`; const ls = lines(line, 1500), w = Math.max(...ls.map((l) => g.measureText(l).width)); g.fillStyle = 'rgba(22,36,59,.94)'; g.beginPath(); g.roundRect(960 - w / 2 - 36, 1040 - ls.length * 58 - 26, w + 72, ls.length * 58 + 32, 24); g.fill(); ls.forEach((l, i) => text(l, 960, 1040 - (ls.length - 1 - i) * 58 - 14, 46, 600, 'center', '#fff')); }
    if (t > say6.end + .3) text('Voices in this film are AI, made with Sarvam’s latest TTS model.', 120, 1020, 36, 600);
  }

  // ---- roll
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 9e6, audioBitsPerSecond: 192000 }), parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const stopped = new Promise((r) => { rec.onstop = r; }); let last = ac.currentTime, hiddenTab = false, told = 0;
  draw(0, .03); rec.start(1000);
  await new Promise((done) => { const tick = () => { const now = ac.currentTime, t = now - t0; hiddenTab ||= document.hidden; draw(Math.max(0, t), Math.min(.05, Math.max(.001, now - last))); last = now; if (t > told) { told += 1; say(`Filming: ${Math.max(0, Math.round(total - t))} seconds left. Stay on this tab.`); } if (t < total && !hiddenTab) requestAnimationFrame(tick); else done(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenTab = true; done(); } }, { once: true }); tick(); });
  rec.stop(); await stopped; stream.getTracks().forEach((x) => x.stop()); await ac.close();
  if (hiddenTab) throw new Error('Filming stopped because you left this tab. Press the button again and stay here for about a minute. The narrator is saved, so it will be quicker.');
  const name = `bulbul-vs-bharat-demo.${type.includes('mp4') ? 'mp4' : 'webm'}`, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: type.split(';')[0] })); a.download = name; document.body.append(a); a.click(); a.remove();
  return name;
}
