// Live calls with Sarvam Voice Agents, in the browser and without a phone number. app.js passes in what the screens share.
import { COLOURS, face } from '/cast.js';
import { FEELINGS, UI } from '/languages.js';

const LONGEST = 120; // seconds. Sarvam also ends every call after 2 minutes.

export function live(x) {
  const { $, $$, esc, t, two, show, api, actor, paint, sound, session, fail, burst, share, feel, feel2, picker, NAMES } = x;
  const words = (k) => UI[x.ui()][k]; let line = null;
  const hang = () => { const c = line; line = null; actor.level = () => 0; c?.stop().catch(() => { /* it had already ended */ }); };

  /** `agent` is one of our agents for a plain live talk. Without it, the bulbul hides a mood. */
  function call(agent = '') {
    if (typeof agent !== 'string') agent = '';
    hang(); sound.stop(); x.nav('agents'); x.view(() => call(agent), 'call');
    show(`<h1>${agent ? t('a_' + agent) : t('clT')}</h1><p class="lead">${agent ? t('clN') : t('clL')}</p><label class="check"><input type="checkbox" id="adult"><span>${two('adult')}</span></label><button class="go" id="ring" disabled>${t('clB')}</button><p class="note">${t('clR')}</p>${picker()}`);
    actor.set('bulbul', agent ? 'happy' : 'still', 'A bulbul bird, waiting for your call', agent); paint(agent ? 'happy' : null);
    $('#lang').value = x.lang(); $('#lang').onchange = (e) => { x.setLang(e.target.value); call(agent); };
    $('#adult').onchange = (e) => { $('#ring').disabled = !e.target.checked; }; $('#ring').onclick = () => dial(agent);
  }

  async function dial(agent) {
    const btn = $('#ring'), at = x.screen(); btn.disabled = true; btn.innerHTML = t('clC'); $('.msg')?.remove(); let r, sdk;
    const sorry = (e) => { if (at !== x.screen()) return; btn.disabled = false; btn.innerHTML = t('clB'); fail(e); };
    // The microphone comes first, so that a blocked one does not use up a free call.
    try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((k) => k.stop()); } catch { return sorry(new Error('The microphone is blocked. Allow it for this site. If you came from Instagram or WhatsApp, open this page in Chrome or Safari.')); }
    try { sdk = await import('/vendor/voice-agents.js'); if (at !== x.screen()) return; r = await api('agent', { do: 'call', session, lang: x.lang(), agent, adult: true }); } catch (e) { return sorry(e); }
    if (at !== x.screen()) return;

    show(`<p class="onair" role="status"><i aria-hidden="true"></i><span id="state">${t('clC')}</span><b id="clock">2:00</b></p><p class="caption" id="said" aria-live="off"></p>
      ${agent ? '' : `<h2 class="q">${two('feelQ')}</h2><div class="faces" role="group">${FEELINGS.map((e) => `<button data-e="${e}">${face(e)}${feel2(e)}</button>`).join('')}</div>`}<button class="go red" id="end">${t('clE')}</button>`);
    actor.set('bulbul', agent ? 'happy' : 'still', 'A bulbul bird on a call', agent); const here = x.screen(); let loud = 0, over = false, clock = 0;
    actor.level = () => { loud *= .9; return loud; };
    const c = new sdk.ConversationAgent({
      baseUrl: `${location.origin}/`, audioInterface: new sdk.BrowserAudioInterface(16000),
      config: { org_id: 'server', workspace_id: 'server', app_id: 'server', user_identifier: session.slice(0, 12), user_identifier_type: 'custom', interaction_type: 'call', input_sample_rate: 16000, output_sample_rate: 16000, agent_variables: r.vars, initial_language_name: r.language, initial_bot_message: words(agent ? 'clG' : 'clH') },
      audioLevelCallback: ({ direction, rms }) => { if (direction === 'output') loud = Math.min(1, Math.max(loud, rms * 5)); },
      transcriptCallback: async (m) => { if (here === x.screen() && m.role === 'bot' && m.content) $('#said').textContent = String(m.content).slice(0, 300); },
      endCallback: async () => done()
    });
    // Our server already has the single-use address, so the key is never needed here.
    c.agent.getSignedUrl = async function address() { return { signedUrl: this.modifySignedUrlString(this.addUserIdentifierParamsToString(r.url)), referenceId: r.reference }; };
    line = c;
    const done = () => {
      if (over) return; over = true; clearInterval(clock); if (line === c) hang(); if (here !== x.screen()) return;
      $('.onair').classList.add('off'); $('#state').innerHTML = t('clZ'); $('#end').outerHTML = `<button class="quiet" id="again">${t('clM')}</button>`; $('#again').onclick = () => call(agent);
    };
    $('#end').onclick = done;
    $$('[data-e]').forEach((b) => { b.onclick = async () => {
      done(); $('.msg')?.remove(); $$('[data-e]').forEach((o) => { o.disabled = true; });
      try { const v = await api('agent', { do: 'mood', session, id: r.id, guess: b.dataset.e }); if (here === x.screen()) reveal(v, b.dataset.e); } catch (e) { if (here !== x.screen()) return; fail(e); $$('[data-e]').forEach((o) => { o.disabled = false; }); }
    }; });
    try {
      await c.start(); if (!(await c.waitForConnect(12))) throw new Error('late');
      if (over || here !== x.screen()) return hang();
      const from = Date.now(); $('.onair').classList.add('live'); $('#state').innerHTML = t('clS');
      clock = setInterval(() => { const left = LONGEST - Math.floor((Date.now() - from) / 1000); if (here !== x.screen()) { clearInterval(clock); if (line === c) hang(); return; } if (left <= 0) return done(); $('#clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; }, 500);
    } catch (e) { console.error(e); if (line === c) hang(); if (here === x.screen() && !over) { over = true; call(agent); fail(new Error('The call could not connect. Try again in a minute.')); } }
  }

  function reveal(v, guess) {
    show(`<h1>${feel(v.mood)}</h1><ul class="answer"><li class="${v.right ? 'yes' : 'no'}">${face(v.mood)}<span><small>${t('clA')}</small><b>${feel(v.mood)}</b>${v.right ? '' : `<small>${t('you')}: ${feel(guess)}</small>`}</span><i aria-hidden="true">${v.right ? '✓' : '✗'}</i></li></ul>
      ${v.all.n >= 5 ? `<p class="note">${t('others')}: ${v.all.right} / ${v.all.n}</p>` : ''}<button class="go" id="again">${t('clM')}</button><button class="quiet" id="tell">${t('share')}</button>`);
    actor.set('bulbul', v.mood, `A bulbul bird looking ${NAMES[v.mood].toLowerCase()}`); paint(v.mood); if (v.right) burst(COLOURS[v.mood]); $('#main').focus({ preventScroll: true });
    $('#again').onclick = () => call(); $('#tell').onclick = () => share(`${words('clT')}. ${words('clL')}`, `${location.origin}/#call`);
  }
  addEventListener('pagehide', hang);
  return { call, hang };
}
