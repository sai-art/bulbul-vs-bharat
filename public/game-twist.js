// Tongue Twister: Bulbul says a line, then you say it as fast as you can. Saaras writes down what it heard and the server compares it.
// The recording is sent once to be checked. It is not stored, here or on the server.
import { birdie, confetti, fixed, heard, kick, mood, stage } from '/flat.js';
import { waiting } from '/sayit.js';
import { TWISTERS, lineLang } from '/play-lines.js';
export default function twist(k) {
  const base = { tenglish: 'te', hinglish: 'hi' }[k.lang()] || k.lang(), lang = lineLang(TWISTERS, base), list = TWISTERS[lang], d = stage(k, 'twist', `<p class="lvl" id="wl"></p>${birdie('happy')}<p class="phrase" id="wp" lang="${lang}"></p><button class="quiet" id="wh">▶ ${k.t('again')}</button><button class="go" id="wr"></button><p class="note" id="wn">${k.t('p3p')}</p><div id="wo" aria-live="polite"></div>`), $ = (q) => d.querySelector(q), bird = $('.birdie'), rec = $('#wr'); let n = -1, tape = null, busy = true, tries = 0;
  const label = (key) => { rec.innerHTML = k.t(key); }; label('p3r'); rec.disabled = true; $('#wp').textContent = list[0];
  async function next() { if (!k.alive()) return; if (++n >= list.length) { confetti(); mood(bird, 'happy', 'dance'); await k.wait(1500); return k.end(); } tries = 0; $('#wl').textContent = k.words('lvl').replace('{n}', `${n + 1} / ${list.length}`); $('#wp').textContent = list[n]; $('#wo').innerHTML = ''; kick($('#wp'), 'rise'); label('p3r'); rec.hidden = false; rec.disabled = false; busy = false; hear(); }
  async function hear() { const at = n; mood(bird, 'happy', 'hop'); const c = await fixed(k, `${lang}.w2.${n}`); if (c && k.alive() && at === n && !tape && !busy) k.only(c); }
  $('#wh').onclick = () => { if (!busy && !tape && !k.held()) hear(); };
  rec.onclick = async () => {
    if (k.held()) return; if (tape) return tape.stop(); if (busy) return; busy = true; k.hush(); $('#wo').innerHTML = ''; let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { busy = false; $('#wn').textContent = 'The microphone is blocked. Allow it for this site to play this game.'; return; }
    const free = () => stream.getTracks().forEach((t) => t.stop()); if (!k.alive()) return free(); const parts = [], from = Date.now(); tape = new MediaRecorder(stream); tape.ondataavailable = (e) => parts.push(e.data); label('p3s'); rec.classList.add('live'); mood(bird, 'confused'); const end = setTimeout(() => tape?.state === 'recording' && tape.stop(), 11000), watch = setInterval(() => { if (!k.alive() && tape?.state === 'recording') tape.stop(); }, 300);
    tape.onstop = async () => { clearTimeout(end); clearInterval(watch); free(); const type = tape.mimeType; tape = null; rec.classList.remove('live'); label('p3r'); if (!k.alive()) return; if (Date.now() - from < 700) { busy = false; return; } rec.disabled = true; check(new Blob(parts, { type })); }; tape.start();
  };
  async function check(blob) {
    const box = $('#wo'); box.innerHTML = '<p class="wait"></p>'; const stop = waiting(box.firstChild, k.words('agThink'), k.words('wtL'));
    try {
      const r = await k.api('agent', { do: 'twist', session: k.session, lang, i: n, audio: await k.base64(await k.toWav(blob)) }); stop(); if (!k.alive()) return; tries++; const ok = r.score >= 70, p = ok ? Math.round(r.score / 5) + (r.seconds < list[n].length / 9 ? 8 : 0) : 0; if (p) k.add(p); if (ok) { k.toast(`+${p}`, 'good'); k.FX.good(); if (r.score > 94) confetti(40); } else k.FX.bad(); mood(bird, ok ? 'happy' : 'sad', ok ? 'dance' : 'shake');
      box.innerHTML = `<div class="tscore"><b>${r.score}%</b><p><small>${k.t('p3h')}</small>“${k.esc(r.heard || '…')}”</p></div>${ok ? `<button class="go" id="wx">${k.t('qzNext')}</button>` : ''}`; if (ok) { rec.hidden = true; $('#wx').onclick = () => next(); $('#wx').scrollIntoView({ block: 'nearest' }); return; } if (tries >= 2) { await k.wait(1300); if (await k.miss()) next(); return; }
    } catch (e) { stop(); if (!k.alive()) return; box.innerHTML = `<p class="note">${k.esc(e.message)}</p>`; } rec.disabled = false; busy = false;
  }
  k.count(k.words('gmGo')).then(next);
}
