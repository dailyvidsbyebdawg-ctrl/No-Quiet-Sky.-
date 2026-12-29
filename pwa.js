// Offline play and updates. A new version downloads quietly and waits until you say so.
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === '127.0.0.1') addEventListener('load', async () => {
  try {
    const b = document.getElementById('upd'), r = await navigator.serviceWorker.register('sw.js'); let asked = false;
    const ready = w => { b.hidden = false; b.onclick = () => { asked = true; b.textContent = 'Updating'; w.postMessage('go'); }; };
    if (r.waiting && navigator.serviceWorker.controller) ready(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); }); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  } catch {}
});
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
