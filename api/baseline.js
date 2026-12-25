// Fills the human baseline from the open corpus. Anyone may call it: the list is fixed, it costs nothing, and it does nothing once full.
import { growBaseline } from '../lib/baseline.js';
import { handler, limit } from '../lib/http.js';

export default handler('GET', async (req) => { await limit(req, 'baseline', 60); return growBaseline(); });
