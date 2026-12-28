// The Agent Factory screens: choose an agent, make one, and talk to it. app.js passes in everything they share.
import { waiting } from '/sayit.js';
import { COLOURS, agentArt } from '/cast.js';
import { UI } from '/languages.js';
import { whileTyping } from '/react.js';

export const AGENTS = ['wish', 'guide', 'teacher', 'story', 'music', 'health', 'calendar', 'cook', 'practice'];
const COLOUR = { wish: 'fear', guide: 'confused', teacher: 'happy', story: 'angry', music: 'still', health: 'sad', calendar: 'happy', cook: 'confused', practice: 'still', own: 'still', team: 'happy' };
const LOOK = { wish: 'happy', guide: 'happy', teacher: 'happy', story: 'fear', music: 'happy', health: 'still', calendar: 'still', cook: 'happy', practice: 'angry', own: 'confused', team: 'happy' };
const STYLES = { warm: 'agWarm', bright: 'agBright', deep: 'agDeep' };
/** Agents that can work from a photo of a page: homework, a recipe, an invitation. */
const READS = ['teacher', 'story', 'calendar', 'cook', 'own'];
/** Agents that can also be called live. */
const CALLS = ['guide', 'teacher', 'story', 'cook', 'practice'];
const mood = (f) => (f === 'calm' ? 'still' : f);

/** Emergency numbers in a notice can be tapped to call. */
export const linkNumbers = (html) => html.replace(/\b(112|108|14416)/g, '<a href="tel:$1">$1</a>');

export function agentFactory(x) {
  const { $, $$, esc, t, two, show, nav, actor, paint, sound, player, box, session, fail } = x, main = $('#main');
  const saved = () => box.get('agents', []).filter((a) => a?.name && a?.job).slice(0, 6);
  const words = (k) => UI[x.ui()][k];
  const tile = (a) => `<button class="agent" data-agent="${a}" style="--tint:${COLOURS[COLOUR[a]]}">${agentArt(a, LOOK[a])}<span><b>${t('a_' + a)}</b><small>${t('q_' + a)}</small></span></button>`;

  /** The two big doors: a team that shares one task, and a live call. */
  const doors = () => `<div class="agents duo"><button class="agent crewdoor" data-team style="--tint:${COLOURS.happy}"><span class="flock" aria-hidden="true">${['cook', 'music', 'calendar'].map((a) => agentArt(a, 'happy')).join('')}</span><span><b>${t('tmT')}</b><small>${t('tmL')}</small></span></button><button class="agent" data-call style="--tint:${COLOURS.sad}">${agentArt('wish', 'happy')}<span><b>${t('clT')}</b><small>${t('clL')}</small></span></button></div>`;
  const open = () => { $$('[data-team]').forEach((b) => { b.onclick = () => talk('team'); }); $$('[data-call]').forEach((b) => { b.onclick = () => x.call(); }); };

  function gallery() {
    nav('agents'); x.view(gallery);
    show(`<div class="factory"><h1>${t('agTitle')}</h1><p class="lead">${t('agLead')}</p>${doors()}<div class="agents">
      ${AGENTS.map(tile).join('')}
      ${saved().map((a, i) => `<button class="agent" data-mine="${i}" style="--tint:${COLOURS.still}">${agentArt('own', 'happy')}<span><b>${esc(a.name)}</b><small>${esc(a.job)}</small></span></button>`).join('')}
      <button class="agent make" id="make"><b class="plus" aria-hidden="true">+</b><span><b>${t('a_own')}</b></span></button></div><p class="note">${t('agNote')}</p></div>`, false);
    $$('[data-agent]').forEach((b) => { b.onclick = () => talk(b.dataset.agent); });
    $$('[data-mine]').forEach((b) => { b.onclick = () => talk('own', saved()[b.dataset.mine]); });
    $('#make').onclick = make; open(); lean();
  }

  /** Cards lean towards the pointer on a laptop. */
  function lean() {
    if (x.calm() || !matchMedia('(hover: hover)').matches) return;
    $$('.agent').forEach((c) => { c.onpointermove = (e) => { const b = c.getBoundingClientRect(); c.style.setProperty('--ry', `${((e.clientX - b.x) / b.width - .5) * 16}deg`); c.style.setProperty('--rx', `${(.5 - (e.clientY - b.y) / b.height) * 14}deg`); }; c.onpointerleave = () => { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }; });
  }

  function make() {
    nav('agents'); x.view(make);
    show(`<button class="link back" id="back">← ${t('agAll')}</button><h1>${t('a_own')}</h1><form id="form"><label for="an">${t('agName')}</label><input class="field" id="an" maxlength="30" required autocomplete="off">
      <label for="aj">${t('agJob')}</label><textarea class="field" id="aj" maxlength="160" minlength="5" rows="3" required></textarea>
      ${['en', 'hi'].includes(x.ui()) ? `<p class="lab" id="sl">${t('agStyle')}</p><div class="pick three" role="group" aria-labelledby="sl">${Object.entries(STYLES).map(([k, w], i) => `<button type="button" data-style="${k}" aria-pressed="${!i}">${t(w)}</button>`).join('')}</div>` : ''}
      <button class="go">${t('agMake')}</button></form><p class="note">${t('agNote')}</p>`);
    actor.set('bulbul', 'confused', 'A bulbul bird wearing a star', 'own'); paint(null);
    let style = 'warm';
    $('#back').onclick = gallery;
    $$('[data-style]').forEach((b) => { b.onclick = () => { style = b.dataset.style; $$('[data-style]').forEach((o) => o.setAttribute('aria-pressed', o === b)); }; });
    $('#form').onsubmit = (e) => { e.preventDefault(); const own = { name: $('#an').value.trim(), job: $('#aj').value.trim(), style }; if (!own.name || own.job.length < 5) return; box.set('agents', [own, ...saved()].slice(0, 6)); talk('own', own); };
  }

  function talk(agent, own) {
    const team = agent === 'team', start = agent; if (team) agent = 'guide';
    nav('agents'); x.view(() => talk(start, own), 'talk');
    const title = own ? esc(own.name) : team ? t('tmT') : t('a_' + agent);
    show(`<button class="link back" id="back">← ${t('agAll')}</button><h2 class="who">${title}</h2><div id="log" aria-live="polite">${own ? `<p class="note">${esc(own.job)}</p>` : `${team ? `<p class="note">${t('tmL')}</p>` : ''}<button class="ask" id="ask">${t(team ? 'tmX' : 'q_' + agent)}</button>`}</div>
      <form id="say"><input id="msg" maxlength="300" autocomplete="off" placeholder="${t('agType')}" aria-label="${t('agType')}"><button type="button" id="mic" aria-label="${t('agTalk')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>${t('agTalk')}</span></button><button id="sendMsg">${t('sendWhy')}</button></form>${READS.includes(agent) ? `<label class="quiet photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h3.2L9 5h6l1.8 2.5H20A1.5 1.5 0 0 1 21.5 9v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13.3" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>${t('agPhoto')}<input type="file" id="photo" accept="image/*"></label><p class="note small">${t('agCare')}</p>` : ''}
      ${!own && !team && CALLS.includes(agent) ? `<button class="quiet" id="ring">${t('clN')}</button>` : ''}<p class="note small">${t('agNote')}</p>${own ? `<button class="quiet" id="pass">${t('agLink')}</button>${saved().some((a) => a.name === own.name && a.job === own.job) ? `<button class="link" id="drop">${t('agRemove')}</button>` : ''}` : ''}`);
    document.body.classList.add('talking');
    const here = screen(), log = $('#log'), past = [], rest = mood(LOOK[agent] === 'angry' ? 'calm' : LOOK[agent]);
    const wear = (f, label = '', who = agent) => actor.set('bulbul', f, label || `The ${who} agent`, who);
    wear(rest); paint(COLOUR[agent] === 'still' ? null : COLOUR[agent]);
    let busy = false, asked = false, turn = 0, page = '';
    const add = (cls, html) => { const d = document.createElement('div'); d.className = 'line ' + cls; d.innerHTML = html; log.append(d); d.scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' }); return d; }, seen = (d) => { if (d.isConnected) d.scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' }); };
    let queued = ''; const lock = (on) => { busy = on; $('#mic').disabled = on; $('#say').classList.toggle('busy', on); if (!on && queued) { const text = queued; queued = ''; setTimeout(() => here === screen() && send({ text }), 0); } if ($('#photo')) $('#photo').disabled = on; };

    async function send(what) {
      if (team) return together(what.text); if (busy) return; const mine = ++turn; lock(true); sound.stop(); $('.msg')?.remove(); $('#ask')?.remove();
      const me = add('me', what.text ? esc(what.text) : '…'), it = add('it', `<p class="wait">${t('agThink')}</p>`); waiting($('.wait', it), words('agThink'), words('wtL')); wear('confused');
      try {
        const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
        const r = await x.api('agent', { do: 'talk', session, agent, own, lang: x.lang(), past, now, page, ...what });
        if (here !== screen()) return;
        me.textContent = r.heard;
        if (r.notice) { it.className = 'line it care'; it.innerHTML = `<p>${linkNumbers(two('n_' + r.notice))}</p>`; wear('still'); lock(false); return; }
        past.push({ me: true, text: r.heard }, { me: false, text: r.say }); if (past.length > 6) past.splice(0, 2);
        it.innerHTML = `<p>${esc(r.say)}</p>${r.checked ? `<p class="seal">✓ ${t('agCheck')}</p>` : ''}<p class="wait">${t('agVoice')}</p>`; wear(mood(r.feeling)); if (r.feeling !== 'calm') paint(r.feeling);
        if (r.action) extra(it, r.action);
        seen(it); lock(false); voice(it, r, mine);
      } catch (e) { if (here !== screen()) return; it.remove(); if (what.text) $('#msg').value = what.text; me.remove(); wear(rest); lock(false); fail(e); }
    }
    /** The Agent Team: one plan, then each agent does its part in turn. The next one thinks while this one speaks. */
    async function together(task) {
      if (busy) return; const mine = ++turn, gone = () => here !== screen(); lock(true); sound.stop(); $('.msg')?.remove(); $('#ask')?.remove(); add('me', esc(task));
      const it = add('it', `<p class="wait">${t('tmW')}</p>`); agent = 'guide'; wear('confused'); let p; const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
      const stop = (e) => { if (gone()) return; lock(false); agent = 'guide'; wear(rest); if (e) fail(e); };
      try { p = await x.api('agent', { do: 'team', session, text: task, now, lang: x.lang() }); } catch (e) { if (!gone()) { it.remove(); $('#msg').value = task; } return stop(e); }
      if (gone()) return; if (p.notice) { it.className = 'line it care'; it.innerHTML = `<p>${linkNumbers(two('n_' + p.notice))}</p>`; return stop(); }
      it.className = 'line it crew'; it.innerHTML = `<b>${esc(p.title)}</b><ul>${p.team.map((m, i) => `<li data-m="${i}">${agentArt(m.agent, 'happy')}<small>${t('a_' + m.agent)}</small></li>`).join('')}</ul>`;
      const before = [], said = [];
      const ask = (m) => m && x.api('agent', { do: 'talk', session, agent: m.agent, lang: x.lang(), past: before.slice(-6), now, team: true, text: m.part }).catch((e) => ({ failed: e }));
      let next = ask(p.team[0]);
      for (const [i, m] of p.team.entries()) {
        $$('[data-m]', it).forEach((l) => l.classList.toggle('now', Number(l.dataset.m) === i)); agent = m.agent; wear('confused');
        const r = await next; if (gone()) return; const name = words('a_' + m.agent);
        if (r.failed || r.notice) { add('it', `<b>${esc(name)}</b><p>${r.failed ? esc(r.failed.message) : linkNumbers(two('n_' + r.notice))}</p>`); next = ask(p.team[i + 1]); continue; }
        before.push({ me: true, text: m.part }, { me: false, text: r.say }); said.push([name, r]); next = ask(p.team[i + 1]);
        const l = add('it', `<b>${esc(name)}</b><p>${esc(r.say)}</p>${r.checked ? `<p class="seal">✓ ${t('agCheck')}</p>` : ''}<p class="wait">${t('agVoice')}</p>`); wear(mood(r.feeling)); if (r.feeling !== 'calm') paint(r.feeling); if (r.action) extra(l, r.action);
        await voice(l, r, mine); if (gone()) return; $$('[data-m]', it)[i].classList.add('did');
        while (sound.button && l.contains(sound.button)) { await new Promise((ok) => setTimeout(ok, 200)); if (gone()) return; }
      }
      $$('[data-m]', it).forEach((l) => l.classList.remove('now')); stop(); if (!said.length) return; wear('happy'); x.burst(COLOURS.happy);
      const d = add('it end', `<button class="go">${t('tmS')}</button>`); $('.go', d).onclick = () => x.share([p.title, ...said.map(([n, r]) => `${n}: ${r.say}${r.action?.items ? '\n' + r.action.items.map((o) => `- ${o}`).join('\n') : ''}`)].join('\n\n'), `${location.origin}/#team`);
    }
    /** The words come first. The expressive voice can take a while, so it follows when it is ready. */
    async function voice(it, r, mine) {
      const wait = $('.wait', it), who = agent, stop = waiting(wait, words('agVoice'), words('wtL'));
      try {
        const v = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'voice', session, id: r.id }) });
        if (!v.ok) throw new Error((await v.json().catch(() => ({}))).error || 'The voice could not be made. The words are still here.');
        const buf = await v.arrayBuffer(); if (here !== screen()) return;
        wait.outerHTML = `<button class="play" aria-label="${t('again')}"><b></b><span class="bars" aria-hidden="true"></span></button>`;
        const start = player($('.play', it), { url: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })), env: x.envelope(buf) }, () => wear(mood(r.feeling), `The ${who} agent, sounding ${r.feeling}`, who));
        if (mine === turn && (team || (!busy && !$('#msg').value)) && !recording()) start();
        if (actor.stage && window.MediaRecorder) film(it, r, buf, who);
        if (!asked && !team) { asked = true; rate(it, r.id); } else seen(it);
      } catch (e) { stop(); if (here === screen()) wait.textContent = e.message; }
    }
    /** Turns a reply into a short, tall video of the 3D bulbul saying it. It is made on the visitor's own phone. */
    function film(it, r, buf, agent) {
      const d = document.createElement('div'); d.className = 'film'; d.innerHTML = `<button class="quiet">${t('agVideo')}</button>`; it.append(d);
      $('button', d).onclick = async () => {
        sound.stop(); d.innerHTML = `<p role="status">${t('agFilm')}</p><progress max="1" value="0"></progress>`;
        try {
          const { makeClip } = await import('/film.js'); actor.filming = true;
          const file = await makeClip({ wav: buf, env: x.envelope(buf), text: r.say, agent, feeling: mood(r.feeling), title: own ? own.name : words('a_' + agent), colour: COLOURS[r.feeling === 'calm' ? COLOUR[agent] : r.feeling], on: (v) => { const b = $('progress', d); if (b) b.value = v; }, stop: () => here !== screen() });
          if (here !== screen()) return; const url = URL.createObjectURL(file);
          d.innerHTML = `<video controls playsinline src="${url}"></video><button class="go">${t('share')}</button><a class="quiet" download="${file.name}" href="${url}">${t('agSave')}</a>`;
          $('.go', d).onclick = () => (navigator.canShare?.({ files: [file] }) ? x.share('Bulbul vs Bharat', location.origin, file) : $('a', d).click()); d.scrollIntoView({ block: 'nearest' });
        } catch (e) { if (here === screen()) d.innerHTML = `<p role="status">${esc(e.message)}</p>`; } finally { actor.filming = false; }
      };
    }
    function rate(it, id) {
      const d = document.createElement('div'); d.className = 'fit';
      d.innerHTML = `<b>${two('agFit')}</b><div class="pick three" role="group">${['yes', 'partly', 'no'].map((k) => `<button data-fit="${k}">${t(k)}</button>`).join('')}</div>`; it.append(d);
      $$('[data-fit]', d).forEach((b) => { b.onclick = async () => { $$('button', d).forEach((o) => { o.disabled = true; }); try { await x.api('agent', { do: 'rate', session, id, fit: b.dataset.fit }); d.innerHTML = `<p role="status">${t('thanks')}</p>`; } catch (e) { d.innerHTML = `<p role="status">${esc(e.message)}</p>`; } }; });
      d.scrollIntoView({ block: 'nearest', behavior: x.calm() ? 'auto' : 'smooth' });
    }
    function extra(it, a) {
      const d = document.createElement('div'); d.className = 'extra'; it.insertBefore(d, $('.wait', it));
      if (a.kind === 'quiz') {
        d.innerHTML = `<b>${esc(a.question)}</b>${a.options.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join('')}`;
        $$('[data-o]', d).forEach((b) => { b.onclick = () => { const ok = Number(b.dataset.o) === a.answer; $$('[data-o]', d).forEach((o, i) => { o.disabled = true; if (i === a.answer) { o.classList.add('yes'); o.append(' ✓'); } }); if (!ok) { b.classList.add('no'); b.append(' ✗'); } wear(ok ? 'happy' : 'sad'); if (ok) x.burst(COLOURS.happy); }; });
      } else if (a.kind === 'list') d.innerHTML = `<b>${esc(a.title)}</b>${a.items.map((i) => `<label class="tick"><input type="checkbox"><span>${esc(i)}</span></label>`).join('')}`;
      else if (a.kind === 'tune') {
        d.innerHTML = `<div class="notes" aria-hidden="true">${a.notes.map((n, i) => `<i style="--h:${a.steps[i]}">${n.replace('+', '’')}</i>`).join('')}</div><button class="quiet">♪ ${t('agTune')}</button>`;
        $('.quiet', d).onclick = () => { sound.stop(); wear('happy'); tune(a.steps, $$('.notes i', d), actor, () => here === screen()); };
      } else if (a.kind === 'event') {
        const at = new Date(`${a.date}T${a.time}`);
        d.innerHTML = `<b>${esc(a.title)}</b><p>${esc(at.toLocaleString(x.locale(), { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }))}</p><button class="quiet">${t('agCal')}</button>`;
        $('.quiet', d).onclick = () => saveEvent(a, at);
      } else if (a.kind === 'go') {
        const [label, act] = { play: ['play', x.play], record: ['recordToo', x.record], results: ['navResults', x.results], language: ['lang', x.pickLang] }[a.place];
        d.innerHTML = `<button class="quiet">${t(label)}</button>`; $('button', d).onclick = act;
      }
    }

    // A photo of a page. It is made small on the phone first, and the words that were read stay on this screen.
    if ($('#photo')) $('#photo').onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = ''; if (!file || busy) return; $('.msg')?.remove(); sound.stop(); lock(true); wear('confused');
      const d = add('me page', `<p>${t('agRead')}</p>`);
      try {
        const r = await x.api('agent', { do: 'page', session, lang: x.lang(), image: await smallPhoto(file) }); if (here !== screen()) return;
        page = r.text; $$('.line.page').forEach((o) => o !== d && o.remove()); $('#ask')?.remove();
        d.innerHTML = `<p><b>${t('agPage')}</b></p><p class="read">${esc(page.slice(0, 160))}${page.length > 160 ? '…' : ''}</p><button class="link">${t('agOff')}</button>`; $('button', d).onclick = () => { page = ''; d.remove(); };
        wear('happy'); lock(false); $('#msg').focus({ preventScroll: true });
      } catch (err) { if (here !== screen()) return; d.remove(); wear(rest); lock(false); fail(err); }
    };

    // The microphone: tap to speak, tap again to stop.
    let rec = null; const recording = () => rec?.state === 'recording', mic = $('#mic');
    mic.onclick = async () => {
      if (recording()) return rec.stop();
      if (busy) return; sound.stop(); $('.msg')?.remove(); let stream, timer;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return fail(new Error('The microphone is blocked. Allow it for this site, or type instead.')); }
      const free = () => stream.getTracks().forEach((k) => k.stop()); if (here !== screen()) return free();
      const parts = [], label = (k, on) => { mic.classList.toggle('on', on); $('span', mic).innerHTML = t(k); mic.setAttribute('aria-label', words(k)); };
      rec = new MediaRecorder(stream); rec.ondataavailable = (e) => parts.push(e.data);
      const watch = setInterval(() => { if (here !== screen() && recording()) rec.stop(); }, 300);
      rec.onstop = async () => { clearTimeout(timer); clearInterval(watch); free(); if (here !== screen()) return; label('agTalk', false); try { send({ audio: await x.base64(await x.toWav(new Blob(parts, { type: rec.mimeType }))) }); } catch { fail(new Error('This recording could not be read. Try again, or type instead.')); } };
      rec.start(); label('agStop', true); timer = setTimeout(() => recording() && rec.stop(), 12000);
    };
    $('#say').onsubmit = (e) => { e.preventDefault(); const text = $('#msg').value.trim(); if (!text) return; $('#msg').value = ''; if (busy) { if (!team) queued = text; else $('#msg').value = text; return; } send({ text }); };
    // The bulbul stops talking and reacts as soon as someone types.
    whileTyping($('#msg'), (m) => { if (!busy) wear(m ? mood(m) : rest); });
    $('#msg').addEventListener('input', () => sound.stop());
    if ($('#ask')) $('#ask').onclick = () => send({ text: words(team ? 'tmX' : 'q_' + agent) });
    if (team) { $('#mic').hidden = true; $('#say').classList.add('typed'); } if ($('#ring')) $('#ring').onclick = () => x.call(agent);
    $('#back').onclick = gallery;
    if (own) $('#pass').onclick = () => x.share(`${own.name}: ${own.job}`, `${location.origin}/#agent=${pack(own)}`);
    if ($('#drop')) $('#drop').onclick = () => { box.set('agents', saved().filter((a) => a.name !== own.name || a.job !== own.job)); gallery(); };
  }
  const screen = () => x.screen();
  /** Swaps the flat pictures for the 3D ones when they are ready. */
  const repaint = () => $$('.flock').forEach((f) => { f.innerHTML = ['cook', 'music', 'calendar'].map((a) => agentArt(a, 'happy')).join(''); }); $$('.agent[data-call] > svg').forEach((s) => { s.outerHTML = agentArt('wish', 'happy'); }); $$('.agent:not([data-open]):not([data-call]) > svg').forEach((s) => { const b = s.parentElement; s.outerHTML = agentArt(b.dataset.agent || 'own', 'happy'); });
  const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([o.name, o.job, o.style])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  /** Opens an agent that a friend made. Everything about it is in the link, and nothing is stored on the server. */
  function fromLink(hash) {
    if (!hash.startsWith('#agent=')) return null;
    try { const [name, job, style] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(7).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); if (typeof name === 'string' && name.trim() && typeof job === 'string' && job.trim().length > 4) return () => talk('own', { name: name.slice(0, 30), job: job.slice(0, 160), style: STYLES[style] ? style : 'warm' }); } catch { /* a broken link opens the list */ }
    return gallery;
  }
  return { gallery, talk, doors, open, repaint, fromLink, strip: (n) => AGENTS.slice(0, n).map(tile).join('') };
}

/** Plays a small tune on the visitor's own phone, one plucked note at a time. */
let tuneBox = null; /** A tune is planned ahead, so leaving the screen has to stop it. */
export function stopTune() { tuneBox?.close().catch(() => {}); tuneBox = null; }
function tune(steps, marks, actor, still) {
  stopTune();
  const C = window.AudioContext || window.webkitAudioContext, c = new C(), gap = 0.36; let loud = 0; tuneBox = c;
  steps.forEach((s, i) => {
    const at = c.currentTime + 0.05 + i * gap, f = 261.63 * 2 ** (s / 12), g = c.createGain(); g.connect(c.destination);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.32, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.85);
    for (const [k, v] of [[1, 1], [2, 0.35], [3, 0.12]]) { const o = c.createOscillator(), w = c.createGain(); o.frequency.value = f * k; w.gain.value = v; o.connect(w); w.connect(g); o.start(at); o.stop(at + 0.9); }
    setTimeout(() => { if (tuneBox !== c) return; marks.forEach((m, j) => m.classList.toggle('now', j === i)); loud = 1; }, 50 + i * gap * 1000);
  });
  actor.level = () => (loud *= 0.94);
  setTimeout(() => { c.close(); marks.forEach((m) => m.classList.remove('now')); if (still()) actor.level = () => 0; }, steps.length * gap * 1000 + 900);
}

/** A standard calendar file, made on the visitor's own phone. Nothing is sent anywhere. */
export function calendarFile(e, now = new Date()) {
  const p = (n) => String(n).padStart(2, '0'), start = new Date(`${e.date}T${e.time}:00Z`), end = new Date(start.getTime() + e.minutes * 6e4);
  const f = (d) => `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bulbul vs Bharat//Agent Factory//EN', 'BEGIN:VEVENT', `UID:${now.getTime()}@bulbul-vs-bharat`, `DTSTAMP:${f(now)}Z`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`, `SUMMARY:${e.title.replace(/([\\,;])/g, '\\$1')}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
function saveEvent(e) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([calendarFile(e)], { type: 'text/calendar' })); a.download = 'event.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}

/** Shrinks a photo on the visitor's own phone, so that it uploads quickly and carries no location. */
async function smallPhoto(file) {
  let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('This photo could not be opened. Try a JPG or PNG photo.'); }
  const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.85, 0.65, 0.45]) { const s = c.toDataURL('image/jpeg', q).split(',')[1]; if (s.length < 2.9e6) return s; }
  throw new Error('This photo is too large. Try again a little further away.');
}
