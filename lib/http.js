import { createHash, timingSafeEqual } from 'node:crypto';
import { isSaved, many } from './store.js';

export class Stop extends Error { constructor(status, message) { super(message); this.status = status; } }

export const handler = (method, fn) => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== method) return res.status(405).json({ error: 'Not allowed' });
  try {
    if (process.env.VERCEL && !isSaved()) throw new Stop(503, 'The game is being set up. The database is not connected yet.');
    const out = await fn(req, res);
    if (out !== undefined) res.status(200).json(out);
  } catch (e) {
    if (e instanceof Stop) return res.status(e.status).json({ error: e.message });
    console.error(e.message);
    res.status(e.setup ? 503 : 502).json({ error: e.setup ? 'The game is being set up. Try again later.' : 'Something failed on our side. Try again in a minute.' });
  }
};

const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 20);

/** Counts requests per hour. In India thousands of phones can share one address of a mobile company, so requests that cost no
    credits have a high limit. The ones that do cost credits also have a limit for the whole day. Only a scrambled form of the address is kept, for one hour. */
export async function limit(req, what, perHour) {
  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  const key = `limit:${what}:${hash(ip + (process.env.ADMIN_CODE || ''))}:${Math.floor(Date.now() / 36e5)}`;
  const [n] = await many([['INCR', key]]); if (n === 1) await many([['EXPIRE', key, 3600]]);
  if (n > perHour) throw new Stop(429, 'That is a lot of tries in one hour. Take a break and come back.');
}

/** The day in India, which changes at midnight there. `back` counts days before today. */
export const indiaDay = (back = 0) => new Date(Date.now() + 19800000 - back * 864e5).toISOString().slice(0, 10);
/** One of the free uses of today. Returns a function that gives it back, for a request that made nothing. */
export async function dailyCap(what, max, message = 'Today’s recording limit is reached. You can still guess.') {
  const key = `day:${what}:${indiaDay()}`, back = () => many([['DECR', key]]).catch((e) => console.error(e.message));
  const [n] = await many([['INCR', key], ['EXPIRE', key, 172800]]);
  if (n > max) { await back(); throw new Stop(429, message); }
  return back;
}

export function requireAdmin(req) {
  const want = process.env.ADMIN_CODE || '';
  if (want.length < 10) throw new Stop(503, 'Set ADMIN_CODE in Vercel. Use at least 10 characters.');
  const got = String(req.headers['x-admin-code'] || '');
  if (!timingSafeEqual(createHash('sha256').update(got).digest(), createHash('sha256').update(want).digest())) throw new Stop(401, 'Wrong admin code');
}

export const sessionOf = (v) => {
  if (!/^[a-f0-9]{32}$/.test(String(v || ''))) throw new Stop(400, 'Reload the page and try again.');
  return v;
};
export const secretHash = hash;
