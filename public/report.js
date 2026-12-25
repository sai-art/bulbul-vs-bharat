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
