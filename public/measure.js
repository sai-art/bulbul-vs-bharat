// Measures a voice: its middle pitch, how far the pitch moves, and its length. The phone uses this in the Acting Battle,
// and the server uses the same code for the AI and the actors, so everyone is measured in the same way.
/** `x` holds samples from -1 to 1, at 16,000 a second. */
export function voice(x) {
  const half = new Float32Array(x.length >> 1), rate = 8000, size = 320, hop = 80, found = [];
  for (let i = 0; i < half.length; i++) half[i] = (x[2 * i] + x[2 * i + 1]) / 2;
  let top = 0; for (const v of half) top = Math.max(top, Math.abs(v));
  const low = Math.floor(rate / 450), high = Math.ceil(rate / 70);
  for (let at = 0; at + size + high < half.length; at += hop) {
    let power = 0; for (let i = 0; i < size; i++) power += half[at + i] ** 2;
    if (top < 0.01 || Math.sqrt(power / size) < top * 0.06) continue;
    const match = new Float32Array(high + 1); let best = 0;
    for (let lag = low; lag <= high; lag++) {
      let s = 0, e = 0; for (let i = 0; i < size; i++) { s += half[at + i] * half[at + i + lag]; e += half[at + i + lag] ** 2; }
      match[lag] = s / Math.sqrt(power * e + 1e-9); best = Math.max(best, match[lag]);
    }
    if (best < 0.6) continue;
    // The first strong peak is the pitch. Later ones are its echoes at half the pitch.
    for (let lag = low + 1; lag < high; lag++) if (match[lag] >= best * 0.88 && match[lag] >= match[lag - 1] && match[lag] >= match[lag + 1]) { found.push(rate / lag); break; }
  }
  found.sort((a, b) => a - b);
  const q = (p) => found[Math.floor(p * (found.length - 1))];
  return { pitch: found.length < 8 ? null : Math.round(q(0.5) * 10) / 10, moves: found.length < 8 ? null : Math.round(120 * Math.log2(q(0.9) / q(0.1))) / 10 };
}
/** How far apart two pitches are, in semitones: keys on a harmonium. */
export const steps = (a, b) => (a && b ? Math.round(120 * Math.abs(Math.log2(a / b))) / 10 : null);
/** The samples of a 16-bit mono WAV file, as made on the phone. */
export function samples(buffer) { const d = new DataView(buffer), out = new Float32Array((buffer.byteLength - 44) >> 1); for (let i = 0; i < out.length; i++) out[i] = d.getInt16(44 + i * 2, true) / 32768; return out; }
