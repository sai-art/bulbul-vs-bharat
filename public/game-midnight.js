// Save Midnight: the village clock has stopped at 11:48 on the last night of the year. You talk to an angry auto driver, a scared
// little bird and a sad old watchmaker in your own words, typed or spoken, and win them over. Every message takes one minute.
// Sarvam 105B plays the people and judges how well each message touched them, Saaras or Dictate hears you, Bulbul gives everyone a
// voice, and at the end Bulbul tells the story of how you did it. With 3D there is a night village; without it, a drawn stage.
import { asker } from '/ask.js';
import { confetti } from '/flat.js';
import { waiting } from '/sayit.js';

const MINUTES = 12, GOAL = 60, PEOPLE = 3, BASE = ['angry', 'fear', 'sad'], SIGN = ['🛺', '🔑', '🔧'];
export default async function midnight(k) {
  const top = document.createElement('div'); top.className = 'cheer tale'; top.innerHTML = `<div class="nightbar"><svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="48" fill="#fff" stroke="#ffcb3d" stroke-width="8"/>${Array.from({ length: 12 }, (_, i) => `<rect x="-2" y="-39" width="4" height="8" rx="2" fill="#16243b" transform="rotate(${i * 30})"/>`).join('')}<path id="mh" d="M0 6V-22" stroke="#16243b" stroke-width="7" stroke-linecap="round"/><path id="mm" d="M0 8V-34" stroke="#d2482a" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="#16243b"/></svg><b id="mt"></b><span class="pals">${SIGN.map((s) => `<i>${s}</i>`).join('')}</span></div><div class="mood"><i></i></div><p class="talk" id="chsay" aria-live="polite"></p><p class="note" id="chn"></p>`; k.box.append(top); k.box.classList.add('intale');
  const $ = (q) => top.querySelector(q), line = $('#chsay'), note = $('#chn'), said = [], past = []; let left = MINUTES, role = 0, won = 0, friends = 0, voice = null, next = null;
  const clock = (over = false) => { const at = over ? 720 : 720 - left, h = Math.floor(at / 60) || 12; $('#mt').textContent = `${h === 12 ? 12 : h}:${String(at % 60).padStart(2, '0')}`; $('#mh').setAttribute('transform', `rotate(${(at % 720) / 2})`); $('#mm').setAttribute('transform', `rotate(${(at % 60) * 6})`); };
  const meter = () => { $('.mood i').style.width = `${Math.min(100, Math.round((100 * won) / GOAL))}%`; [...top.querySelectorAll('.pals i')].forEach((o, i) => o.classList.toggle('got', i < friends)); }; clock(); meter();
  let world = null; if (k.can3d()) world = await import('/midnight3d.js').then((m) => m.village(k)).catch((e) => { console.warn(e.message); return null; }); if (!world) world = (await import('/midnight2d.js')).drawn(k); if (!k.alive()) return;
  const form = asker(k, k.t('chType'), (what) => turn(what), (text) => { note.textContent = text; }); form.lock(true); line.textContent = '…';

  /** One answer: the words first, and the voice as soon as it is ready. The next person's first words are fetched while you walk. */
  const reply = async (n, what, before) => { const r = await k.api('agent', { do: 'talk', session: k.session, agent: 'story', lang: k.lang(), past: before, worry: n, won, ...what }); return { r, sound: r.id ? fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'voice', session: k.session, id: r.id }) }).then((q) => (q.ok ? q.arrayBuffer() : null)).catch(() => null) : null }; };
  const first = (n) => reply(n, { text: k.words('chHi') }, []);
  /** Shows the words and says them. Resolves when the voice has finished. */
  async function speak({ r, sound }, mood, hold = false) {
    line.className = 'talk'; line.textContent = r.say; world.feel(mood); const stop = waiting(note, k.words('agVoice'), k.words('wtL')), b = await sound; stop(); note.textContent = hold ? '' : k.words(role || past.length > 1 ? 'mnM' : 'mnP'); if (!k.alive()) return;
    if (b) { voice = k.only(await k.decode(b)); world.mouth(() => voice?.level() || 0); } if (!hold) return; const end = Date.now() + 30000; if (!voice || !b) await k.wait(2600); while (b && voice && !voice.ended() && k.alive() && Date.now() < end) await k.wait(60);
  }
  async function meet() {
    form.lock(true); won = 0; past.length = 0; meter(); line.className = 'talk wait'; const stop = waiting(line, k.words('agThink'), k.words('wtL')), ask = next || first(role); next = null;
    try { const [got] = await Promise.all([ask, world.go(role)]); stop(); if (!k.alive()) return; past.push({ me: false, text: got.r.say }); await speak(got, BASE[role]); if (k.alive()) form.lock(false); } catch (e) { stop(); if (!k.alive()) return; line.className = 'talk'; line.textContent = e.message; note.innerHTML = ''; const b = document.createElement('button'); b.className = 'quiet'; b.textContent = k.words('gmPlay'); b.style.pointerEvents = 'auto'; b.onclick = () => { b.remove(); meet(); }; note.append(b); }
  }
  async function turn(what) {
    form.lock(true); k.hush(); line.className = 'talk wait'; const stop = waiting(line, k.words('agThink'), k.words('wtL')); world.feel('confused');
    try {
      const got = await reply(role, what, past.slice(-6)), { r } = got; stop(); if (!k.alive()) return;
      if (r.notice) { line.className = 'talk'; line.innerHTML = k.notice(r.notice); world.feel('still'); form.hide(); return; } // a message that needs care ends the story here
      left--; clock(); past.push({ me: true, text: r.heard }, { me: false, text: r.say }); const rise = r.action?.kind === 'trust' ? r.action.rise : ({ happy: 46, confused: 32 }[r.feeling] ?? 18); /* sometimes the score is missing: then the feeling of the answer shows how well it went */ won = Math.max(0, won + rise); meter(); if (rise >= 32) said[role] = r.heard; else said[role] ||= r.heard;
      if (rise > 15) { k.sfx('magic', .35); k.toast(rise > 40 ? '💛💛💛' : rise > 25 ? '💛💛' : '💛', 'good'); } else if (rise < 0) k.sfx('bad', .3);
      const yes = won >= GOAL; if (yes) { friends++; k.add(30); meter(); if (role + 1 < PEOPLE && left > 0) { next = first(role + 1); next.catch(() => {}); } }
      await speak(got, yes ? 'happy' : r.feeling === 'calm' ? 'still' : r.feeling, yes || left <= 0); if (!k.alive()) return;
      if (yes) { k.sfx('great', .45); await world.win(SIGN[role]); if (!k.alive()) return; role++; } if (role >= PEOPLE || left <= 0) return finale(); if (yes) return meet(); form.lock(false);
    } catch (e) { stop(); if (!k.alive()) return; line.className = 'talk'; line.textContent = e.message; world.feel(BASE[role]); form.lock(false); if (what.text) form.input.value = what.text; }
  }
  async function finale() {
    form.hide(); top.classList.add('last'); const saved = friends === PEOPLE; line.className = 'talk wait'; line.textContent = '…'; note.textContent = ''; won = friends; const tell = reply(3, { text: 'Tell the end of the story now.' }, said.filter(Boolean).map((text) => ({ me: true, text }))).catch((e) => { console.warn(e.message); return null; });
    await world.tower(); if (!k.alive()) return; clock(true); for (let i = 0; i < (saved ? 6 : 3) && k.alive(); i++) { k.beep([[392, .5], [196, .9]], 'sine', .22); world.strike(); await k.wait(620); } if (!k.alive()) return;
    k.sfx('cheer', .6); confetti(110); world.party(); k.toast(k.words(saved ? 'mnW' : 'gmYes'), 'good'); if (saved) k.add(left * 5); k.stat(k.t('mnF'), `${friends} / ${PEOPLE}`, saved); if (saved) k.stat(k.t('mnT'), left);
    const got = await tell; if (!k.alive()) return; if (got?.r?.say) { k.story = got.r.say; await speak(got, 'happy', true); } else { line.className = 'talk'; line.textContent = k.words(saved ? 'mnW' : 'mnL'); await k.wait(3500); } await k.wait(1200); if (k.alive()) k.end();
  }
  meet();
}
