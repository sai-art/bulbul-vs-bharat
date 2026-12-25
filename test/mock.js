// A stand-in for Sarvam so the tests cost nothing. It never runs on the live site.
import { writeWav } from '../lib/wav.js';
export const tone = (seconds = 1.2, hz = 220, level = 0.4) => writeWav(Float32Array.from({ length: 16000 * seconds }, (_, i) => Math.sin((i * hz * 6.283) / 16000) * level));
export const calls = [];
export const mock = { transcript: null, noul: 0.95, report: 'Listeners felt anger more often than luck would explain.', guard: { ok: 1 }, reply: { say: 'Plants make food from sunlight.', feeling: 'happy' }, probabilities: { unclear: 0.7, happy: 0.1, sad: 0.05, angry: 0.05, fear: 0.05, confused: 0.05 } };
export function installMock() {
  Object.assign(process.env, { SARVAM_API_KEY: 'test', TTS_MODEL: 'test-model', ADMIN_CODE: 'test-admin-code' });
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith('https://api.sarvam.ai')) return real(url, init);
    const path = new URL(url).pathname, body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    calls.push({ path, body, headers: init.headers });
    const ok = (o) => new Response(JSON.stringify(o), { status: 200 });
    if (path === '/text-to-speech') return ok({ audios: [tone(1.2, 180 + 60 * (body.text.charCodeAt(1) % 5)).toString('base64')] });
    if (path === '/translate') return ok({ translated_text: `[${body.target_language_code}] ${body.input}` });
    if (path === '/v2/chat/completions') return ok({ choices: [{ message: { content: mock.report } }] });
    if (path === '/v1/chat/completions') return ok({ choices: [{ message: { content: typeof mock.reply === 'string' ? mock.reply : JSON.stringify(mock.reply) } }] });
    if (path === '/speech-to-text') return ok({ transcript: mock.transcript ?? 'mock words' });
    if (body.questions.kind) return ok({ answers: { kind: { probabilities: mock.guard } } });
    return ok({ answers: body.questions.same ? { same: { noul: mock.noul } } : { emotion: { choice: 'unclear', probabilities: mock.probabilities } } });
  };
}
