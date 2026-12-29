// Three small challenges every day, and a rank that grows with play. Everything here is kept on this phone only: it is a reason to
// come back, not a score that others can see. The scoreboards of the games are kept by the server.
import { portrait } from '/cast.js';
const RANKS = [0, 100, 300, 700, 1500], WAYS = ['odd', 'pairs', 'twist', 'hunt', 'reflex', 'typing', 'sound', 'bluff', 'roast', 'heist', 'chai', 'kite', 'laddu'], FACES = ['still', 'happy', 'happy', 'happy', 'happy'];
const day = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10), before = (d) => new Date(new Date(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
export const rankOf = (xp) => RANKS.findLastIndex((v) => xp >= v);
/** The challenges of a day are the same for everyone. */
export function challenges(d, more = WAYS) { const n = Math.floor(new Date(`${d}T00:00:00Z`) / 864e5); return [{ id: 'plays', k: 'qs1', want: 2 + (n % 2) }, n % 2 ? { id: 'points', k: 'qs2', want: 60 + (n % 3) * 20 } : { id: 'cues', k: 'qs4', want: 10 }, { id: 'game', k: 'qs3', want: 1, game: more[n % more.length] }]; }
export function quests(x) {
  const { box, t, esc } = x, words = (k) => x.words(k);
  const load = () => { const d = day(), s = box.get('quests', null); return s?.day === d ? s : { day: d, plays: 0, points: 0, cues: 0, games: [], done: [] }; };
  const at = (s, c) => Math.min(c.want, c.id === 'game' ? Number(s.games.includes(c.game)) : s[c.id]);
  const streak = () => { const s = box.get('streak', null), d = day(); return s && (s.day === d || s.day === before(d)) ? s.n : 0; };
  /** Counts a finished game. It says how many points it gave, which challenges were met and whether the rank rose. */
  function played(id, score, right = 0) {
    const s = load(), xp = box.get('xp', 0), was = rankOf(xp); s.plays++; s.points += Math.max(0, score); s.cues += right; if (!s.games.includes(id)) s.games.push(id); let gain = score > 0 ? 10 : 2; const met = challenges(s.day).filter((c) => !s.done.includes(c.id) && at(s, c) >= c.want); met.forEach((c) => { s.done.push(c.id); gain += 30; }); box.set('quests', s); box.set('xp', xp + gain);
    const k = box.get('streak', null); if (k?.day !== s.day) box.set('streak', { day: s.day, n: k?.day === before(s.day) ? k.n + 1 : 1 }); return { gain, met, up: rankOf(xp + gain) > was };
  }
  const label = (c) => t(c.k).replaceAll('{n}', c.want).replaceAll('{g}', () => t(x.name(c.game)));
  function card() {
    const s = load(), xp = box.get('xp', 0), r = rankOf(xp), next = RANKS[r + 1], part = next ? (xp - RANKS[r]) / (next - RANKS[r]) : 1, days = streak();
    return `<section class="questcard"><div class="rank r${r}">${portrait('bulbul', FACES[r])}<div><b>${t(`rk${r + 1}`)}</b>${days > 1 ? `<em>🔥 ${days}</em>` : ''}<div class="xp"><i style="width:${Math.round(part * 100)}%"></i></div><small>${next ? esc(words('rkN').replace('{n}', next - xp).replace('{r}', words(`rk${r + 2}`))) : `${xp}`}</small></div></div>
      <div><h2>${t('qsT')}</h2><ul>${challenges(s.day).map((c) => { const n = at(s, c), ok = n >= c.want; return `<li class="${ok ? 'met' : ''}"><i aria-hidden="true">${ok ? '✓' : ''}</i>${c.game && !ok ? `<button class="link" data-game="${c.game}">${label(c)}</button>` : `<span>${label(c)}</span>`}<small>${ok ? '+30' : `${n} / ${c.want}`}</small></li>`; }).join('')}</ul></div></section>`;
  }
  const line = (g) => `<div class="gain${g.up ? ' up' : ''}"><b>+${g.gain}</b>${g.met.map((c) => `<span>✓ ${label(c)}</span>`).join('')}${g.up ? `<strong>${t('rkU')} ${t(`rk${rankOf(box.get('xp', 0)) + 1}`)}</strong>` : ''}</div>`;
  return { played, card, line, rank: () => words(`rk${rankOf(box.get('xp', 0)) + 1}`) };
}
