// Every clip, human or Bulbul, is put through the same steps: mono, 16 kHz, silence trimmed,
// same peak level. Otherwise file quality could give the answer away.
export const RATE = 16000;

export function readWav(buf) {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Not a WAV file');
  let at = 12, fmt = null, data = null;
  while (at + 8 <= buf.length) {
    const id = buf.toString('ascii', at, at + 4);
    const size = Math.min(buf.readUInt32LE(at + 4), buf.length - at - 8);
    if (id === 'fmt ') fmt = { kind: buf.readUInt16LE(at + 8), channels: buf.readUInt16LE(at + 10), rate: buf.readUInt32LE(at + 12), bits: buf.readUInt16LE(at + 22), ...(size >= 26 ? { sub: buf.readUInt16LE(at + 32) } : {}) };
    if (id === 'data') { data = buf.subarray(at + 8, at + 8 + size); break; }
    at += 8 + size + (size % 2);
  }
  const float = fmt?.kind === 3 || (fmt?.kind === 0xfffe && fmt.sub === 3), size = fmt ? fmt.bits / 8 : 0;
  const read = float ? { 4: (i) => data.readFloatLE(i) }[size] : { 2: (i) => data.readInt16LE(i) / 32768, 3: (i) => data.readIntLE(i, 3) / 8388608, 4: (i) => data.readInt32LE(i) / 2147483648 }[size];
  if (!data || !read || !fmt.channels || fmt.rate < 8000 || fmt.rate > 48000) throw new Error(`Unsupported WAV file ${JSON.stringify(fmt)}`);
  const n = Math.floor(data.length / size / fmt.channels);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let c = 0; c < fmt.channels; c++) s += read((i * fmt.channels + c) * size);
    out[i] = s / fmt.channels;
  }
  return { samples: out, rate: fmt.rate };
}

export function resample(x, from, to = RATE) {
  if (from === to) return x;
  const step = from / to, n = Math.floor(x.length / step), out = new Float32Array(n);
  // Average over the step when shrinking, which removes most of the hiss that plain skipping adds.
  for (let i = 0; i < n; i++) {
    const a = i * step, b = Math.min(x.length, Math.max(a + step, a + 1));
    let s = 0, c = 0;
    for (let j = Math.floor(a); j < b; j++) { s += x[j]; c++; }
    out[i] = c ? s / c : 0;
  }
  return out;
}

export function tidy(x) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  if (peak < 0.01) throw new Error('silent');
  const floor = peak * 0.04, pad = Math.round(RATE * 0.12);
  let a = 0, b = x.length - 1;
  while (a < b && Math.abs(x[a]) < floor) a++;
  while (b > a && Math.abs(x[b]) < floor) b--;
  const core = x.subarray(a, b + 1), out = new Float32Array(core.length + pad * 2), gain = 0.89 / peak;
  for (let i = 0; i < core.length; i++) out[i + pad] = core[i] * gain;
  return out;
}

export function writeWav(x) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  return b;
}

export function prepare(buf) {
  const { samples, rate } = readWav(buf);
  const x = tidy(resample(samples, rate));
  return { wav: writeWav(x), seconds: x.length / RATE };
}
