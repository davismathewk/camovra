/* Subtle art in a box behind "WHY US?" (Dec 16, Davis: "try another art").
   Star dust: fine specks of light drifting slowly upward at three depths (near ones a little
   bigger, brighter and faster), each with its own soft twinkle; a few are faint logo yellow.
   Like dust caught in a projector beam. One colour (the page text colour, so it follows the
   off-white / black change). Spread evenly over the whole box, edge to edge, behind the heading.
   ~30 fps, paused off screen, one still frame for reduced motion.
   Older versions: backups/why-before-dust/why-art.js (+ marks), backups/why-before-plus-marks
   (arc tiles), backups/why-before-arcs (silk lines), backups/why-before-subtle-art (threads).
   To remove: delete this file and its <script> tag in index.html. */
(() => {
  const poster = document.querySelector("#why .why-poster");
  const big = poster && poster.querySelector(".why-big");
  if (!poster || !big) return;

  // ---- settings ----
  const ART = {
    PAD_X: 0.22,       // room left and right of the heading, as a share of its width (phone: 0.1)
    PAD_Y: 0.14,       // room above and below, as a share of its height (phone: 0.1)
    DENSITY: 1 / 420,  // specks per px² of the box
    SIZE: [0.8, 1.25, 1.9],     // speck radius per depth (far, middle, near)
    DRIFT: [5, 9, 15],         // px per second upward per depth
    ALPHA: [0.35, 0.55, 0.85],   // brightness per depth
    YELLOW: 0.08,      // share of specks in logo yellow
    WASH: 0.035,       // very faint tint over the whole box, so the square reads as one panel
    FPS: 30,
  };

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.className = "why-art-canvas";
  cv.setAttribute("aria-hidden", "true");
  Object.assign(cv.style, { position: "absolute", zIndex: "0", pointerEvents: "none" });
  poster.insertBefore(cv, poster.firstChild);
  big.style.position = "relative";
  big.style.zIndex = "1";

  const ctx = cv.getContext("2d");
  const root = document.documentElement;
  let W = 0, H = 0, dpr = 1, specks = [];
  let t = 0, raf = 0, last = 0, visible = false;

  let seed = 1612;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  function place() {
    // phone: a little less room, so the box stays clear of the chips around it
    const phone = window.innerWidth < 700;
    const px = phone ? 0.1 : ART.PAD_X, py = phone ? 0.1 : ART.PAD_Y;
    Object.assign(cv.style, {
      left: `${-px * 100}%`, top: `${-py * 100}%`,
      width: `${100 + px * 200}%`, height: `${100 + py * 200}%`,
    });
  }

  function size() {
    place();
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 1612;
    // even spread: one speck per cell of a jittered grid, so there are no clumps or empty patches
    const n = Math.max(60, Math.round(W * H * ART.DENSITY));
    const cols = Math.max(1, Math.round(Math.sqrt(n * W / H))), rows = Math.max(1, Math.round(n / cols));
    specks = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const d = (rand() * 3) | 0;
      specks.push({
        x: (i + rand()) * W / cols, y: (j + rand()) * H / rows, d,
        sway: rand() * Math.PI * 2, tw: 0.6 + rand() * 1.4, ph: rand() * Math.PI * 2,
        gold: rand() < ART.YELLOW,
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const ink = getComputedStyle(root).getPropertyValue("--tail-fg").trim() || getComputedStyle(big).color;
    ctx.globalAlpha = ART.WASH;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, W, H);
    for (const p of specks) {
      // slow upward drift with a gentle sideways sway; wraps round inside the box
      const y = ((p.y - t * ART.DRIFT[p.d]) % H + H) % H;
      const x = p.x + Math.sin(t * 0.3 + p.sway) * (2 + p.d * 2);
      const tw = 0.55 + 0.45 * Math.sin(t * p.tw + p.ph);          // twinkle
      ctx.globalAlpha = ART.ALPHA[p.d] * tw;
      ctx.fillStyle = p.gold ? "#f7d247" : ink;
      ctx.beginPath();
      ctx.arc(x, y, ART.SIZE[p.d], 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    raf = 0;
    if (!visible) return;
    if (now - last >= 1000 / ART.FPS) {
      t += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw();
    }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf && visible && !reduce) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  size(); draw();
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) draw(); start(); }).observe(cv);
  if (reduce) window.addEventListener("scroll", () => { if (visible) draw(); }, { passive: true });   // colour follows the page
  let rT = 0;
  window.addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(() => { size(); draw(); }, 150); });
})();
