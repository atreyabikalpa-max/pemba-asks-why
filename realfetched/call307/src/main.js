// Boot: fonts → script + timing → 3D engine + sets → captions → shots. draw(t) renders film time t (pure function of t):
// the shot renders its 3D frame into the hidden WebGL canvas, which is copied onto the 2D canvas, then the 2D layer
// (labels, counters) and the captions go on top. window.OP is the API tools/capture.mjs drives.
import { W, H, setCtx, ctx, clamp } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { makeEngine, RES, AA, JIT } from './core/engine.js';
import { buildShots } from './shots.js';
import { WAIT } from './core/everest.js';

const cv = document.getElementById('cv'), GL = document.getElementById('gl');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false }); const _q = new URLSearchParams(location.search), SUB = +(_q.get('sub') || 1), SHUT = +(_q.get('shut') || 0.0085); const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, acc = mk(), actx = acc.getContext('2d', { alpha: false }), dctx = mk().getContext('2d');

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  // film-like exposure: several sub-frames spread over a half-open shutter, each nudged by part of a pixel
  const main = ctx, n = SUB > 1 && sh.id === 'B2' ? 10 : SUB, J = [[0.125, 0.375], [-0.375, -0.125], [0.375, -0.375], [-0.125, 0.125], [0.3, 0.1], [-0.2, 0.4]];
  for (let k = 0; k < n; k++) { const last = k === n - 1, tk = n > 1 ? Math.max(sh.at, Math.min(end - 1e-4, t + (k / n - 0.5) * SHUT)) : t; JIT.x = n > 1 ? J[k % 6][0] : 0; JIT.y = n > 1 ? J[k % 6][1] : 0;
    const blit = () => { actx.globalAlpha = 1 / (k + 1); actx.drawImage(GL, 0, 0, W, H); if (last) ctx.drawImage(acc, 0, 0); }; if (!last) setCtx(dctx); ctx.save(); sh.draw(tk - sh.at, d, last ? t : tk, blit); ctx.restore(); if (!last) setCtx(main); }
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  drawCaption(t);
}

(async () => {
  try {
    if (new URLSearchParams(location.search).get('clips')) { await (await import('./clips.js')).lab(GL, OP); return; }
    if (new URLSearchParams(location.search).get('lab')) { await (await import('./lab.js')).lab(GL, OP); return; }
    const bn = new URLSearchParams(location.search).get('banner'); if (bn) { const [w, h] = bn.split('x').map(Number); await (await import('./banner.js')).banner(GL, w, h, OP); return; }
    await document.fonts.load('900 100px Inter'); await document.fonts.load('800 100px Inter');
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    buildCaptions(script);
    GL.width = Math.round(1080 * RES); GL.height = Math.round(1920 * RES);
    const E = makeEngine(GL, { w: GL.width, h: GL.height, samples: AA });
    const { shots, cues } = await buildShots(E); await Promise.all(WAIT);
    shots.sort((a, b) => a.at - b.at);
    OP._shots = shots; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null; const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
