// The cast: a red-whiskered bulbul, a person, and the hidden speaker whose outline is the sound itself.
// One set of face controls drives all of them, so a feeling looks the same on the bird and on the person.
export const COLOURS = { happy: '#ffcb3d', sad: '#83b8ff', angry: '#ff7a66', fear: '#bda4ff', confused: '#62d9b8', still: '#cfebff' };
const INK = '#16243b';
//            brow height, left tilt, right tilt, eye size, pupil, look x, look y, smile, mouth open, mouth width
export const POSE = {
  still:    [0, 0, 0, 1, 1, 0, 0, .15, 0, 1],
  happy:    [-8, -6, 6, .82, 1.1, 0, 0, 1, .38, 1.15],
  sad:      [2, -20, 20, .72, 1, 0, 5, -.95, .03, .8],
  angry:    [9, 22, -22, .7, .9, 0, 1, -.55, .22, 1.05],
  fear:     [-15, -13, 13, 1.32, .55, 0, 0, -.25, .55, .6],
  confused: [-7, -14, -12, 1, .9, 8, -3, -.15, .08, .75]
};
const n = (x) => x.toFixed(1);

function features(p, kind) {
  const [by, tl, tr, eye, pupil, lx, ly, smile, open, wide] = p, bird = kind === 'bulbul';
  const ex = bird ? 34 : 30, ey = -8, r = bird ? 15 : 14;
  const one = (s, tilt) => `<g transform="translate(${s * ex} ${ey})"><ellipse rx="${r}" ry="${n(Math.max(1.5, r * eye))}" fill="#fff"/><circle cx="${n(lx)}" cy="${n(ly)}" r="${n(6.5 * pupil)}" fill="${INK}"/><circle cx="${n(lx + 2.4)}" cy="${n(ly - 2.6)}" r="${n(2 * pupil)}" fill="#fff"/><path d="M-15 0Q0-7 15 0" transform="translate(0 ${n(-24 + by - (eye - 1) * 10)}) rotate(${n(tilt)})" fill="none" stroke="${bird ? '#fff' : INK}" stroke-width="6" stroke-linecap="round"/></g>`;
  let mouth;
  if (bird) {
    const o = open * 26;
    mouth = `<g transform="translate(0 26)"><path d="M-17 ${n(2)}Q0 ${n(14 + o * 1.5)} 17 2Q0 ${n(6 + o)} -17 2Z" fill="#b8252f"/><path d="M-15 ${n(3 + o * .5)}Q0 ${n(30 + o * 1.2)} 15 ${n(3 + o * .5)}Q0 ${n(9 + o)} -15 ${n(3 + o * .5)}Z" fill="#39414f"/><path d="M-20 0Q0-20 20 0Q8 6 0 ${n(20 - o * .25)}Q-8 6 -20 0Z" fill="#525c6d"/></g>`;
  } else {
    const w = 23 * wide, c = smile * 17, o = open * 40;
    mouth = `<path transform="translate(0 34)" d="M${n(-w)} ${n(-c * .35)}Q0 ${n(c - o * .25)} ${n(w)} ${n(-c * .35)}Q0 ${n(c + o)} ${n(-w)} ${n(-c * .35)}Z" fill="#7d1f2b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  }
  return one(-1, tl) + one(1, tr) + mouth;
}
const PERSON = `<path d="M-92 460V150Q-88 84 -30 78L30 78Q88 84 92 150V460Z" fill="#2458c5"/><path d="M-22 58h44v26q-22 20-44 0z" fill="#9c6340"/><circle cx="-64" cy="2" r="13" fill="#b97a50"/><circle cx="64" cy="2" r="13" fill="#b97a50"/><path d="M-62-14Q-62-76 0-76T62-14V14Q58 74 0 74T-62 14Z" fill="#b97a50"/><path d="M-66-4Q-78-62-42-80Q-26-104 6-94Q46-100 62-66Q78-40 66-4Q62-34 42-46Q8-34 -22-50Q-54-42-66-4Z" fill="#221b2e"/>`;
const BIRD = `<path d="M-84 460V150Q-92 74 0 66T84 150V460Z" fill="#6b4c3b"/><path d="M-50 460V150Q-52 88 0 84T50 150V460Z" fill="#fff4e6"/><path d="M-34-52Q-22-92 14-132Q12-92 36-54Z" fill="#1b1b26"/><path d="M-70 0Q-70-70 0-70T70 0T0 74T-70 0Z" fill="#1b1b26"/><path d="M-68 14Q-60 70 0 74T68 14Q56 26 44 20Q22 14 0 22T-44 20Q-56 26-68 14Z" fill="#fff"/><path d="M-66 6q10 14 24 12q-10-16-24-12zM66 6q-10 14-24 12q10-16 24-12z" fill="#e3242b"/>`;

/** What each agent wears, drawn over the bulbul. */
const Y = '#ffcb3d', W = '#fff';
export const PROPS = {
  guide: `<path d="M-62 74Q0 104 62 74L54 96Q0 122-54 96Z" fill="#83b8ff"/><path d="M-8 104l-20 40 22-8 8 14 14-46z" fill="#83b8ff"/><circle cx="2" cy="104" r="11" fill="#5b93e0"/>`,
  teacher: `<g fill="none" stroke="${Y}" stroke-width="7"><circle cx="-34" cy="-8" r="25"/><circle cx="34" cy="-8" r="25"/><path d="M-9-10Q0-17 9-10M-59-12l-12-5M59-12l12-5"/></g><g transform="translate(0 122) rotate(-5)"><rect x="-38" y="-20" width="76" height="52" rx="5" fill="#ff7a66"/><rect x="-26" y="-9" width="52" height="7" rx="3" fill="${W}"/><rect x="-26" y="4" width="34" height="7" rx="3" fill="${W}"/></g>`,
  story: `<g transform="translate(0 116)"><path d="M0-14Q-26-30-60-20V26Q-26 16 0 32Q26 16 60 26V-20Q26-30 0-14Z" fill="${W}" stroke="#bda4ff" stroke-width="8" stroke-linejoin="round"/><path d="M0-12V30" stroke="#bda4ff" stroke-width="5"/><path d="M-46-4q16-4 32 3M-46 10q16-4 32 3M46-4q-16-4-32 3M46 10q-16-4-32 3" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".5"/></g><path d="M78-92l5 13 13 5-13 5-5 13-5-13-13-5 13-5zM-86-70l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="${Y}"/>`,
  music: `<path d="M-74-2Q-78-84 0-84T74-2" fill="none" stroke="#ff7a66" stroke-width="13"/><rect x="-92" y="-26" width="28" height="50" rx="13" fill="#ff7a66"/><rect x="64" y="-26" width="28" height="50" rx="13" fill="#ff7a66"/><path d="M96-104v44M96-104l22 8v40" fill="none" stroke="${INK}" stroke-width="6"/><ellipse cx="88" cy="-58" rx="10" ry="8" fill="${INK}"/><ellipse cx="110" cy="-54" rx="10" ry="8" fill="${INK}"/>`,
  health: `<path d="M-46 72Q-48 118-6 122Q34 120 40 74" fill="none" stroke="#62d9b8" stroke-width="9" stroke-linecap="round"/><path d="M-6 122V132" stroke="#62d9b8" stroke-width="9"/><circle cx="-6" cy="138" r="13" fill="#62d9b8"/><circle cx="-6" cy="138" r="6" fill="${W}"/>`,
  calendar: `<g transform="translate(0 114) rotate(4)"><rect x="-40" y="-30" width="80" height="66" rx="8" fill="${W}" stroke="${INK}" stroke-width="5"/><path d="M-40-22q0-8 8-8h64q8 0 8 8v10h-80z" fill="#ff7a66"/><path d="M-20-38v14M20-38v14" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><g fill="${INK}"><circle cx="-22" cy="2" r="5"/><circle cx="0" cy="2" r="5"/><circle cx="22" cy="2" r="5"/><circle cx="-22" cy="20" r="5"/></g><circle cx="0" cy="20" r="8" fill="#ff7a66"/></g>`,
  cook: `<path d="M-46-56Q-84-66-70-98Q-54-122-32-110Q-18-138 8-128Q30-138 40-110Q70-118 74-90Q76-64 46-56L42-36Q0-52-42-36Z" fill="${W}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-20-62v-18M4-66v-18M26-62v-18" stroke="#cfdbe6" stroke-width="5" stroke-linecap="round"/>`,
  practice: `<path d="M-72 0Q-76-80 0-80T72 0" fill="none" stroke="#bda4ff" stroke-width="10"/><rect x="-88" y="-20" width="24" height="42" rx="11" fill="#bda4ff"/><rect x="64" y="-20" width="24" height="42" rx="11" fill="#bda4ff"/><path d="M-76 18Q-74 58-38 58" fill="none" stroke="#bda4ff" stroke-width="8" stroke-linecap="round"/><circle cx="-32" cy="58" r="9" fill="#bda4ff"/>`,
  wish: `<path d="M-40-58L4-150 46-56Q2-40-40-58Z" fill="#ff7a66"/><circle cx="4" cy="-146" r="12" fill="${Y}"/><circle cx="-8" cy="-78" r="7" fill="${W}"/><circle cx="18" cy="-92" r="7" fill="${Y}"/>`,
  own: `<path d="M0 86l12 25 27 4-20 19 5 27-24-13-24 13 5-27-20-19 27-4z" fill="${Y}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
};
/** A still picture of someone feeling something. */
export function portrait(kind, feeling, prop) {
  return `<svg viewBox="-130 -140 260 290" aria-hidden="true">${kind === 'bulbul' ? BIRD : PERSON}${features(POSE[feeling], kind)}${PROPS[prop] || ''}</svg>`;
}
/** 3D pictures of the agents, added by enter3d() when the phone can draw them. */
export const pictures = {};
export const agentArt = (agent, feeling) => (pictures[agent] ? `<img src="${pictures[agent]}" alt="" width="360" height="300">` : portrait('bulbul', feeling, agent));
/** A round face for buttons and rows. */
export function face(feeling) {
  return `<svg class="face ${feeling}" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" fill="${COLOURS[feeling]}"/><g transform="translate(0 2)">${features(POSE[feeling], 'person')}</g></svg>`;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** A living character. level() returns the loudness right now, from 0 to 1. */
export class Actor {
  constructor(root, { manual = false } = {}) {
    this.root = root; this.kind = 'hidden'; this.feeling = 'still'; this.p = [...POSE.still]; this.loud = 0; this.level = () => 0; this.blink = 2; this.t = 0;
    this.look = [0, 0]; this.wave = Array(40).fill(0);
    root.innerHTML = `<svg viewBox="-200 -170 400 330" role="img" aria-label=""><g class="rings">${[1, 2, 3].map(() => '<circle r="96" fill="none" stroke="#fff" stroke-width="5" opacity="0"/>').join('')}</g><g class="body"></g><g class="face"></g><g class="prop"></g></svg>`;
    this.svg = root.firstChild; [this.rings, this.body, this.features, this.prop] = this.svg.children;
    this.set('hidden', 'still'); if (manual) return;
    addEventListener('pointermove', (e) => { const b = root.getBoundingClientRect(); this.look = [Math.max(-1, Math.min(1, (e.clientX - b.x - b.width / 2) / 300)), Math.max(-1, Math.min(1, (e.clientY - b.y - b.height / 2) / 300))]; }, { passive: true });
    let last = performance.now();
    const frame = (now) => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (root.offsetParent !== null) { this.draw(dt); this.watch(dt); } requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
  set(kind, feeling, label = '', prop = '') {
    if (prop !== this.wears) { this.prop.innerHTML = PROPS[prop] || ''; this.wears = prop; this.pop = 0; }
    if (kind !== this.kind || !this.body.innerHTML) { this.body.innerHTML = kind === 'person' ? PERSON : kind === 'bulbul' ? BIRD : `<path fill="${INK}"/>`; this.pop = 0; }
    this.kind = kind; this.feeling = feeling; this.svg.setAttribute('aria-label', label);
  }
  /** Moves the character onto a 3D stage that fills `panel`. The flat drawing stays underneath as the fallback. */
  enter(stage, canvas, panel, forced) {
    this.stage = stage; this.canvas = canvas; this.panel = panel; this.forced = forced; this.seen = []; this.svg.style.visibility = 'hidden'; this.pop = 0;
    canvas.addEventListener('webglcontextlost', () => this.leave());
  }
  leave() { if (!this.stage) return; const s = this.stage; this.stage = null; this.svg.style.visibility = ''; this.canvas?.remove(); try { s.close(); } catch { /* it is already gone */ } }
  draw3d(p, move) {
    if (this.panel && !(this.tick = ((this.tick || 0) + 1) % 8 - 1 && this.box)) {
      const b = this.panel.getBoundingClientRect(), a = this.root.getBoundingClientRect(), k = Math.min(a.width / 400, a.height / 330);
      this.box = [Math.round(b.width), Math.round(b.height), k * 100, a.x - b.x + a.width / 2, a.y - b.y + a.height / 2 + k * 5]; this.away = b.bottom < 0 || !b.width;
    }
    if (this.away) return; this.stage.size(...this.box); this.stage.draw(this, p, move);
  }
  /** A slow phone first gets a lighter picture, then the flat one. */
  watch(dt) {
    // Making a video slows any phone down, so the speed is not judged then.
    if (!this.stage || this.forced || this.away || this.filming || document.hidden) { this.seen = []; return; }
    this.seen.push(dt); if (this.seen.length < 20) return; const mid = this.seen.sort((a, b) => a - b)[10]; this.seen = [];
    if (mid > .036 && !this.light) { this.light = true; this.stage.lighter(); } else if (mid > .045) this.leave();
  }
  /** Someone tapped the character. */
  poke() { this.pop = .3; if (this.stage) this.stage.spin += Math.PI * 2; }
  draw(dt) {
    const still = calm.matches; this.t += dt;
    const target = POSE[this.feeling], raw = Math.min(1, this.level() || 0);
    this.loud += (raw - this.loud) * (raw > this.loud ? .5 : .18);
    this.p = this.p.map((v, i) => v + (target[i] - v) * (still ? 1 : 1 - Math.exp(-dt * 11)));
    const p = [...this.p], t = this.t, l = this.loud;
    p[8] = Math.max(p[8] * (l > .03 ? .3 : 1), l * .9);
    if (this.feeling === 'still') { p[5] += this.look[0] * 6; p[6] += this.look[1] * 4; }
    this.blink -= dt; if (this.blink < 0) { p[3] *= Math.abs(this.blink + .09) / .09; if (this.blink < -.18) this.blink = 2 + Math.random() * 3; }
    let x = 0, y = 0, r = 0, s = 1 + l * .05;
    if (!still) {
      if (this.feeling === 'happy') { y = -Math.abs(Math.sin(t * 6)) * 13; r = Math.sin(t * 6) * 3; }
      else if (this.feeling === 'sad') { y = 7 + Math.sin(t * 1.5) * 3; r = -5 + Math.sin(t * .9) * 2; }
      else if (this.feeling === 'angry') { x = Math.sin(t * 47) * 2.6; s += .03; }
      else if (this.feeling === 'fear') { x = Math.sin(t * 63) * 1.7; y = Math.sin(t * 51) * 1.5; s -= .04; }
      else if (this.feeling === 'confused') { r = 7 + Math.sin(t * 1.9) * 6; }
      else y = Math.sin(t * 1.8) * 3;
      this.pop = Math.min(1, (this.pop ?? 1) + dt * 2.4);
      const q = this.pop; s *= q < 1 ? 1 + Math.sin(q * Math.PI * 2.5) * .28 * (1 - q) - (1 - q) ** 4 * .7 : 1;
    }
    this.wave.unshift(still ? l * .5 : l); this.wave.pop();
    if (this.stage) return this.draw3d(p, { x, y, r, s, dt });
    if (this.kind === 'hidden') {
      // The outline is a loop of the last 40 loudness readings.
      const N = 40, pts = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2 - Math.PI / 2, k = Math.min(i, N - i), rad = 88 + (still ? 0 : Math.sin(a * 3 + t * 1.6) * 3) + this.wave[k] * (i % 2 ? 62 : 24); return [Math.cos(a) * rad, Math.sin(a) * rad]; });
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      this.body.firstChild.setAttribute('d', 'M' + mid(pts[N - 1], pts[0]).map(n).join(' ') + pts.map((q, i) => `Q${n(q[0])} ${n(q[1])} ${mid(q, pts[(i + 1) % N]).map(n).join(' ')}`).join('') + 'Z');
      const ey = Math.max(.08, p[3]);
      this.features.innerHTML = [-30, 30].map((e) => `<ellipse cx="${e}" cy="-6" rx="15" ry="${n(18 * ey)}" fill="#fff"/><circle cx="${n(e + p[5] * 1.2)}" cy="${n(-6 + p[6])}" r="${n(7 * Math.min(1, ey * 1.4))}" fill="${INK}"/>`).join('') + `<rect x="-22" y="${n(34 - l * 15)}" width="44" height="${n(6 + l * 30)}" rx="${n(3 + l * 14)}" fill="#fff"/>`;
    } else this.features.innerHTML = features(p, this.kind);
    const move = `translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${s.toFixed(3)})`;
    this.body.setAttribute('transform', move); this.features.setAttribute('transform', move); this.prop.setAttribute('transform', move);
    [...this.rings.children].forEach((c, i) => { const k = still ? 0 : (t * .8 + i / 3) % 1; c.setAttribute('r', n(94 + k * 95)); c.setAttribute('opacity', (l * 1.5 * (1 - k)).toFixed(2)); });
  }
}

/** Loads the 3D cast after the page is ready. Returns false on phones that should keep the flat one. */
export async function enter3d(actor, panel, onPictures) {
  const ask = new URLSearchParams(location.search).get('3d'), note = (v) => { try { v ? sessionStorage.setItem('3d', v) : sessionStorage.removeItem('3d'); } catch { /* private mode */ } };
  let stuck = false; try { stuck = sessionStorage.getItem('3d') === 'starting'; } catch { /* private mode */ }
  // If the page was closed or reloaded while 3D was starting, this phone keeps the flat cast.
  if (ask === '0' || (ask !== '1' && (stuck || calm.matches || navigator.connection?.saveData || (navigator.deviceMemory || 8) < 3))) return false;
  try {
    note('starting'); const { Stage, portraits } = await import('/stage3d.js'), canvas = document.createElement('canvas'); canvas.className = 'stage'; canvas.setAttribute('aria-hidden', 'true');
    const stage = await new Stage(canvas).ready(); panel.insertBefore(canvas, panel.children[1]); actor.enter(stage, canvas, panel, ask === '1'); note('');
    setTimeout(async () => { try { Object.assign(pictures, await portraits(POSE)); onPictures?.(); } catch { /* the flat pictures stay */ } }, 900);
    return true;
  } catch { actor.leave(); note(''); return false; }
}
