// Upstash Redis over HTTPS. Without it, a temporary in-memory store is used for local tests.
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const isSaved = () => Boolean(url() && token());

const mem = globalThis.__bvb || (globalThis.__bvb = new Map());
const get = (k, make) => { if (!mem.has(k)) mem.set(k, make()); return mem.get(k); };
const ordered = (k) => [...(mem.get(k) || new Map())].sort((a, b) => b[1] - a[1]);
const ops = {
  GET: (k) => mem.get(k) ?? null,
  MGET: (...ks) => ks.map((k) => mem.get(k) ?? null),
  SET: (k, v, nx) => { if (nx === 'NX' && mem.has(k)) return null; mem.set(k, String(v)); return 'OK'; },
  DEL: (...ks) => ks.filter((k) => mem.delete(k)).length,
  INCR: (k) => { const n = Number(mem.get(k) || 0) + 1; mem.set(k, String(n)); return n; },
  DECR: (k) => { const n = Number(mem.get(k) || 0) - 1; mem.set(k, String(n)); return n; },
  EXPIRE: () => 1,
  SADD: (k, v) => { const s = get(k, () => new Set()); const had = s.has(v); s.add(v); return had ? 0 : 1; },
  SREM: (k, v) => (get(k, () => new Set()).delete(v) ? 1 : 0),
  SCARD: (k) => (mem.get(k) || new Set()).size,
  SMEMBERS: (k) => [...(mem.get(k) || [])],
  HINCRBY: (k, f, n) => { const h = get(k, () => new Map()); h.set(f, (h.get(f) || 0) + Number(n)); return h.get(f); },
  HSET: (k, f, v) => { const h = get(k, () => new Map()), had = h.has(f); h.set(f, v); return had ? 0 : 1; },
  HSETNX: (k, f, v) => { const h = get(k, () => new Map()); if (h.has(f)) return 0; h.set(f, v); return 1; },
  HGET: (k, f) => { const v = (mem.get(k) || new Map()).get(f); return v === undefined ? null : String(v); },
  HLEN: (k) => (mem.get(k) || new Map()).size,
  HDEL: (k, f) => ((mem.get(k) || new Map()).delete(f) ? 1 : 0),
  HGETALL: (k) => [...(mem.get(k) || new Map())].flatMap(([a, b]) => [a, String(b)]),
  ZADD: (k, how, n, m) => { const h = get(k, () => new Map()), had = h.has(m); if (!had || (how === 'GT' && Number(n) > h.get(m))) h.set(m, Number(n)); return had ? 0 : 1; },
  ZINCRBY: (k, n, m) => { const h = get(k, () => new Map()); h.set(m, (h.get(m) || 0) + Number(n)); return String(h.get(m)); },
  ZSCORE: (k, m) => { const v = mem.get(k)?.get(m); return v === undefined ? null : String(v); },
  ZREVRANK: (k, m) => { const i = ordered(k).findIndex(([x]) => x === m); return i < 0 ? null : i; },
  ZREVRANGE: (k, a, b) => ordered(k).slice(a, b + 1).flatMap(([m, n]) => [m, String(n)]),
  PFADD: (k, v) => { const s = get(k, () => new Set()), had = s.has(v); s.add(v); return had ? 0 : 1; },
  PFCOUNT: (...ks) => new Set(ks.flatMap((k) => [...(mem.get(k) || [])])).size,
  LRANGE: (k) => [...(mem.get(k) || [])],
  RPUSH: (k, v) => get(k, () => []).push(v)
};

export async function many(commands) {
  if (!commands.length) return []; // the real database refuses an empty request
  if (!isSaved()) return commands.map(([op, ...a]) => ops[op](...a));
  const r = await fetch(`${url()}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands)
  });
  if (!r.ok) throw new Error(`Database error ${r.status}`);
  const out = await r.json();
  const bad = out.find((x) => x.error);
  if (bad) throw new Error(`Database error: ${bad.error}`);
  return out.map((x) => x.result);
}
export const one = async (...command) => (await many([command]))[0];
/** The same for values that are JSON. */
export const toJson = (flat) => Object.fromEntries((flat || []).flatMap((x, i, a) => (i % 2 ? [] : [[x, JSON.parse(a[i + 1])]])));
export const toObject = (flat) => Object.fromEntries((flat || []).flatMap((x, i, a) => (i % 2 ? [] : [[x, Number(a[i + 1])]])));
