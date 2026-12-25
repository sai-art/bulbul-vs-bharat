import { getClip, removeClip } from '../lib/game.js';
import { Stop, handler, limit, secretHash } from '../lib/http.js';

export default handler('POST', async (req) => {
  await limit(req, 'delete', 60);
  const { id, deleteCode } = req.body || {};
  const clip = /^[a-f0-9]{16}$/.test(id || '') ? await getClip(id) : null;
  if (!clip) return { deleted: true };
  if (!clip.deleteHash || clip.deleteHash !== secretHash(String(deleteCode || ''))) throw new Stop(403, 'Only the person who recorded this clip can delete it.');
  await removeClip(clip);
  return { deleted: true };
});
