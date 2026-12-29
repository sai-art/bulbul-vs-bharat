// One audio manager for every game. It loads and keeps the voices, makes sure that one important voice speaks at a time, turns
// the background down while it does, and holds the two volumes a player can set.
export class Mixer {
  /** box: where the volumes and the list of heard voices are remembered. onMissing: told when a voice could not be loaded. */
  constructor(box, onMissing = () => {}, onSpeak = () => {}) { this.onSpeak = onSpeak; this.turn = 0; this.box = box; this.onMissing = onMissing; this.raw = {}; this.kept = new Map(); this.fx = {}; this.bed = null; this.on = new Set(); this.line = new AbortController(); this.vol = { voice: 1, fx: .8, ...box.get('vol', {}) }; }
  /** A browser allows sound only after a tap, so this is called from one. */
  async open() {
    if (!this.ear) { const e = this.ear = new (window.AudioContext || window.webkitAudioContext)(); this.voices = e.createGain(); this.effects = e.createGain(); this.wave = e.createAnalyser(); this.wave.fftSize = 256; this.voices.connect(this.wave); this.wave.connect(e.destination); this.effects.connect(e.destination); this.volume(); }
    await this.ear.resume();
  }
  volume(kind, value) { if (kind) { this.vol[kind] = value; this.box.set('vol', this.vol); } if (!this.ear) return; this.voices.gain.setTargetAtTime(this.vol.voice * 1.1, this.ear.currentTime, .03); this.effects.gain.setTargetAtTime(this.vol.fx, this.ear.currentTime, .03); }
  pause(yes) { return yes ? this.ear?.suspend() : this.ear?.resume(); }

  // ---- voices
  /** Fetches a voice early. It becomes sound later, after the first tap. A download that fails is tried once more. */
  early(id) {
    const get = () => fetch('/api/audio?id=' + id, { signal: this.line.signal }).then((r) => { if (!r.ok) throw new Error('This voice could not be loaded. Try again.'); return r.arrayBuffer(); });
    return (this.raw[id] ||= get().catch((e) => { if (e.name === 'AbortError') throw e; return new Promise((r) => { setTimeout(r, 600); }).then(get); }).catch((e) => { delete this.raw[id]; throw e; }));
  }
  has(id) { return this.kept.has(id); }
  /** A voice as sound, with its loudness over time. The 90 newest are kept, so that long play does not fill the memory. */
  async clip(id) {
    const had = this.kept.get(id); if (had) { this.kept.delete(id); this.kept.set(id, had); return had; }
    const b = await this.early(id); delete this.raw[id]; const c = Mixer.shape(id, await this.ear.decodeAudioData(b)); this.kept.set(id, c); if (this.kept.size > 90) this.kept.delete(this.kept.keys().next().value); return c;
  }
  /** The same, but a missing voice gives null and the game goes on without it. */
  async maybe(id) { try { return await this.clip(id); } catch (e) { if (e.name !== 'AbortError') { console.error(e.message); this.onMissing(); } return null; } }
  static shape(id, buf) {
    const d = buf.getChannelData(0), step = Math.round(buf.sampleRate / 50), env = [];
    for (let i = 0; i + step <= d.length; i += step) { let s = 0; for (let j = 0; j < step; j++) s += d[i + j] * d[i + j]; env.push(Math.sqrt(s / step)); }
    const top = Math.max(.01, ...env), e = env.map((v) => v / top), last = e.findLastIndex((v) => v > .06); return { id, buf, env: e, onset: Math.max(0, e.findIndex((v) => v > .14)) / 50, end: (last < 0 ? e.length : last + 1) / 50 };
  }
  /** Says one clip. Everyone else stops, unless `over` is true. The handle knows how far it is, for the mouth and for the rules of the game. */
  say(clip, { rate = 1, pan = 0, gain = 1, onend, over = false } = {}) {
    if (!clip) return null; this.onSpeak(); if (!over) this.hush(); const ear = this.ear, s = ear.createBufferSource(), g = ear.createGain(), p = ear.createStereoPanner ? ear.createStereoPanner() : null, at = ear.currentTime; s.buffer = clip.buf; s.playbackRate.value = rate; g.gain.value = gain; if (p) p.pan.value = pan; s.connect(g); if (p) { g.connect(p); p.connect(this.voices); } else g.connect(this.voices);
    const h = { clip, onend, done: false, time: () => (ear.currentTime - at) * rate, level: () => (h.done ? 0 : clip.env[Math.floor(h.time() * 50)] || 0), ended: () => h.done || h.time() >= clip.end, place(q, v) { if (p) p.pan.setTargetAtTime(q, ear.currentTime, .03); g.gain.setTargetAtTime(v, ear.currentTime, .03); }, stop: () => { h.done = true; this.gone(h); try { s.stop(); } catch { /* already over */ } } };
    s.onended = () => { const cut = h.done; h.done = true; this.gone(h); s.disconnect(); g.disconnect(); if (!cut) onend?.(); }; s.start(); this.on.add(h); this.bed?.hush(true); this.heard(clip.id); return h;
  }
  gone(h) { this.on.delete(h); if (!this.on.size) this.bed?.hush(false); }
  hush() { for (const h of [...this.on]) h.stop(); }
  /** The player has heard enough. The game goes on as if the voice had finished by itself. */
  skip() { for (const h of [...this.on]) { h.stop(); h.onend?.(); } }
  /** How loud the voice is right now, in a few bars. It shows that someone speaks, never what they feel. */
  bars(n = 9) { const out = Array(n).fill(0); if (!this.on.size || !this.wave) return out; const d = new Uint8Array(this.wave.fftSize); this.wave.getByteTimeDomainData(d); const step = Math.floor(d.length / n); return out.map((_, i) => { let m = 0; for (let j = 0; j < step; j++) m = Math.max(m, Math.abs(d[i * step + j] - 128)); return Math.min(1, m / 70); }); }
  /** The voices this player heard last, the newest at the end. The server deals others while there are any. */
  heard(id) { if (!/^[a-f0-9]{16}$/.test(id)) return; const l = this.log ||= this.box.get('voices', []); const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); l.push(id); if (l.length > 80) l.shift(); clearTimeout(this.later); this.later = setTimeout(() => this.box.set('voices', l), 800); }
  recent() { return (this.log || this.box.get('voices', [])).slice(-80); }

  // ---- effects: small free sounds from /sfx. Until one has arrived, a short tone made on the spot stands in for it.
  load(names) { names.forEach((n) => { this.fx[n] ||= fetch(`/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${n}: ${r.status}`)))).then((b) => this.ear.decodeAudioData(b)).then((b) => { this.fx[n] = b; }).catch((e) => { console.error(e.message); this.fx[n] = null; }); }); }
  sfx(name, v = .5, rate = 1) { const b = this.fx[name]; if (!(b instanceof AudioBuffer)) return false; const s = this.ear.createBufferSource(), g = this.ear.createGain(); s.buffer = b; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = v * (this.on.size ? .55 : 1); s.connect(g); g.connect(this.effects); s.start(); return true; }
  /** The place itself, very quiet, and quieter still while a voice speaks. */
  async place(name) { const mine = ++this.turn; this.bed?.stop(); this.bed = null; if (!name) { this.motor?.stop(); this.motor = null; return; } this.load([name]); await this.fx[name]; const b = this.fx[name]; if (!(b instanceof AudioBuffer) || this.bed || mine !== this.turn) return; // the player may have left while it was loading
    const ear = this.ear, s = ear.createBufferSource(), g = ear.createGain(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; g.gain.value = 0; s.connect(g); g.connect(this.effects); s.start(); this.bed = { hush: (q) => g.gain.setTargetAtTime(q ? .025 : .12, ear.currentTime, .15), stop: () => { g.gain.setTargetAtTime(0, ear.currentTime, .1); s.stop(ear.currentTime + .5); } }; this.bed.hush(this.on.size > 0); }
  /** Short sounds made on the spot. */
  beep(notes, type = 'triangle', v = .12) { const ear = this.ear; let at = ear.currentTime; for (const [f, d, to] of notes) { const o = ear.createOscillator(), g = ear.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + d); o.connect(g); g.connect(this.effects); o.start(at); o.stop(at + d); at += d * .8; } }
  /** An everyday sound from noises.js. It is drawn into a buffer first, so it can be played faster or slower. Gives its length in seconds. */
  async noise(make, rate = 1) {
    const ear = this.ear, desk = new OfflineAudioContext(1, ear.sampleRate * 3, ear.sampleRate), long = make(desk, desk.destination, .02), b = await desk.startRendering(), d = b.getChannelData(0); let top = .01; for (let i = 0; i < d.length; i += 3) top = Math.max(top, Math.abs(d[i]));
    const s = ear.createBufferSource(), g = ear.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = .75 / top; s.connect(g); g.connect(this.effects); s.start(0, 0, (long + .1)); return long / rate;
  }
  /** An engine: a low hum that rises with the speed. It drops while a voice speaks. */
  engine() { this.motor?.stop(); const ear = this.ear, o = ear.createOscillator(), o2 = ear.createOscillator(), f = ear.createBiquadFilter(), g = ear.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 9; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(this.effects); o.start(); o2.start(); return this.motor = { set: (v) => { const t = ear.currentTime; o.frequency.setTargetAtTime(38 + v * 62, t, .08); o2.frequency.setTargetAtTime(19 + v * 31, t, .08); f.frequency.setTargetAtTime(180 + v * 420, t, .1); g.gain.setTargetAtTime(this.on.size ? .018 : .05, t, .12); }, stop: () => { g.gain.setTargetAtTime(0, ear.currentTime, .05); o.stop(ear.currentTime + .3); o2.stop(ear.currentTime + .3); } }; }
  FX = { pick: () => this.sfx('coin', .5) || this.beep([[660, .08], [990, .12]]), good: () => this.sfx('good', .45) || this.beep([[523, .1], [659, .1], [784, .2]]), bad: () => this.sfx('bad', .5) || this.beep([[300, .18, 160], [180, .3, 90]], 'sawtooth', .09), hit: () => this.sfx('bat', .9) || this.beep([[190, .09, 70]], 'square', .2), step: () => this.sfx(`step${1 + Math.floor(Math.random() * 3)}`, .5) || this.beep([[120, .04, 80]], 'sine', .1) };
  /** Leaving a game: downloads that have not arrived are cancelled and everything falls silent. */
  leave() { this.turn++; this.motor?.stop(); this.motor = null; this.line.abort(); this.line = new AbortController(); this.raw = {}; this.hush(); this.bed?.stop(); this.bed = null; this.ear?.resume(); }
}

/** A dice that always falls the same way for the same number and name, so that two friends get the same track. */
export function dice(seed, name) { let h = seed >>> 0; for (const c of String(name)) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0; return () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Picks voices so that nothing repeats too soon: a voice comes back only after all the others, and the same sentence is not said twice in a row. */
export function chooser(lines = {}) {
  const used = new Map(), last = [];
  return (list, r = Math.random) => {
    if (!list.length) return undefined; const say = (c) => lines[c.id] || c.id, cost = (c) => (used.get(c.id) || 0) * 10 + (c.id === last.id ? 40 : 0) + (say(c) === last.at(-1) ? 15 : last.includes(say(c)) ? 4 : 0);
    const least = Math.min(...list.map(cost)), best = list.filter((c) => cost(c) === least), c = best[Math.floor(r() * best.length)]; used.set(c.id, (used.get(c.id) || 0) + 1); last.push(say(c)); last.id = c.id; if (last.length > 2) last.shift(); return c;
  };
}
