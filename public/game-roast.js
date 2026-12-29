// Roast the Bot: a boastful bot with a big ego. You have five friendly roasts to make it laugh at itself. Sarvam 105B plays the bot
// and Bulbul says its comebacks. The jokes are about the bot, never about people.
import { birdie, confetti, mood, stage } from '/flat.js';
import { waiting } from '/sayit.js';
const TURNS = 5, GOAL = 20;
export default function roast(k) {
  const d = stage(k, 'roast', `<div class="egobar"><span>${k.t('h6e')}</span><div><i id="eg"></i></div><b id="en">100</b></div>${birdie('happy')}<p class="talk" id="rs" aria-live="polite"></p><p class="note" id="rn"></p><form id="rf"><input id="rm" class="field" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="${k.words('h6p')}" aria-label="${k.words('h6p')}"><button class="go">${k.t('sendWhy')}</button></form><p class="minidots" id="rd"></p>`), $ = (q) => d.querySelector(q), bird = $('.birdie'), past = []; let ego = 100, turn = -1, busy = false;
  const lock = (v) => { busy = v; $('#rf').querySelectorAll('input,button').forEach((b) => { b.disabled = v; }); }, meter = () => { $('#eg').style.transform = `scaleX(${ego / 100})`; $('#en').textContent = ego; $('#rd').innerHTML = Array.from({ length: TURNS }, (_, i) => `<i class="${i < turn ? 'yes' : ''}"></i>`).join(''); }; meter();
  async function send(text) {
    if (busy) return; lock(true); k.hush(); const line = $('#rs'); line.className = 'talk wait'; let stop = waiting(line, k.words('agThink'), k.words('wtL')); mood(bird, 'confused');
    try {
      const r = await k.api('agent', { do: 'talk', session: k.session, agent: 'roaster', lang: k.lang(), past, text }); if (!k.alive()) return; stop(); line.className = 'talk'; if (r.notice) { line.innerHTML = k.notice(r.notice); mood(bird, 'still'); $('#rf').hidden = true; return; } // a message that needs care ends the game here
      past.push({ me: true, text: r.heard }, { me: false, text: r.say }); if (past.length > 6) past.splice(0, 2); turn++; const was = ego; if (turn && r.action?.kind === 'ego') ego = Math.max(0, Math.min(100, was - r.action.drop)); else if (turn) ego = Math.max(0, was - 10); line.textContent = r.say; meter(); k.add(Math.max(0, 100 - ego) - k.score);
      if (ego < was) { k.toast(`−${was - ego}`, 'good'); k.sfx('good', .4); } const f = r.feeling === 'calm' ? 'still' : r.feeling; mood(bird, f, ego < was ? 'shake' : 'hop'); const note = $('#rn'); stop = waiting(note, k.words('agVoice'), k.words('wtL'));
      const v = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'voice', session: k.session, id: r.id }) }).then((q) => (q.ok ? q.arrayBuffer() : null)).catch(() => null); stop(); note.textContent = ''; if (!k.alive()) return; let h = null; if (v) h = k.only(await k.decode(v));
      if (ego <= GOAL || turn >= TURNS) { while (h && !h.ended() && k.alive()) await k.wait(80); if (!k.alive()) return; if (ego <= GOAL) { mood(bird, 'happy', 'dance'); confetti(); k.sfx('great', .5); await k.wait(1500); } else await k.wait(700); k.add(100 - ego + (ego <= GOAL ? (TURNS - turn) * 8 : 0) - k.score); return k.end(); }
      lock(false); if (matchMedia('(hover: hover)').matches) $('#rm').focus({ preventScroll: true });
    } catch (e) { stop(); if (!k.alive()) return; line.className = 'talk'; line.textContent = e.message; mood(bird, 'still'); lock(false); if (turn < 0) { $('#rn').innerHTML = ''; } if (text && turn >= 0) $('#rm').value = text; }
  }
  $('#rf').onsubmit = (e) => { e.preventDefault(); const v = $('#rm').value.trim(); if (!v || busy) return; $('#rm').value = ''; send(v); }; send(k.words('chHi'));
}
