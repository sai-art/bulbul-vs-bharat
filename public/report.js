// The Bharat Voice Report Card. It shows counts from the game as they are, and a percentage only once there are enough of them.
import { FEELINGS, LANGUAGES, UI } from '/languages.js';

const NAMES = { happy: 'Happy', sad: 'Sad', angry: 'Angry', fear: 'Scared', confused: 'Confused' };
const VOICE = { bulbul: 'AI', human: 'Person' };
const WHY = { robotic: 'Robotic sound', feeling: 'Feeling not convincing', pauses: 'Odd pauses', words: 'Odd pronunciation', emphasis: 'Stress on the wrong word', perfect: 'Too perfect', other: 'Something else' };
const ASKED = { natural: 'Sounded natural', clear: 'Words clear and correct', stress: 'Stress and pauses fit' };
const pct = (x) => Math.round(x * 100);
const share = (c) => (c.share === null ? 'Too few to judge' : `${pct(c.share)}% <small>(likely ${pct(c.range[0])} to ${pct(c.range[1])})</small>`);
const table = (head, rows) => `<div class="tab"><table><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td class="n">${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

export function reportCard(s, which) {
  const langs = Object.keys(LANGUAGES).filter((l) => which === 'all' || l === which), sides = ['bulbul', 'human'];
  const sum = (get) => langs.reduce((a, l) => a + get(l), 0);

  const rows = langs.flatMap((l) => sides.flatMap((src) => s.langs[l][src].cells.filter((c) => c.n).map((c) => ({ l, src, c })))).sort((a, b) => b.c.n - a.c.n || FEELINGS.indexOf(a.c.emotion) - FEELINGS.indexOf(b.c.emotion));
  const lines = rows.map(({ l, src, c }) => [`${LANGUAGES[l].english}, ${NAMES[c.emotion]} <small>${VOICE[src]}</small>`, c.n, c.right, share(c)]), head = ['Voice', 'Guesses', 'Correct', 'Accuracy'];
  // The rows with the most guesses come first. The rest are folded away, not left out.
  const feelings = rows.length ? table(head, lines.slice(0, 8)) + (rows.length > 8 ? `<details><summary>Show the other ${rows.length - 8}</summary>${table(head, lines.slice(8))}</details>` : '') : '<p class="note">No guesses here yet.</p>';

  const heard = sides.map((src) => ({ src, yes: sum((l) => s.langs[l][src].asHuman), n: sum((l) => s.langs[l][src].n) }));
  const who = table(['Voice', 'Guesses', '“A real person”', '“AI”'], heard.map((h) => [h.src === 'bulbul' ? 'AI voices' : 'Real people', h.n, h.yes, h.n - h.yes]));

  const rated = Object.entries(ASKED).flatMap(([q, name]) => sides.map((src) => [name, src, [0, 1, 2].map((i) => sum((l) => s.card.ratings[l][src][q][i]))])).filter(([, , a]) => a.some(Boolean));
  const ratings = rated.length ? table(['Asked before the answer was shown', 'Yes', 'Partly', 'No'], rated.map(([name, src, a]) => [`${name} <small>${VOICE[src]}</small>`, ...a])) : '<p class="note">No ratings yet. Each voice asks one quick question.</p>';

  const told = sum((l) => s.card.reasons[l].bulbul.people), why = Object.entries(WHY).map(([k, name]) => [name, sum((l) => s.card.reasons[l].bulbul[k])]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  const reasons = why.length ? `<p>From ${told} ${told === 1 ? 'answer' : 'answers'} about AI voices. One answer can name several reasons.</p>${table(['Reason', 'Times'], why)}` : '<p class="note">No reasons yet. Players can tick them after each AI voice.</p>';

  const sure = ['sure', 'unsure'].map((k) => sides.reduce((a, src) => { for (const l of langs) { const c = s.card.sure[l][src][k]; a.n += c.n; a.felt += c.felt; a.knew += c.knew; } return a; }, { k, n: 0, felt: 0, knew: 0 })).filter((x) => x.n);
  const confidence = sure.length ? table(['Players who said', 'Voices', 'Feeling right', 'Speaker right'], sure.map((x) => [x.k === 'sure' ? 'Sure' : 'Just guessing', x.n, x.felt, x.knew])) : '<p class="note">No answers yet.</p>';

  const m = s.card.matched, same = m.bulbul.n + m.human.n;
  const matched = which === 'all' || which === 'bn' ? `<h3>Same words, actor and AI (Bengali)</h3><p>Professional actors and the AI say the same three sentences in four feelings. This is the fairest comparison here. Everything else mixes different lines and speakers.</p>${same ? table(['Voice', 'Guesses', 'Correct', 'Accuracy'], [['AI voice', m.bulbul.n, m.bulbul.right, share(m.bulbul)], ['Professional actors', m.human.n, m.human.right, share(m.human)]]) : '<p class="note">No guesses on these sentences yet.</p>'}<p class="note">Actors: <a href="https://doi.org/10.5281/zenodo.4526477">SUBESCO</a> by Sultana, Rahman, Selim and Iqbal, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We trimmed the clips and matched their loudness. The speakers are from Bangladesh.</p>` : '';

  const jobs = Object.keys(s.card.fit.en).map((a) => { const c = [0, 1, 2].map((i) => sum((l) => s.card.fit[l][a][i])); return [a === 'own' ? 'Agents people made' : UI.en['a_' + a], c[0] + c[1] + c[2], ...c]; }).filter((r) => r[1]).sort((a, b) => b[1] - a[1]);
  const fit = jobs.length ? `<p>After hearing an agent, visitors say if the voice suits that job.</p>${table(['Agent', 'Answers', 'Yes', 'Partly', 'No'], jobs)}` : '<p class="note">No answers yet. Talk to an agent to give the first one.</p>';
  return `<section class="card"><h2>Bharat Voice Report Card</h2><p>These are real answers from this game. A percentage appears after ${s.minGuesses} guesses, with the range it is likely to be in.</p>
    <h3>Which feelings come through</h3>${feelings}
    <h3>Real person or AI?</h3>${who}
    <h3>How the voices sound</h3>${ratings}
    <h3>What gives the AI away</h3>${reasons}
    <h3>Which jobs suit the AI voice</h3>${fit}
    <h3>Were sure players right?</h3>${confidence}
    ${matched}</section>`;
}

/** Live calls: how many callers found the hidden mood. Kept apart from the listening results, because the words help too. */
export const callCard = (c, least) => (c?.n ? `<section class="card"><h2>Live calls</h2><p>Callers found the bulbul's hidden mood ${c.right} ${c.right === 1 ? 'time' : 'times'} in ${c.n} ${c.n === 1 ? 'call' : 'calls'}. A lucky guess is right 1 time in 5.${c.n < least ? ' That is too few calls to draw a conclusion.' : ''} In a call the words help as well as the voice, so these guesses are not mixed with the listening results.</p></section>` : '');

/** The recipe book: how people taught the AI to say each feeling. Counts always show. A recipe is named only when it is clearly ahead. */
export function recipeCard(r, which) {
  if (!r) return '';
  const WAY = { plain: 'Only the words', asked: 'Ask for the feeling', bold: 'Ask for the feeling, with new speed and pitch', none: 'None of the three works yet' }, kinds = Object.keys(WAY), book = which === 'all' ? r.all : r.langs[which], n = FEELINGS.reduce((a, e) => a + book[e].n, 0);
  const found = Object.entries(r.langs).flatMap(([l, b]) => FEELINGS.filter((e) => b[e].best && (which === 'all' || l === which)).map((e) => `<li><b>${LANGUAGES[l].english}, ${NAMES[e]}</b><br>${WAY[b[e].best]} (${b[e][b[e].best]} of ${b[e].n} picks)</li>`));
  return `<section class="card" id="book"><h2>Recipe book</h2><p>People hear the AI say one line three ways, without names, and pick the one that fits the feeling. ${n ? `<b>${n} ${n === 1 ? 'pick' : 'picks'} so far.</b> ` : ''}A recipe is named after ${r.least} picks in one language, if it is clearly ahead of a lucky one in three.</p>
    ${found.length ? `<h3>Recipes people agreed on</h3><ul class="fixes">${found.join('')}</ul>` : n ? '<p class="note">No recipe is settled yet.</p>' : '<p class="note">No picks here yet. Yours can be the first.</p>'}
    ${n ? table(['Feeling', 'Only the words', 'Feeling asked for', 'New speed and pitch', 'None'], FEELINGS.filter((e) => book[e].n).map((e) => [NAMES[e], ...kinds.map((k) => book[e][k])])) : ''}<p class="note"><a href="/api/data?recipes=1">Open data: picks and settings</a></p></section>`;
}

/** Which direction visitors picked in the Feeling Coach, before they knew which was which. */
export function coachCard(c, least) {
  const rows = FEELINGS.map((e) => [e, c?.[e]?.plain || 0, c?.[e]?.asked || 0, c?.[e]?.bold || 0]).map((r) => [...r, r[1] + r[2] + r[3]]).filter((r) => r[4]), n = rows.reduce((a, r) => a + r[4], 0);
  if (!n) return '';
  return `<section class="card"><h2>Feeling Coach</h2><p>Visitors hear three AI voices without names and pick the one that fits the feeling. These are their ${n} ${n === 1 ? 'pick' : 'picks'} so far${n < least ? `, too few to say which direction works` : ''}.</p>${table(['Feeling', 'Only the words', 'Asked for the feeling', 'With new speed and pitch'], rows.map(([e, ...v]) => [NAMES[e], v[0], v[1], v[2]]))}</section>`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** The check-up needs no players: Sarvam's own tools and plain measurement test every AI clip. */
export function voiceCheckup(c, which) {
  if (!c?.n) return '';
  const langs = Object.keys(LANGUAGES).filter((l) => (which === 'all' || l === which) && c.langs[l].n), one = which === 'all' ? c : c.langs[which];
  if (!one?.n) return '';
  const fix = c.fix.filter((f) => which === 'all' || f.lang === which), item = (f) => `<li><b>${LANGUAGES[f.lang].english}, ${NAMES[f.emotion]}</b><br>Should say: ${esc(f.text)}<br>Heard: ${esc(f.heard) || 'nothing'}<audio controls preload="none" src="/api/audio?id=${f.id}"></audio></li>`;
  const words = which === 'all' ? table(['Feeling', 'AI clips', 'Same sentence'], FEELINGS.filter((e) => c.feelings[e].n).map((e) => [NAMES[e], c.feelings[e].n, `${c.feelings[e].same} (${pct(c.feelings[e].same / c.feelings[e].n)}%)`])) : '';
  const moved = langs.filter((l) => c.langs[l].sets && c.langs[l].pitch !== null).sort((a, b) => c.langs[b].pitch - c.langs[a].pitch);
  const far = (l) => `${LANGUAGES[l].english} (${c.langs[l].pitch})`, best = moved[0], least = moved.at(-1);
  const says = which === 'all' && moved.length > 2 && c.actors.sets === 10 ? `<p><b>It changes most in ${far(best)} and least in ${far(least)}.</b> Ten trained Bengali actors, each saying one sentence in four feelings, changed by ${c.actors.pitch} on average. We test one AI voice per language, so this may describe that voice and not the language.</p>` : '';
  const actors = which === 'all' || which === 'bn' ? (c.actors.sets === 10 && c.ai.sets ? `<h3>The AI next to trained actors (Bengali)</h3>${table(['Four feelings, same words', 'Pitch', 'Speed'], [[`${c.actors.sets} actors, each compared with themselves`, c.actors.pitch, `${c.actors.speed}%`], [`AI voice, ${c.ai.sets} sentences`, c.ai.pitch, `${c.ai.speed}%`]])}` : '') : '';
  return `<section class="card"><h2>Voice check-up</h2><p>This part needs no players. It tests every AI clip in the game.</p>
    <h3>Are the words still right when it acts?</h3><p><b>${one.same} of ${one.n}</b> AI clips kept their sentence. Saaras wrote down what it heard, and Prism checked it against the line, with the same bar as for players’ recordings.</p>${words}
    ${moved.length ? `<h3>How far does the voice move between feelings?</h3><p>The same words, from the highest feeling to the lowest. Pitch is in semitones: one semitone is the next key on a harmonium. Speed is how much longer the slowest version is.</p>${says}${table(['AI voice', 'Pitch', 'Speed'], moved.map((l) => [LANGUAGES[l].english, c.langs[l].pitch, `${c.langs[l].speed}%`]))}` : ''}${actors}
    ${fix.length ? `<h3>Clips to fix (${fix.length})</h3><p>Listen and compare. The mistake can also be Saaras mishearing a good clip.</p><ul class="fixes">${fix.slice(0, 4).map(item).join('')}</ul>${fix.length > 4 ? `<details><summary>Show the other ${fix.length - 4}</summary><ul class="fixes">${fix.slice(4).map(item).join('')}</ul></details>` : ''}` : ''}
    <p class="note">More movement is not always better. Only listeners can say if a feeling is right, which is what the game is for.</p></section>`;
}

/** Mango Heist: how long people needed to stop once the voice was angry. */
export function feltCard(felt, which) {
  const rows = Object.entries(felt || {}).filter(([l, f]) => f && f.ms && (which === 'all' || l === which)).sort((a, b) => a[1].ms - b[1].ms); if (!rows.length) return '';
  return `<section class="card"><h2>How fast people feel anger</h2><p>From Mango Heist: the time from the first angry sound until the player stopped. The time is the middle value of the good stops only, and it includes the time a finger needs to move. Players who did not stop in time are counted in the last column and are not part of the time.</p>${table(['Language', 'Time to stop', 'Stopped in time', 'Too late'], rows.map(([l, f]) => [LANGUAGES[l].english, `${(f.ms / 1000).toFixed(2)} s`, f.n - f.late, f.late]))}</section>`;
}
/** The Daily Challenge: how often a feeling is named right within seven seconds, and what it is mistaken for. */
export function quickCard(named, which, least = 10) {
  const sum = {}; for (const [l, by] of Object.entries(named?.langs || {})) if (which === 'all' || l === which) for (const [e, o] of Object.entries(by)) { const s = (sum[e] ||= { n: 0, right: 0, as: {} }); s.n += o.n; s.right += o.right; for (const [x, n] of Object.entries(o.as)) s.as[x] = (s.as[x] || 0) + n; }
  const rows = FEELINGS.filter((e) => sum[e]?.n >= least).map((e) => { const s = sum[e], [x, n] = Object.entries(s.as).sort((a, b) => b[1] - a[1])[0] || []; return [NAMES[e], `${s.right} of ${s.n}`, x ? `${x === 'late' ? 'no answer in time' : NAMES[x]} (${n})` : 'none']; }); if (!rows.length) return '';
  return `<section class="card"><h2>Quick ears</h2><p>From the Daily Challenge: everyone hears the same ten AI voices and has seven seconds to name each feeling. Only the first try of the day counts. A lucky guess is right one time in five.</p>${table(['AI feeling', 'Named right', 'Most common mistake'], rows)}</section>`;
}
