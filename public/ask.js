// Asking a character something, typed or spoken. One small form that a story can put under the screen.
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>', SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 20.5 4l-5.6 16.5-3.6-6.4z M11.3 14.1 20 4.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
/** send gets { text } or { audio }. problem gets a sentence for the player when the microphone does not work. */
export function asker(k, hint, send, problem) {
  const form = document.createElement('form'); form.id = 'chf'; form.innerHTML = `<input id="chm" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="${hint}" aria-label="${hint}"><button type="button" id="chk" aria-label="${k.t('agTalk')}">${MIC}</button><button id="chs" aria-label="${k.t('sendWhy')}">${SEND}</button>`; k.pad.append(form);
  const input = form.querySelector('#chm'), mic = form.querySelector('#chk'); let busy = true, rec = null;
  form.onsubmit = (e) => { e.preventDefault(); const text = input.value.trim(); if (!text || busy || k.held()) return; input.value = ''; send({ text }); };
  mic.onclick = async () => {
    if (rec?.state === 'recording') return rec.stop(); if (busy) return; k.hush(); let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return problem('The microphone is blocked. Allow it for this site, or type instead.'); } const free = () => stream.getTracks().forEach((q) => q.stop()); if (!k.alive()) return free();
    const parts = []; rec = new MediaRecorder(stream); rec.ondataavailable = (e) => parts.push(e.data); const stop = setTimeout(() => rec.state === 'recording' && rec.stop(), 12000), watch = setInterval(() => { if (!k.alive() && rec.state === 'recording') rec.stop(); }, 300);
    rec.onstop = async () => { clearTimeout(stop); clearInterval(watch); free(); mic.classList.remove('on'); if (!k.alive()) return; try { send({ audio: await k.base64(await k.toWav(new Blob(parts, { type: rec.mimeType }))) }); } catch { problem('This recording could not be read. Try again, or type instead.'); } }; rec.start(); mic.classList.add('on');
  };
  return { form, input, lock(v) { busy = v; form.querySelectorAll('input,button').forEach((b) => { b.disabled = v; }); if (!v && matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true }); }, hide() { form.hidden = true; }, busy: () => busy };
}
