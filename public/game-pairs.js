// Feeling Pairs: a memory game for the ears. Each card hides a voice. Two voices with the same feeling are a pair, whatever they say.
import { birdie, confetti, heard, kick, mood, shuffle, stage } from '/flat.js';
export default function pairs(k) {
  const all = ['happy', 'sad', 'angry', 'fear', 'confused'].filter((e) => k.voices[e]?.length > 1), d = stage(k, 'twins', `<p class="lvl" id="pl"></p><div class="cards" id="pc"></div><p class="digs" id="pd"></p>${birdie('still')}`), $ = (q) => d.querySelector(q), bird = $('.birdie'); let level = 0, cards = [], first = null, busy = true, left = 0, tries = 0;
  if (all.length < 2) return k.end();
  function deal(next) {
    if (next) level++; const kinds = shuffle(all, k.rand).slice(0, Math.min(all.length, 2 + level)); cards = shuffle(kinds.flatMap((e) => { const list = shuffle(k.voices[e], k.rand); return [{ e, c: list[0] }, { e, c: list[1] }]; }), k.rand); left = kinds.length; tries = kinds.length * 3; first = null;
    $('#pl').textContent = k.words('lvl').replace('{n}', level); $('#pc').innerHTML = cards.map((_, i) => `<button data-p="${i}" aria-label="${i + 1}"><i>${i + 1}</i></button>`).join(''); kick($('#pc'), 'rise'); d.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => flip(Number(b.dataset.p)); }); count(); mood(bird, 'still'); busy = false;
  }
  const count = () => { $('#pd').innerHTML = Array.from({ length: Math.min(15, tries) }, () => '<i></i>').join(''); $('#pd').setAttribute('aria-label', String(tries)); }, card = (i) => $(`[data-p="${i}"]`);
  async function flip(i) {
    if (busy || k.held() || !k.alive() || first === i || cards[i].out) return; busy = true; const b = card(i); b.classList.add('up'); b.innerHTML = '<b>♪</b>'; mood(bird, 'still', 'hop'); const h = k.only(cards[i].c); if (first === null) { first = i; await k.wait(350); busy = false; return; }
    await heard(k, h); if (!k.alive()) return; const a = first, ok = cards[a].e === cards[i].e; first = null; tries--; count(); k.cue(cards[i].e, ok);
    if (ok) { for (const j of [a, i]) { cards[j].out = true; card(j).classList.add('out'); card(j).innerHTML = k.face(cards[j].e); } left--; const p = 6 + level * 2; k.add(p); k.toast(`+${p}`, 'good'); k.FX.good(); mood(bird, 'happy', 'dance'); if (!left) { k.add(tries); if (level > 1) confetti(50); await k.wait(1400); if (k.alive()) deal(true); return; } await k.wait(350); }
    else { for (const j of [a, i]) card(j).classList.add('no'); await k.wait(450); for (const j of [a, i]) { card(j).className = ''; card(j).innerHTML = `<i>${j + 1}</i>`; } if (tries <= 0) { mood(bird, 'sad', 'shake'); k.FX.bad(); await k.wait(700); if (await k.miss()) deal(false); return; } }
    busy = false;
  }
  k.count(k.words('gmGo')).then(() => k.alive() && deal(true));
}
