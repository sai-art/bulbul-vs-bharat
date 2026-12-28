// A small QR code writer for the join link of a live quiz. Version 4, level L: up to 78 letters, enough for our own address.
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 285 : 0); }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0), N = 33, DATA = 80, FIX = 20;
function repair(data) {
  let g = [1]; for (let i = 0; i < FIX; i++) { const next = Array(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; }
  const rest = [...data, ...Array(FIX).fill(0)]; for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) g.forEach((c, j) => { rest[i + j] ^= mul(c, f); }); } return rest.slice(-FIX);
}
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
/** Rows of true and false. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)]; if (bytes.length > 78) throw new Error('This link is too long for the code.');
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('') + '0000'; bits = bits.slice(0, DATA * 8); while (bits.length % 8) bits += '0';
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236); const stream = [...data, ...repair(data)].map((b) => b.toString(2).padStart(8, '0')).join('');
  const m = Array.from({ length: N }, () => Array(N).fill(null)), put = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = Boolean(v); };
  for (const [r, c] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) put(r + y, c + x, y >= 0 && x >= 0 && y < 7 && x < 7 && (y % 6 === 0 || x % 6 === 0 || (y > 1 && y < 5 && x > 1 && x < 5)));
  for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) put(26 + y, 26 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1); for (let i = 8; i < N - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  const spots = [...[0, 1, 2, 3, 4, 5, 7, 8].map((i) => [8, i]), ...[7, 5, 4, 3, 2, 1, 0].map((i) => [i, 8])], twins = [...Array.from({ length: 7 }, (_, i) => [N - 1 - i, 8]), ...Array.from({ length: 8 }, (_, i) => [8, N - 8 + i])];
  const sign = (k, grid) => { let v = ((1 << 3) | k) << 10; for (let i = 14; i > 9; i--) if (v >> i & 1) v ^= 0b10100110111 << (i - 10); const f = ((((1 << 3) | k) << 10) | v) ^ 0b101010000010010; for (let i = 0; i < 15; i++) for (const [r, c] of [spots[i], twins[i]]) grid[r][c] = Boolean(f >> (14 - i) & 1); grid[N - 8][8] = true; };
  sign(0, m); const free = []; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) for (const x of [c, c - 1]) { const r = up ? N - 1 - i : i; if (m[r][x] === null) free.push([r, x]); } }
  const cost = (g) => { let n = 0; for (const lines of [g, g[0].map((_, c) => g.map((r) => r[c]))]) for (const line of lines) { let run = 1; for (let i = 1; i <= N; i++) { if (i < N && line[i] === line[i - 1]) run++; else { if (run > 4) n += run - 2; run = 1; } } } for (let r = 1; r < N; r++) for (let c = 1; c < N; c++) if (g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) n += 3; return n; };
  return MASKS.map((mask, k) => { const g = m.map((r) => [...r]); sign(k, g); free.forEach(([r, c], i) => { g[r][c] = (stream[i] === '1') !== !mask(r, c) ? true : false; }); return g; }).map((g) => [cost(g), g]).sort((a, b) => a[0] - b[0])[0][1];
}
export const qrSvg = (text, label) => { const g = qr(text); return `<svg class="qr" viewBox="-4 -4 41 41" role="img" aria-label="${label}"><rect x="-4" y="-4" width="41" height="41" fill="#fff"/><path fill="#16243b" shape-rendering="crispEdges" d="${g.flatMap((r, y) => r.map((v, x) => (v ? `M${x} ${y}h1v1h-1z` : ''))).join('')}"/></svg>`; };
