// Everything that makes a web page behave like an app on a phone: true screen size, rotation,
// no rubber-banding, screen kept awake, and recovery when the phone throws the graphics away.
const root = document.documentElement, S = [];
export const standalone = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches || matchMedia('(display-mode:fullscreen)').matches;
export const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const vp = { w: 0, h: 0 };
// A home-screen app on iPhone can report a height that is short by the status bar, on launch and after a
// rotation. The screen itself never lies, so when the two nearly agree the screen wins.
const measure = () => {
  let w = innerWidth, h = innerHeight; if (standalone && ios) { const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), land = matchMedia('(orientation:landscape)').matches, W = land ? b : a, H = land ? a : b; if (Math.abs(W - w) < 130 && Math.abs(H - h) < 130) { w = W; h = H; } }
  if (w === vp.w && h === vp.h) return false; vp.w = w; vp.h = h; root.style.setProperty('--W', w + 'px'); root.style.setProperty('--H', h + 'px'); return true;
};
const go = () => { if (measure()) for (const f of S) f(); if (scrollX || scrollY) scrollTo(0, 0); };
// iOS settles its size a few frames after it says it has rotated, so look again a few times
const settle = () => { go(); for (const t of [60, 160, 320, 600, 1000]) setTimeout(go, t); };
export const onResize = f => S.push(f);
addEventListener('resize', settle); addEventListener('orientationchange', settle); addEventListener('pageshow', settle); if (window.visualViewport) visualViewport.addEventListener('resize', settle); measure(); settle();
// only lists and panels may scroll; anywhere else a drag belongs to the game
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest || !e.target.closest('#sheet,#modal,input')) { if (e.cancelable) e.preventDefault(); } }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'selectstart']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());
// keep the screen on while a war is running
let want = false, lock = null; const take = async () => { try { if (want && !lock && !document.hidden && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch {} };
export const keepAwake = on => { want = on; if (on) take(); else if (lock) { lock.release().catch(() => {}); lock = null; } }; document.addEventListener('visibilitychange', () => { if (!document.hidden) { take(); settle(); } });
