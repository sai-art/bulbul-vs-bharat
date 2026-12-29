// Reflex Raja: tap only when you hear the feeling in the rule. Other feelings are traps, and from level two the screen lies too.
// The rule changes on the way. The time is measured from the moment the voice begins.
import { birdie, kick, mood, stage } from '/flat.js';
const RULES = ['happy', 'angry', 'sad'], INK = ['#ff5d73', '#5f9df2', '#4fbf73', '#9a78f0'];
export default function reflex(k) {
  const rules = RULES.filter((e) => k.voices[e]?.length), d = stage(k, 'reflex', `<p class="lvl" id="rl"></p><div class="rule" id="rr"></div><button class="orb" id="orb" aria-label="${k.words('h2t')}">${birdie('still')}<b id="ot"></b></button><p class="ms" id="ms" aria-live="polite"></p>`), $ = (q) => d.querySelector(q), orb = $('#orb'); let rule = rules[0], n = 0, now = null, best = 0;
  const level = () => 1 + Math.floor((n - 1) / 7), showRule = (fresh) => { $('#rr').innerHTML = `${k.face(rule)}<span><small>${k.t('h2r')}</small><b>${k.feel(rule)}</b></span>`; kick($('#rr'), 'rise'); if (fresh) k.toast(k.words('h2x')); };
  const tap = () => { if (!now || now.done || k.held() || !k.alive()) return; const s = now; if (s.h && s.h.time() < s.c.onset + .08) return; s.done = true; s.tapped = s.h ? Math.round((s.h.time() - s.c.onset) * 1000) : 0; s.end?.(); }; orb.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); }); k.button('tp', k.t('h2t'), [' ', 'Enter'], tap);
  async function next() {
    if (!k.alive()) return; n++; const l = level(); $('#rl').textContent = k.words('lvl').replace('{n}', l); if (n > 1 && (n - 1) % 7 === 0) { rule = rules[(rules.indexOf(rule) + 1) % rules.length]; showRule(true); k.sfx('chime', .4); await k.wait(1700); }
    await k.wait(500 + k.rand() * Math.max(300, 1300 - l * 90)); if (!k.alive()) return; const dieRoll = k.rand(), trick = l > 1 && dieRoll < .22, good = !trick && dieRoll < .66;
    const s = now = { done: false, tapped: null, good, c: null, h: null };
    if (trick) { orb.style.setProperty('--orb', INK[Math.floor(k.rand() * INK.length)]); orb.classList.add('lie'); $('#ot').innerHTML = k.t('h2t'); k.beep([[880, .1], [1180, .16]]); await until(s, 1150); }
    else { const others = rules.filter((e) => e !== rule), e = good ? rule : others[Math.floor(k.rand() * others.length)] || rule; s.good = e === rule; s.e = e; s.c = k.any(k.voices[e]); s.h = k.only(s.c); if (s.h) { kick(orb, 'ring'); await until(s, Math.max(1300, (s.c.end + Math.max(.35, .9 - l * .08)) * 1000)); } else s.good = false; }
    orb.classList.remove('lie'); $('#ot').textContent = ''; now = null; if (!k.alive()) return; k.hush(); const hit = s.tapped !== null; if (s.e) k.cue(s.e, hit === s.good);
    if (hit && s.good) { const p = s.tapped < 650 ? 6 : s.tapped < 1100 ? 4 : 2; k.add(p); k.react.push(s.tapped); best = best ? Math.min(best, s.tapped) : s.tapped; $('#ms').textContent = `${(s.tapped / 1000).toFixed(2)} s`; k.FX.pick(); mood(orb, 'happy', 'hop'); }
    else if (hit || s.good) { $('#ms').textContent = ''; k.toast(hit ? '✕' : k.words('gcL'), 'bad'); mood(orb, 'sad', 'shake'); await k.wait(500); if (!await k.miss()) return; }
    await k.wait(300); mood(orb, 'still'); next();
  }
  /** Until the player taps, or the time is over. */
  const until = (s, ms) => new Promise((r) => { s.end = r; k.wait(ms).then(() => { s.done = true; r(); }); });
  if (!rules.length) return k.end(); showRule(); k.count(k.words('gmGo')).then(next);
}
