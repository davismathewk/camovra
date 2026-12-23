/* "What we offer" projector (Dec 18, Davis: "real projector rays with grains, full screen on the right").
   - Places the projection: --proj-left = where the heading ends (+ a gap), at least half the page.
   - Slides: a video plays to its end, a picture stays IMAGE_MS; the light dips at each change.
   - Light: a projector just out of frame (bottom-left of the panel) throws soft rays that shimmer,
     drawn on a small canvas and scaled up so they come out naturally blurred (.op-rays). Dust
     floats through the light on a full-size canvas (.op-dust). Film grain is a noise tile made
     here and jittered by CSS (.op-grain). Both canvases blend with "screen" so they only add light.
   - Pointer on the projection: pauses the cycle and shows the slide's data-caption above
     "what we offer".
   - Off screen: video paused, drawing stopped. Reduced motion: one still frame, no auto-advance. */
(function () {
  "use strict";
  const root = document.querySelector(".offer-projector");
  if (!root) return;
  const page = root.closest(".offer-page");
  const title = page.querySelector(".offer-title");
  const raysC = root.querySelector(".op-rays");
  const dustC = root.querySelector(".op-dust");
  const grain = root.querySelector(".op-grain");
  const slides = [...root.querySelectorAll(".op-slide")];
  const tabs = [...root.querySelectorAll(".op-tab")];
  const caption = document.querySelector(".offer-caption");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IMAGE_MS = 6000;
  const RAY_SCALE = 0.25;             // rays canvas is drawn at 1/4 size: the upscale is the blur
  let cur = -1, timer = 0, hovering = false, visible = false, raf = 0, last = 0;
  let W = 0, H = 0, dpr = 1, L = [0, 0], rays = [], dust = [], flick = 1, flickTo = 1;

  /* ---------- film grain tile ---------- */
  (function makeGrain() {
    const c = document.createElement("canvas");
    c.width = c.height = 180;
    const x = c.getContext("2d");
    const img = x.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    grain.style.backgroundImage = `url(${c.toDataURL("image/png")})`;
  })();

  /* ---------- layout ---------- */
  function place() {
    if (getComputedStyle(root).display === "none") return false;
    const pb = page.getBoundingClientRect();
    const tb = title.getBoundingClientRect();
    // the heading's real right edge = the widest word, not the block
    let right = 0;
    title.querySelectorAll(".ow > span").forEach((s) => { right = Math.max(right, s.getBoundingClientRect().right); });
    if (!right) right = tb.right;
    const left = Math.max(pb.width * 0.5, right - pb.left + Math.max(40, pb.width * 0.035));
    page.style.setProperty("--proj-left", Math.round(left) + "px");
    W = Math.round(pb.width - left);
    H = Math.round(pb.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    raysC.width = Math.max(1, Math.round(W * RAY_SCALE));
    raysC.height = Math.max(1, Math.round(H * RAY_SCALE));
    dustC.width = Math.round(W * dpr);
    dustC.height = Math.round(H * dpr);
    L = [-W * 0.04, H * 1.04];       // lens: just outside the bottom-left corner
    seed();
    return true;
  }

  function seed() {
    // rays: angles from the lens across the panel (to the top edge and the right edge)
    const a0 = Math.atan2(-(L[1]), W * 0.02 - L[0]);          // towards top-left corner
    const a1 = Math.atan2(H * 0.92 - L[1], W - L[0]);          // towards lower right edge
    rays = [];
    const n = 46;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      rays.push({
        a: a0 + (a1 - a0) * (t + (Math.random() - 0.5) * 0.02),
        w: 0.004 + Math.random() * 0.02,              // angular width
        k: 0.14 + Math.random() * 0.4,                // strength
        s: 0.15 + Math.random() * 0.5,                 // shimmer speed
        p: Math.random() * 6.28,
      });
    }
    dust = [];
    const count = Math.round(Math.min(220, (W * H) / 2600));
    for (let i = 0; i < count; i++) dust.push(newMote(true));
  }
  function newMote(anywhere) {
    const near = Math.random() < 0.12;                  // a few big, soft, out-of-focus ones
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 10,
      r: near ? 3 + Math.random() * 5 : 0.5 + Math.random() * 1.3,
      a: near ? 0.08 + Math.random() * 0.12 : 0.35 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.06,
      vy: -(0.02 + Math.random() * 0.08),
      p: Math.random() * 6.28,
      near,
    };
  }

  // light strength at a point: brighter near the lens and inside the ray fan
  function lightAt(x, y) {
    const dx = x - L[0], dy = y - L[1];
    const d = Math.hypot(dx, dy) / Math.hypot(W, H);
    const a = Math.atan2(dy, dx);
    let ray = 0.25;
    for (const r of rays) if (Math.abs(a - r.a) < r.w) { ray = Math.max(ray, r.k * 2.2); }
    return Math.min(1, (1.15 - d) * ray * 1.6);
  }

  /* ---------- drawing ---------- */
  function drawRays(ts) {
    const x = raysC.getContext("2d");
    const w = raysC.width, h = raysC.height;
    const lx = L[0] * RAY_SCALE, ly = L[1] * RAY_SCALE;
    const len = Math.hypot(w, h) * 1.25;
    x.clearRect(0, 0, w, h);
    x.globalCompositeOperation = "lighter";
    // the cone of light: a broad glow from the lens
    const g = x.createRadialGradient(lx, ly, 0, lx, ly, len);
    g.addColorStop(0, `rgba(255,250,236,${0.55 * flick})`);
    g.addColorStop(0.25, `rgba(255,248,230,${0.18 * flick})`);
    g.addColorStop(1, "rgba(255,248,230,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // the rays
    for (const r of rays) {
      const k = r.k * (0.65 + 0.35 * Math.sin(ts * 0.001 * r.s + r.p)) * flick;
      const ex1 = lx + Math.cos(r.a - r.w) * len, ey1 = ly + Math.sin(r.a - r.w) * len;
      const ex2 = lx + Math.cos(r.a + r.w) * len, ey2 = ly + Math.sin(r.a + r.w) * len;
      const rg = x.createLinearGradient(lx, ly, lx + Math.cos(r.a) * len, ly + Math.sin(r.a) * len);
      rg.addColorStop(0, `rgba(255,251,240,${k})`);
      rg.addColorStop(0.45, `rgba(255,250,238,${k * 0.35})`);
      rg.addColorStop(1, "rgba(255,250,238,0)");
      x.fillStyle = rg;
      x.beginPath();
      x.moveTo(lx, ly);
      x.lineTo(ex1, ey1);
      x.lineTo(ex2, ey2);
      x.closePath();
      x.fill();
    }
    // the lens itself: a hot spot just inside the corner
    const f = x.createRadialGradient(lx, ly, 0, lx, ly, w * 0.2);
    f.addColorStop(0, `rgba(255,255,250,${0.95 * flick})`);
    f.addColorStop(1, "rgba(255,255,250,0)");
    x.fillStyle = f;
    x.fillRect(0, 0, w, h);
  }
  function drawDust(ts, dt) {
    const x = dustC.getContext("2d");
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < dust.length; i++) {
      const m = dust[i];
      m.x += (m.vx + Math.sin(ts * 0.0005 + m.p) * 0.03) * dt;
      m.y += m.vy * dt;
      if (m.y < -10 || m.x < -10 || m.x > W + 10) { dust[i] = newMote(false); continue; }
      const lit = lightAt(m.x, m.y);
      if (lit < 0.03) continue;
      const tw = 0.6 + 0.4 * Math.sin(ts * 0.003 + m.p);  // motes catch the light as they turn
      const a = m.a * lit * tw * flick;
      if (m.near) {
        const g = x.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
        g.addColorStop(0, `rgba(255,252,240,${a})`);
        g.addColorStop(1, "rgba(255,252,240,0)");
        x.fillStyle = g;
      } else {
        x.fillStyle = `rgba(255,252,242,${a})`;
      }
      x.beginPath();
      x.arc(m.x, m.y, m.r, 0, 6.2832);
      x.fill();
    }
  }
  function frame(ts) {
    raf = 0;
    if (!visible) return;
    const dt = last ? Math.min(50, ts - last) : 16;
    last = ts;
    // slow, uneven flicker like a lamp
    if (Math.random() < 0.04) flickTo = 0.9 + Math.random() * 0.1;
    flick += (flickTo - flick) * 0.08;
    drawRays(ts);
    drawDust(ts, dt);
    if (!still) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ---------- slides ---------- */
  const media = (i) => slides[i].querySelector(".op-media");
  function show(i) {
    if (i === cur) return;
    const prev = cur;
    cur = i;
    clearTimeout(timer);
    root.classList.add("is-dim");
    setTimeout(() => root.classList.remove("is-dim"), 500);
    slides.forEach((s, k) => s.classList.toggle("is-on", k === i));
    tabs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === i)));
    if (prev >= 0 && media(prev).tagName === "VIDEO") media(prev).pause();
    if (hovering) setCaption();
    play();
  }
  function play() {
    clearTimeout(timer);
    if (!visible || cur < 0) return;
    const m = media(cur);
    if (m.tagName === "VIDEO") {
      m.preload = "auto";
      const p = m.play(); if (p && p.catch) p.catch(() => {});
      m.onended = () => {
        if (!hovering && !still) next();
        else { m.currentTime = 0; const q = m.play(); if (q && q.catch) q.catch(() => {}); }
      };
    } else if (!still) {
      timer = setTimeout(() => { if (!hovering) next(); }, IMAGE_MS);
    }
  }
  const next = () => show((cur + 1) % slides.length);
  tabs.forEach((t, k) => t.addEventListener("click", () => show(k)));

  function setCaption() {
    caption.textContent = slides[cur].dataset.caption || "";
    caption.classList.add("is-on");
  }
  root.addEventListener("pointerenter", () => { hovering = true; clearTimeout(timer); if (cur >= 0) setCaption(); });
  root.addEventListener("pointerleave", () => {
    hovering = false;
    caption.classList.remove("is-on");
    if (cur >= 0 && media(cur).tagName !== "VIDEO") play();
  });

  /* ---------- lifecycle ---------- */
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (place()) frame(performance.now()); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (place() && visible) frame(performance.now()); });
  place();

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) {
      place();
      if (cur < 0) show(0); else play();
      if (still) frame(performance.now()); else start();
    } else {
      clearTimeout(timer);
      slides.forEach((s, k) => { const m = media(k); if (m.tagName === "VIDEO") m.pause(); });
    }
  }).observe(page);
})();
