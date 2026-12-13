/* Pioneer Loop SMOOTH — click feedback, FPS watchdog, adaptive quality.
   Loaded last. Everything here is transform/opacity (compositor) only. */
(function(){
'use strict';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- click animations: ripple + squash-spring on every control ---------- */
const PRESSABLE = 'button:not(:disabled), .opt, .stage, .navlinks a, #soundBtn';
if (!reduced) {
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest(PRESSABLE);
    if (!el) return;
    /* squash: WAAPI on independent `scale` so it never fights magnetic/tilt transforms */
    el.animate(
      [{ scale: '1' }, { scale: '.945', offset: .35 }, { scale: '1.02', offset: .72 }, { scale: '1' }],
      { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' }
    );
    /* ripple from the exact touch point (buttons/options only; they clip) */
    if (el.matches('button, .opt')) {
      const r = el.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2.2;
      const rip = document.createElement('span');
      rip.className = 'ripple';
      rip.style.width = rip.style.height = d + 'px';
      rip.style.left = (e.clientX - r.left) + 'px';
      rip.style.top = (e.clientY - r.top) + 'px';
      el.appendChild(rip);
      rip.animate(
        [{ transform: 'translate(-50%,-50%) scale(0)', opacity: .9 },
         { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }],
        { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' }
      ).onfinish = () => rip.remove();
    }
  }, { passive: true });

  /* keyboard activation gets the same squash */
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('button:not(:disabled)')) {
      e.target.animate(
        [{ scale: '1' }, { scale: '.95', offset: .4 }, { scale: '1' }],
        { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    }
  });
}

/* ---------- FPS watchdog: measure real frame times, degrade gracefully ----------
   If the device can't hold frame rate, shed paint cost in tiers instead of
   janking: lowfx (no grain/backdrop-blur/ambient loops) then minfx (no
   shader sky / 2D particle canvas). Recovers upward only once, after proof. */
const stats = { fps: 60, avgMs: 16.7, p95Ms: 16.7, longPct: 0, tier: 'full', frames: 0 };
window.__smoothStats = stats;
if (!reduced) {
  const deltas = new Float32Array(180);
  let di = 0, dn = 0, last = performance.now(), started = last, tier = 0, goodSince = 0;
  const applyTier = t => {
    tier = t;
    document.body.classList.toggle('lowfx', t >= 1);
    document.body.classList.toggle('minfx', t >= 2);
    stats.tier = ['full', 'lowfx', 'minfx'][t];
  };
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = now - last; last = now;
    if (dt <= 0 || dt > 2000 || document.hidden) return;   /* tab switch / hitch: ignore */
    deltas[di] = dt; di = (di + 1) % deltas.length; dn = Math.min(dn + 1, deltas.length);
    stats.frames++;
    if (dn < 8 || now - started < 1800) return;           /* warm-up: loader + entrances */
    const arr = [...deltas.slice(0, dn)].sort((a, b) => a - b);
    const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
    stats.avgMs = +avg.toFixed(2);
    stats.fps = +(1000 / avg).toFixed(1);
    stats.p95Ms = +arr[Math.floor(arr.length * .95)].toFixed(1);
    stats.longPct = +(arr.filter(x => x > 32).length / arr.length * 100).toFixed(1);
    if (stats.fps < 34 && tier < 2) { applyTier(2); dn = 0; di = 0; goodSince = 0; }
    else if (stats.fps < 48 && tier < 1) { applyTier(1); dn = 0; di = 0; goodSince = 0; }
    else if (stats.fps > 57 && tier > 0) {
      if (!goodSince) goodSince = now;
      else if (now - goodSince > 6000) { applyTier(tier - 1); dn = 0; di = 0; goodSince = 0; }
    } else goodSince = 0;
  })(last);
}

/* ---------- reveal cleanup: drop filter/will-change once landed ---------- */
document.addEventListener('transitionend', e => {
  const el = e.target;
  if (el.classList && (el.classList.contains('reveal') || el.classList.contains('reveal-l')) && el.classList.contains('in')) {
    el.style.filter = 'none';
    el.style.willChange = 'auto';
  }
}, { passive: true });

/* ---------- smooth anchor easing for nav (native smooth-scroll, offset-aware) ---------- */
document.querySelectorAll('.navlinks a').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
});
})();
