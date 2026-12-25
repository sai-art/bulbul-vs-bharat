import { Stop, handler } from '../lib/http.js';
import { guideFile } from '../lib/guide.js';
import { one } from '../lib/store.js';

export default handler('GET', async (req, res) => {
  if (req.query.guide) {
    const g = await guideFile(req.query.guide);
    if (!g) throw new Stop(404, 'This guide is not ready yet.');
    res.setHeader('Content-Type', g.type); res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(Buffer.from(g.audio, 'base64')); return;
  }
  if (!/^[a-f0-9]{16}$/.test(req.query.id || '')) throw new Stop(400, 'Unknown clip');
  const audio = await one('GET', `audio:${req.query.id}`);
  if (!audio) throw new Stop(404, 'This clip was deleted.');
  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Cache-Control', 'private, max-age=600');
  res.status(200).send(Buffer.from(audio, 'base64'));
});
