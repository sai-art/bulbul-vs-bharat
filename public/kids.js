// Kids Zone: small learning games by age. Every question is made on the phone by this file, so nothing about a child is asked, sent
// or kept. There is no microphone, no typing, no clock, no chat and no link to the agents. A wrong answer shows the right one.
import { face } from '/cast.js';
import { birdie, confetti } from '/flat.js';
import { KEYS, LETTERS, PICTURES, PICTURE_WORDS, STORIES, STORY_WORDS } from '/kids-words.js';
import { FEELINGS, LANGUAGES, UI } from '/languages.js';

const AGES = ['3–5', '6–8', '9–12', '13–17'], ROUND = 6, INK = ['#ffd9d2', '#d6ebff', '#fff0bd', '#d9f3df'];
const TASKS = [['count', 'pic', 'letter', 'feel'], ['count', 'pic', 'next', 'say', 'feel'], ['money', 'next', 'say', 'feel'], ['money', 'next', 'say', 'feel']];
const NAME = { count: 'kd1', money: 'kd2', next: 'kd3', letter: 'kd4', pic: 'kd5', feel: 'feelQ' }, ICON = { count: '🥭', money: '🪙', next: '🔢', letter: '🔤', pic: '🖼️', say: '🗣️', feel: '🎧' };
const any = (a) => a[Math.floor(Math.random() * a.length)], mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]), num = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/** The right number and some near ones, never the same twice and never below zero. */
const near = (right, n, step = 1) => { const out = new Set([right]); while (out.size < n) out.add(Math.max(0, right + step * any([-3, -2, -1, 1, 2, 3, 4]))); return mix([...out]); };

/** One question: what to show, the choices and the right one. `lang` is the language of the words, `other` a second one. */
export function makeTask(kind, age, lang, other, last = '') {
  const many = age === 0 ? 2 : age === 1 ? 3 : 4; let q;
  for (let i = 0; i < 9; i++) { q = build(); if (q.key !== last) break; } return { kind, ...q };
  function build() {
    if (kind === 'count') {
      if (age === 0) { const n = num(1, 5); return { key: 'c' + n, art: '🥭 '.repeat(n), options: near(n, 3).map(String), right: String(n) }; }
      const a = num(2, 9), b = num(1, 6); return { key: `c${a}+${b}`, art: `${'🥭'.repeat(a)} + ${'🥭'.repeat(b)}`, small: true, options: near(a + b, 3).map(String), right: String(a + b) };
    }
    if (kind === 'money') {
      if (age === 2) { const n = num(2, 9), p = any([5, 10, 12, 15, 20, 25]); return { key: `m${n}x${p}`, art: `${n} 🥭 × ₹${p}`, options: near(n * p, 4, p).map((v) => '₹' + v), right: '₹' + n * p }; }
      const p = any([200, 240, 400, 500, 600, 800]), off = any([10, 20, 25, 50]); return { key: `m${p}-${off}`, art: `🎒 ₹${p} − ${off}%`, options: near(p - (p * off) / 100, 4, p / 10).map((v) => '₹' + v), right: '₹' + (p - (p * off) / 100) };
    }
    if (kind === 'next') {
      if (age === 3 && Math.random() < .6) { const a = num(1, 4), k = any([2, 3]), row = [a, a * k, a * k * k, a * k ** 3]; return { key: 'n' + row, art: `${row.join(', ')}, ?`, options: near(row[3] * k, 4, Math.max(2, a)).map(String), right: String(row[3] * k) }; }
      const step = age === 1 ? num(1, 3) : num(3, 12), a = num(1, 20), row = [0, 1, 2, 3].map((i) => a + i * step); return { key: 'n' + row, art: `${row.join(', ')}, ?`, options: near(a + 4 * step, many).map(String), right: String(a + 4 * step) };
    }
    if (kind === 'letter') { const all = [...LETTERS[lang]], right = any(all); return { key: 'l' + right, art: right, big: true, options: mix([right, ...mix(all.filter((v) => v !== right)).slice(0, 2)]), right }; }
    const word = any(KEYS), rest = mix(KEYS.filter((k) => k !== word)).slice(0, many - (kind === 'pic' && age ? 0 : 1));
    if (kind === 'pic') { const words = PICTURE_WORDS[lang]; return { key: 'p' + word, voice: `${lang}.w.${word}`, art: words[word], big: true, options: mix([word, ...rest]).map((k) => PICTURES[k]), right: PICTURES[word] }; }
    if (kind === 'say') return { key: 's' + word, other, art: `${PICTURES[word]} ${PICTURE_WORDS[lang][word]}`, options: mix([word, ...rest]).map((k) => PICTURE_WORDS[other][k]), right: PICTURE_WORDS[other][word], after: `${other}.w.${word}` };
    return { key: 'f' + Math.random(), options: [], right: '' };
  }
}

export function kidsZone(x) {
  const { $, $$, esc, t, show, api, feel } = x, words = (k) => UI[x.ui()][k], audio = x.sound.extra(), rounds = { n: 0 };
  /** A voice is a bonus: when it is not there, the screen still says everything in words. */
  const hush = () => { audio.pause(); audio.onended = null; }, voice = (name) => { x.sound.stop(); audio.src = '/api/audio?zone=' + name; return audio.play().then(() => true, () => false); }, line = (k) => voice(`${x.ui()}.${k}`);
  const card = (cls = '') => `<button class="zonecard kids ${cls}" data-zone="kids"><i aria-hidden="true">🥭🐦📖</i><span><b>${t('kdT')}</b><small>${t('kdL')}</small></span></button>`;
  const stage = (html, back) => { x.nav(''); show(`<div class="factory kidzone"><button class="link back" id="bk">←</button>${html}</div>`, false); document.body.classList.add('kids'); $('#bk').onclick = () => { hush(); back(); }; };

  function start() {
    x.view(start, 'kids'); stage(`<h1>${t('kdT')}</h1><p class="lead">${t('kdL')}</p><h2>${t('kdAge')}</h2><div class="ages">${AGES.map((a, i) => `<button data-age="${i}" style="--c:${INK[i]}"><i aria-hidden="true">${['🐣', '🐥', '🐦', '🦅'][i]}</i>${a}</button>`).join('')}</div><details class="card"><summary>${t('kdPar')}</summary><p>${t('kdL')}</p></details>`, x.home);
    $$('[data-age]').forEach((b) => { b.onclick = () => zone(Number(b.dataset.age)); });
  }
  function zone(age) {
    x.view(() => zone(age), 'kidszone'); const told = STORY_WORDS[x.ui()] || STORY_WORDS.en, other = otherOf(), tile = (id, n, i) => `<button data-task="${id}" style="--c:${INK[i % 4]}"><i aria-hidden="true">${ICON[id]}</i>${n}</button>`;
    stage(`<h1>${AGES[age]}</h1><div class="ages tasks">${TASKS[age].map((k, i) => tile(k, k === 'say' ? esc(words('kd6').replace('{l}', LANGUAGES[other].name)) : t(NAME[k]), i)).join('')}${age < 3 ? `<button data-rep style="--c:${INK[3]}"><i aria-hidden="true">👂</i>${t('kdRep')}</button>` : ''}</div>${age < 3 ? `<h2>${t('kdSt')}</h2><div class="ages">${Object.keys(STORIES).map((s, i) => `<button data-story="${s}" style="--c:${INK[i + 1]}"><i aria-hidden="true">${STORIES[s].art}</i>${esc(told[s].t)}</button>`).join('')}</div>` : ''}`, start);
    $$('[data-task]').forEach((b) => { b.onclick = () => play(age, b.dataset.task); }); if ($('[data-rep]')) $('[data-rep]').onclick = () => repeat(age); $$('[data-story]').forEach((b) => { b.onclick = () => story(age, b.dataset.story, 'a'); });
  }
  const otherOf = () => (x.ui() === 'en' ? 'hi' : 'en');
  const dots = (done) => `<span class="minidots" role="img" aria-label="${done.length} / ${ROUND}">${Array.from({ length: ROUND }, (_, i) => `<i class="${done[i] === undefined ? '' : done[i] ? 'yes' : 'no'}"></i>`).join('')}</span>`;

  /** Six questions of one kind. */
  function play(age, kind) {
    x.view(() => play(age, kind), 'kidsplay'); const lang = x.ui(), other = otherOf(), done = []; let last = '', heard = null; next();
    async function next() {
      if (done.length === ROUND) return end(age, done, () => play(age, kind)); const q = makeTask(kind, age, lang, other, last); last = q.key; const title = kind === 'say' ? esc(words('kd6').replace('{l}', LANGUAGES[other].name)) : t(NAME[kind]); let e = '', id = '';
      if (kind === 'feel') { try { heard ||= await api('sample?lang=' + x.lang()); } catch (err) { zone(age); return x.fail(err); } const pool = age === 0 ? ['happy', 'sad', 'angry'] : FEELINGS; e = any(pool.filter((f) => f !== last)); last = e; id = heard.clips[e]; q.options = age === 0 ? pool : mix([e, ...mix(FEELINGS.filter((f) => f !== e)).slice(0, 3)]); q.right = e; }
      stage(`<div class="qtop">${dots(done)}</div><h1 class="kask">${title}</h1>${kind === 'feel' ? `<p class="said2">“${esc(heard.line?.text || '')}”</p>` : `<p class="art${q.big ? ' huge2' : q.small ? ' tiny' : ''}">${esc(q.art)}</p>`}<button class="quiet hearq" id="hq">▶ ${t('listen')}</button><div class="kpick n${q.options.length}">${q.options.map((o, i) => `<button data-k="${i}" style="--c:${INK[i % 4]}">${kind === 'feel' ? `${face(o)}<b>${feel(o)}</b>` : esc(o)}</button>`).join('')}</div><div id="kr" aria-live="polite"></div>`, () => zone(age));
      const here = x.screen(), hear = () => { if (id) { x.sound.stop(); audio.src = '/api/audio?id=' + id; return audio.play().catch(() => {}); } return q.voice ? voice(q.voice) : kind === 'say' ? voice(`${lang}.${q.after.split('.').slice(1).join('.')}`) : line(NAME[kind]); }; $('#hq').onclick = hear; if (id || age === 0) hear();
      let first = true; $$('[data-k]').forEach((b) => { b.onclick = () => {
        if (!first) return; first = false; const ok = q.options[b.dataset.k] === q.right; done.push(ok); hush(); $$('[data-k]').forEach((o) => { o.disabled = true; o.classList.toggle('right', q.options[o.dataset.k] === q.right); }); b.classList.add(ok ? 'right' : 'near'); if (ok) confetti(36); $('.qtop').innerHTML = dots(done);
        if (q.after) voice(q.after); else if (age === 0) line(ok ? 'kdY' : 'kdN'); $('#kr').innerHTML = `${birdie(ok ? 'happy' : 'still', ok ? 'dance' : 'hop')}<p class="kcheer">${t(ok ? 'kdY' : 'kdN')}</p><button class="go" id="kn">${t('qzNext')}</button>`; $('#kn').onclick = () => { if (here === x.screen()) { hush(); next(); } }; $('#kn').scrollIntoView({ block: 'nearest' });
      }; });
    }
  }
  function end(age, done, again) {
    rounds.n++; const rest = rounds.n % 3 === 0; stage(`<div class="podium">${birdie('happy', 'dance')}<h1>${rest ? t('kdBr') : t('kdY')}</h1><p class="lead">${esc(words('kdE').replace('{n}', done.filter(Boolean).length).replace('{m}', done.length))}</p></div>${rest ? '' : `<button class="go" id="ka">${t('qzAgain')}</button>`}<button class="quiet" id="kz">${t('kdT')}</button>`, () => zone(age)); confetti(36); if (rest) line('kdBr');
    if ($('#ka')) $('#ka').onclick = again; $('#kz').onclick = () => zone(age);
  }
  /** Bulbul says a word and the child says it after her. Nothing listens. */
  function repeat(age) {
    x.view(() => repeat(age), 'kidssay'); const list = mix(KEYS), lang = x.ui(); let i = 0; const draw = () => {
      const k = list[i]; stage(`<h1 class="kask">${t('kdRep')}</h1><p class="art huge2">${PICTURES[k]}</p><p class="big3">${esc(PICTURE_WORDS[lang][k])}</p><button class="quiet hearq" id="hq">▶ ${t('listen')}</button><button class="go" id="kn">${t('qzNext')}</button>`, () => zone(age));
      const hear = () => voice(`${lang}.w.${k}`); $('#hq').onclick = hear; hear(); $('#kn').onclick = () => { hush(); if (++i >= ROUND) return end(age, Array(ROUND).fill(true), () => repeat(age)); draw(); };
    }; draw();
  }
  /** A short story with a choice. Both ways end kindly. */
  function story(age, id, at) {
    x.view(() => story(age, id, 'a'), 'kidstory'); const l = STORY_WORDS[x.ui()] ? x.ui() : 'en', told = STORY_WORDS[l][id], [art, , ways] = STORIES[id].pages[at];
    stage(`<h1 class="kask">${esc(told.t)}</h1><div class="page"><p class="art huge2" aria-hidden="true">${art}</p><p class="big3 told" lang="${l}">${esc(told[at])}</p></div><button class="quiet hearq" id="hq">▶ ${t('listen')}</button>${ways.length ? `<div class="kways">${ways.map((w, i) => `<button data-way="${w}" style="--c:${INK[i + 1]}">${esc(told.pick[w])}</button>`).join('')}</div>` : `<button class="go" id="ka">${t('qzAgain')}</button><button class="quiet" id="kz">${t('kdT')}</button>`}`, () => zone(age));
    const hear = () => voice(`${l}.s.${id}.${at}`); $('#hq').onclick = hear; hear(); $$('[data-way]').forEach((b) => { b.onclick = () => { hush(); story(age, id, b.dataset.way); }; }); if ($('#ka')) { confetti(36); $('#ka').onclick = () => story(age, id, 'a'); $('#kz').onclick = () => zone(age); }
  }
  return { start, card, leave: hush, fromLink: (h) => (h === '#kids' ? start : null) };
}
