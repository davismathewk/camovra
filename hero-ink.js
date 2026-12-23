// Hero load sequence (Dec 9, Davis; v3 Dec 10):
//   1. the intro's paint drop lifts off toward the nav (script.js: "camovra:intro-reveal")
//   2. "ink should spread": burgundy ink bleeds out from the centre of the poster with a ragged,
//      wobbling edge, and the poster (yellow top) is revealed right behind it
//   3. 1.2s into the 2s spread, the hero text rises fast from the bottom (CSS: .hero-text-in), BRAND yellow
// Analogy: the finished poster is already on the wall; we draw it through a growing, uneven
// stencil, first as solid ink, then in full. The words come up as the stencil finishes opening.
// Reduced motion / no JS: no .motion class, so this does nothing and everything shows at once.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  const img = document.querySelector(".hero-poster img");
  if (!img || !window.requestAnimationFrame) return;

  const SPREAD = 2000;    // ms, ink spread until the poster is clear
  const TEXT_AT = 1200;   // ms after the spread starts, the text starts rising (overlaps the spread's
                          // last, slow part; Davis: "too much lag for the text to come up")
  root.classList.add("hero-seq");
  let canvas = null, textTimer = 0;
  const showText = () => root.classList.add("hero-text-in");
  const showImg = () => { root.classList.add("hero-img-in"); if (canvas) { canvas.remove(); canvas = null; } };
  const failsafe = window.setTimeout(() => { showImg(); showText(); }, 12000);
  const finish = () => {
    showImg();
    window.clearTimeout(failsafe);
    if (!textTimer) showText();   // spread skipped/failed: text at once
  };

  const INK = "rgb(94,13,23)";   // burgundy, matches the poster's ink (Dec 10)
  const CX = 0.509, CY = 0.514;            // centre of the ink window, as a share of the image
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2);
  // Ragged edge: a few sine waves with random phases around the circle, drifting in time.
  const waves = Array.from({ length: 7 }, (_, i) => ({
    k: [3, 5, 7, 9, 13, 17, 23][i], a: [0.07, 0.05, 0.04, 0.03, 0.02, 0.015, 0.01][i],
    p: Math.random() * Math.PI * 2, s: (Math.random() - 0.5) * 0.002,
  }));
  const blob = (ctx, cx, cy, r, t, rough) => {
    ctx.beginPath();
    const N = 96;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      let f = 1;
      for (const w of waves) f += rough * w.a * Math.sin(w.k * th + w.p + w.s * t);
      const x = cx + Math.cos(th) * r * f, y = cy + Math.sin(th) * r * f;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  };

  const spread = () => {
    const w = img.offsetWidth, h = img.offsetHeight;
    if (!w || !h) return finish();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas = document.createElement("canvas");
    canvas.className = "ink-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    Object.assign(canvas.style, { left: img.offsetLeft + "px", top: img.offsetTop + "px", width: w + "px", height: h + "px", filter: getComputedStyle(img).filter });
    // on the figure, not inside the (hidden) white poster's <picture>; offsets are figure-relative
    (img.closest(".hero-poster") || img.parentNode).appendChild(canvas);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    // Solid-ink silhouette of the poster (same edge, drops and all).
    const sil = document.createElement("canvas");
    sil.width = canvas.width; sil.height = canvas.height;
    const sx = sil.getContext("2d");
    sx.drawImage(img, 0, 0, sil.width, sil.height);
    sx.globalCompositeOperation = "source-in";
    sx.fillStyle = INK; sx.fillRect(0, 0, sil.width, sil.height);

    const cx = CX * w, cy = CY * h;
    const maxR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.25;
    const dropR = w * 0.025;
    const t0 = performance.now();
    textTimer = window.setTimeout(showText, TEXT_AT);
    const frame = () => {
      const t = performance.now() - t0;
      const p = ease(t / SPREAD);
      const r = maxR * p + dropR, rough = 1.6 - 0.8 * p;
      ctx.clearRect(0, 0, w, h);
      // a band of solid ink leads the edge; the poster comes in right behind it
      ctx.save(); blob(ctx, cx, cy, r, t, rough); ctx.clip();
      ctx.drawImage(sil, 0, 0, w, h); ctx.restore();
      ctx.save(); blob(ctx, cx, cy, r * 0.86 - dropR, t + 999, rough); ctx.clip();
      ctx.drawImage(img, 0, 0, w, h); ctx.restore();
      if (t >= SPREAD) return finish();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  let started = false;
  const go = () => {
    if (started) return; started = true;
    const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    ready.then(spread).catch(finish);
  };
  if (!root.classList.contains("intro-play")) return go();
  // Dec 10 (Davis: "why is there a pause at the start?"): start the instant the yellow/white paint
  // drop lifts off toward the nav (script.js "camovra:intro-reveal"), not when it lands ~1s later.
  document.addEventListener("camovra:intro-reveal", go, { once: true });
  document.addEventListener("camovra:intro-landed", go, { once: true }); // fallback
  // Intro skipped (key, click, tap) or ended early: start at once.
  const mo = new MutationObserver(() => {
    if (!root.classList.contains("intro-play")) { mo.disconnect(); go(); }
  });
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });
})();
