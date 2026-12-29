// A stand-in for Sarvam so the tests cost nothing. It never runs on the live site.
import { writeWav } from '../lib/wav.js';
export const tone = (seconds = 1.2, hz = 220, level = 0.4) => writeWav(Float32Array.from({ length: 16000 * seconds }, (_, i) => Math.sin((i * hz * 6.283) / 16000) * level));
export const calls = [];
export const mock = { transcript: null, noul: 0.95, report: 'Listeners felt anger more often than luck would explain.', guard: { ok: 1 }, check: ['{"ok":true,"problem":""}'], page: '<table><tr><td>Rice</td><td>2 cups</td></tr></table>', jobs: 0, reply: { say: 'Plants make food from sunlight.', feeling: 'happy' }, probabilities: { unclear: 0.7, happy: 0.1, sad: 0.05, angry: 0.05, fear: 0.05, confused: 0.05 } };
export function installMock() {
  Object.assign(process.env, { SARVAM_API_KEY: 'test', VOICE_AGENTS_KEY: 'test-calls', TTS_MODEL: 'test-model', ADMIN_CODE: 'test-admin-code' });
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url) === 'https://store.test/up') { calls.push({ path: 'upload', headers: init.headers }); return new Response('', { status: 201 }); }
    if (String(url).startsWith('https://store.test/')) return new Response(tone(2), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
    if (String(url).startsWith('https://apps.sarvam.ai/api/app-runtime/')) { calls.push({ path: 'call', headers: init.headers }); if (mock.noCalls) return new Response('{}', { status: 401 }); return new Response(JSON.stringify({ url: `${process.env.MOCK_PHONE || 'wss://calls.test'}/live?token=1`, reference_id: 'ref1' }), { status: 200 }); }
    if (String(url).startsWith('https://chat.sarvamclaw.sarvam.ai')) {
      const path = new URL(url).pathname, body = init.body && JSON.parse(init.body), ok = (o, status = 200) => new Response(JSON.stringify(o), { status }); calls.push({ path: 'managed ' + init.method + ' ' + path, body, headers: init.headers });
      if (path === '/v2/agents') return ok({ id: 'ag1' }); if (path === '/v1/conversations') return ok({ id: 'co1' }); if (path === '/v1/responses') { mock.looks = 0; return ok({ responseId: 're1' }, 202); }
      if (path.endsWith('/status')) return ok({ id: 're1', status: mock.managed?.status || (mock.looks++ ? 'completed' : 'in_progress') }); if (path === '/v1/conversations/co1/responses/re1') return ok(mock.managed?.turn || { structuredOutput: { questions: [1, 2, 3].map((n) => ({ text: `Sample question ${n}?`, options: ['One', 'Two', 'Three', 'Four'], answer: 0, why: 'Sample.', source_title: 'Sample page', source_url: `https://example.org/${n}` })) }, output: [{ parts: [{ type: 'dynamic-tool', output: 'https://example.org/1 https://example.org/2' }] }] }); return ok({});
    }
    if (!String(url).startsWith('https://api.sarvam.ai')) return real(url, init);
    const path = new URL(url).pathname, body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    calls.push({ path, body, headers: init.headers });
    const ok = (o) => new Response(JSON.stringify(o), { status: 200 });
    if (path === '/text-to-speech') return ok({ audios: [tone(1.2, 180 + 60 * (body.text.charCodeAt(1) % 5)).toString('base64')] });
    if (path === '/translate' && mock.moved) return ok({ translated_text: mock.moved(body) });
    if (path === '/translate') return ok({ translated_text: `[${body.target_language_code}] ${body.input}` });
    if (path === '/v2/chat/completions' && body.model === 'gemma4') return ok({ choices: [{ message: { content: mock.check.length > 1 ? mock.check.shift() : mock.check[0] } }] });
    if (path === '/v2/dictate') { if (mock.noDictate) return new Response('{}', { status: 500 }); return ok({ text: mock.transcript ?? 'mock words' }); }
    if (path === '/doc-ai/v1/job/parse') return ok({ job_id: 'j1', status: 'pending' });
    if (path === '/doc-ai/v1/job/j1/status') return ok({ status: mock.jobs++ ? 'completed' : 'running' });
    if (path === '/doc-ai/v1/job/j1/results') return ok({ documents: [{ pages: [{ blocks: [{ reading_order: 2, text: 'Boil for ten minutes.' }, { reading_order: 1, text: mock.page }] }] }] });
    if (path === '/dubbing/jobs') return ok({ data: { job_id: 'd1', upload_url: 'https://store.test/up' } });
    if (path === '/dubbing/jobs/d1/start') return ok({ status: 'success' });
    if (path === '/dubbing/jobs/d1/live-status') return ok({ data: { status: 'completed', progress: 100 } });
    if (path === '/dubbing/jobs/d1/export-status') return ok({ data: { exports: ['te', 'hi', 'or'].map((l) => ({ target_language: l + '-IN', export_type: 'audio', status: 'completed', is_stale: false, download_url: 'https://store.test/' + l })) } });
    if (path === '/v2/chat/completions') return ok({ choices: [{ message: { content: mock.report } }] });
    if (path === '/v1/chat/completions' && body.messages[0].content.startsWith('You lead') && !mock.reply.team) return ok({ choices: [{ message: { content: JSON.stringify({ title: 'New Year party', team: [{ agent: 'cook', part: 'Suggest a menu for 8 people.' }, { agent: 'calendar', part: 'Make an event for 31 December at 8 pm.' }, { agent: 'music', part: 'Write a happy tune.' }] }) } }] });
    if (path === '/v1/chat/completions') return ok({ choices: [{ message: { content: typeof mock.reply === 'string' ? mock.reply : JSON.stringify(mock.reply) } }] });
    if (path === '/speech-to-text') return ok({ transcript: mock.transcript ?? 'mock words' });
    if (body.questions.kind) return ok({ answers: { kind: { probabilities: mock.guard } } });
    return ok({ answers: body.questions.same ? { same: { noul: mock.noul } } : { emotion: { choice: 'unclear', probabilities: mock.probabilities } } });
  };
}
