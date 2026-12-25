// Every guess as open data. It holds no names, no player ids, no addresses and no audio.
import { handler } from '../lib/http.js';
import { one } from '../lib/store.js';

export default handler('GET', async (_req, res) => {
  const cols = ['clip', 'line', 'lang', 'src', 'take', 'emotion', 'guess', 'saysHuman', 'at', 'sure', 'question', 'rating', 'from'];
  const rows = (await one('LRANGE', 'votes', 0, -1)).map((v) => { const o = JSON.parse(v); return cols.map((c) => (c === 'at' ? String(o.at).slice(0, 10) : o[c] ?? '')).join(','); });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300');
  res.status(200).send([cols.join(','), ...rows].join('\n'));
});
