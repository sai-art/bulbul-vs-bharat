import { Stop, handler } from '../lib/http.js';
import { one } from '../lib/store.js';

export default handler('GET', async (req, res) => {
  if (!/^[a-f0-9]{16}$/.test(req.query.id || '')) throw new Stop(400, 'Unknown clip');
  const audio = await one('GET', `audio:${req.query.id}`);
  if (!audio) throw new Stop(404, 'This clip was deleted.');
  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Cache-Control', 'private, max-age=600');
  res.status(200).send(Buffer.from(audio, 'base64'));
});
