/* Art background for the Works page (Dec 16, Davis: "give an art in the background of the
   second page instead of plain off white").
   A halftone dot field, like printed ink: a grid of dots that swell and shrink as slow waves
   pass through, plus gentle rings spreading out from the video in the middle (like sound from
   the film). The biggest dots on the wave crests turn logo yellow. Dots thin out behind the
   video and fade towards the bottom, so the sphere and video stay the focus.
   Its own canvas, first thing inside #works, behind everything; no dots under cards or video. ~24 fps, paused off screen,
   one still frame for reduced motion. Dot colour follows the page text colour, so it also
   works if Works goes back to black.
   To remove: delete this file and its <script> tag in index.html. */
(() => {
  const works = document.getElementById("works");
  if (!works) return;

  // ---- settings ----
  const ART = {
    GAP: 18,           // px between dots (phone: 15)
    MAX_R: 4,        // biggest dot radius in px
    INK_ALPHA: 0.3,   // dark dot strength
    YELLOW: "#f7d247", // colour of the wave crests
    CREST: 0.8,       // wave value above which a dot turns yellow (0..1)
    FPS: 24,
    SPEED: 0.35,       // wave speed
  };

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.className = "works-art-canvas";
  cv.setAttribute("aria-hidden", "true");
  Object.assign(cv.style, {
    position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none",
    zIndex: "-1",   // behind everything in Works (.works isolates, so it stays above the page colour)
    WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 16%, #000 70%, transparent 100%)",
    maskImage: "linear-gradient(to bottom, transparent 0%, #000 16%, #000 70%, transparent 100%)",
  });
  works.insertBefore(cv, works.firstChild);

  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, gap = ART.GAP, ink = "28,29,32", t = 0, raf = 0, last = 0, visible = false;

  function size() {
    const r = works.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gap = W < 700 ? 15 : ART.GAP;
    const m = getComputedStyle(works).color.match(/\d+/g);   // dots follow the page text colour
    if (m) ink = m.slice(0, 3).join(",");
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * (W < 700 ? 0.38 : 0.5);      // the video's centre
    const quiet = Math.min(W, H) * 0.34;                    // dots thin out inside this radius
    const cols = Math.ceil(W / gap) + 1, rows = Math.ceil(H / gap) + 1;
    const ox = (W - (cols - 1) * gap) / 2, oy = (H - (rows - 1) * gap) / 2;
    const dark = new Path2D(), crest = new Path2D();
    // Background only (Davis): no dot is drawn where a card or the video is, so the dots never
    // show through the softer, see-through far cards.
    const wr = works.getBoundingClientRect(), M = 3;
    const holes = [];
    works.querySelectorAll(".ws-float, .ws-main").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) holes.push([r.left - wr.left - M, r.top - wr.top - M, r.right - wr.left + M, r.bottom - wr.top + M]);
    });
    const inHole = (x, y) => { for (const h of holes) if (x > h[0] && x < h[2] && y > h[1] && y < h[3]) return true; return false; };
    for (let j = 0; j < rows; j++) {
      const y = oy + j * gap;
      for (let i = 0; i < cols; i++) {
        const x = ox + i * gap;
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
        // two slow crossing waves + rings spreading from the video
        let v = 0.5
          + 0.22 * Math.sin(x * 0.006 + y * 0.004 + t * 1.1)
          + 0.18 * Math.sin(x * -0.004 + y * 0.007 - t * 0.8)
          + 0.20 * Math.sin(d * 0.022 - t * 2.2) * Math.min(1, d / (quiet * 1.4));
        v = Math.min(1, Math.max(0, v));
        const calm = Math.min(1, Math.max(0.15, (d - quiet * 0.55) / quiet));   // quieter near the video
        const top = Math.min(1, Math.max(0, (y - H * 0.05) / (H * 0.15)));   // fade out under the nav
        const r = ART.MAX_R * v * v * calm * top;
        if (r < 0.35 || inHole(x, y)) continue;
        const p = v > ART.CREST && calm > 0.6 && y > H * 0.22 && y < H * 0.62 ? crest : dark;   // no yellow under the nav or behind the heading
        p.moveTo(x + r, y);
        p.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = `rgba(${ink},${ART.INK_ALPHA})`;
    ctx.fill(dark);
    ctx.fillStyle = ART.YELLOW;
    ctx.globalAlpha = 0.75;
    ctx.fill(crest);
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    raf = 0;
    if (!visible) return;
    if (now - last >= 1000 / ART.FPS) {
      t += Math.min(0.1, (now - last) / 1000) * ART.SPEED;   // capped, so it never jumps after a pause
      last = now;
      draw();
    }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf && visible && !reduce) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  size(); draw();
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; start(); }).observe(works);
  let rT = 0;
  window.addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(() => { size(); draw(); }, 150); });
})();
