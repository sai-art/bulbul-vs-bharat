import { Stop, handler } from '../lib/http.js';
import { guideFile } from '../lib/guide.js';
import { one } from '../lib/store.js';
import { zoneVoice } from '../lib/zone.js';

export default handler('GET', async (req, res) => {
  if (req.query.guide) {
    const g = await guideFile(req.query.guide);
    if (!g) throw new Stop(404, 'This guide is not ready yet.');
    res.setHeader('Content-Type', g.type); res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(Buffer.from(g.audio, 'base64')); return;
  }
  // A fixed line of the Kids Zone or of Take a Break. It is made once and shared by everybody.
  if (req.query.zone) {
    const audio = await zoneVoice(req.query.zone, req); res.setHeader('Content-Type', 'audio/wav'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
    res.status(200).send(Buffer.from(audio, 'base64')); return;
  }
  if (!/^[a-f0-9]{16}$/.test(req.query.id || '')) throw new Stop(400, 'Unknown clip');
  const [audio, about] = await one('MGET', `audio:${req.query.id}`, `clip:${req.query.id}`);
  if (!audio) throw new Stop(404, 'This clip was deleted.');
  res.setHeader('Content-Type', 'audio/wav');
  // AI voices may be kept close to the players, so that a game starts quickly. A person's recording never is, because it can be deleted.
  const person = about && JSON.parse(about).src !== 'bulbul';
  res.setHeader('Cache-Control', person ? 'private, max-age=600' : 'public, max-age=3600, s-maxage=604800');
  res.status(200).send(Buffer.from(audio, 'base64'));
});
