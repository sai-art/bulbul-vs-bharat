// What made a voice sound like AI. Ticks are counted in public. A written note goes only to the owner's setup page.
import { REASONS } from '../lib/config.js';
import { getClip, why } from '../lib/game.js';
import { Stop, handler, limit, sessionOf } from '../lib/http.js';

export default handler('POST', async (req) => {
  const { id, reasons, note } = req.body || {};
  const session = sessionOf(req.body?.session);
  const picked = Array.isArray(reasons) ? [...new Set(reasons)].filter((r) => REASONS.includes(r)) : [];
  if (!/^[a-f0-9]{16}$/.test(id || '') || !picked.length) throw new Stop(400, 'Pick at least one reason.');
  await limit(req, 'why', 300);
  const clip = await getClip(id);
  if (!clip) throw new Stop(404, 'This clip was deleted.');
  return why(clip, session, picked, String(note || '').replace(/\s+/g, ' ').trim().slice(0, 200));
});
