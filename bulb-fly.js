/* =====================================================================
   Travelling bulb (Dec 14, Davis; reworked Dec 16).
   Dec 16 (Davis): "when scrolled from the about us page, the text vanishes and in that
   place the bulb appears and then on further scroll it comes down." (replaces the Dec 14
   left/right fade loop; that version is in backups/about-before-bulb-swap).
   - The animated About bulb (.about-logo) is moved out of the About column into one
     fixed layer (.bulb-fly) above the page and under the sticky nav.
   - Scrolling on from About (all scroll-scrubbed, reverses when scrolling back):
     0. the About heading + copy fade out and the bulb fades in, centred where they were;
     1. it comes down into the empty place above the statement line (#statement .st-spot);
     2. further, it comes down again and settles in the empty space under the Contact info
        column (phone: beside the Submit button), then scrolls with the page.
   - Reduced motion: text never fades; the bulb simply sits in its Contact spot.
   transform/opacity only; pointer-events none; aria-hidden (it is decorative). The text
   only fades visually, it stays in the page for screen readers and search.
   To revert: remove the bulb-fly.js <script> tag and the "Travelling bulb" block at the
   end of about.css. Backups: backups/about-before-bulb, backups/about-before-bulb-swap.
   ===================================================================== */
(function bulbFly() {
  const logo = document.querySelector(".about-logo");
  const about = document.getElementById("about");
  const contact = document.getElementById("contact");
  const info = contact && contact.querySelector(".ct-info");
  const grid = contact && contact.querySelector(".ct-grid");
  const send = contact && contact.querySelector(".ct-send");
  const submit = contact && contact.querySelector(".ct-submit");
  const statement = document.getElementById("statement");
  const spot = statement && statement.querySelector(".st-spot");
  if (!logo || !about || !contact || !info || !grid || !send || !submit) return;
  // Dec 17 (Davis): the statement page was removed. Without it the bulb goes straight from
  // the About text's place down to Contact (stage 1 is skipped).

  const BASE = 300; // the layer is laid out at 300px and scaled to the size needed
  const fly = document.createElement("div");
  fly.className = "bulb-fly";
  fly.setAttribute("aria-hidden", "true");
  fly.appendChild(logo); // move the one existing bulb (keeps its own CSS animations)
  document.body.appendChild(fly);
  document.documentElement.classList.add("has-bulb-fly");
  fly.classList.add("is-away");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let L = null; // layout, measured in page coordinates (recomputed on resize/fonts)

  function headerH() {
    const h = document.querySelector(".site-header");
    return h ? h.getBoundingClientRect().height : 64;
  }

  // The About text that fades away (heading + copy); the bulb takes its place.
  const texts = [about.querySelector(".about-head"), about.querySelector(".about-copy")].filter(Boolean);
  let lastText = "";
  function setText(op) {
    const o = op >= 0.999 ? "" : op.toFixed(3);
    if (o === lastText) return;
    lastText = o;
    texts.forEach((el) => { el.style.opacity = o; });
  }

  function measure() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const sy = window.scrollY;
    const hh = headerH();

    const gr = grid.getBoundingClientRect();
    const ir = info.getBoundingClientRect();
    let land;
    const stacked = ir.width > gr.width * 0.8; // phone layout: info above the form
    if (!stacked) {
      // Empty area under the info column, beside the form.
      const top = ir.bottom + 24, bottom = gr.bottom;
      const size = clamp(Math.min(bottom - top, ir.width * 0.5), 90, 240);
      land = { x: ir.left + (ir.width - size) / 2, y: top + Math.max(0, (bottom - top - size) / 2) + sy, s: size };
    } else {
      // Phone: to the right of the Submit button, vertically centred on it.
      const br = submit.getBoundingClientRect(), sr = send.getBoundingClientRect();
      const size = clamp(Math.min(sr.right - br.right - 24, br.height + 20), 48, 84);
      land = { x: sr.right - size, y: br.top + br.height / 2 - size / 2 + sy, s: size };
    }

    const spr = spot ? spot.getBoundingClientRect() : null;
    let stop = spr ? { x: spr.left, y: spr.top + sy, s: spr.width } : null;   // the place above the statement line
    const sTop = statement ? statement.getBoundingClientRect().top + sy : 0;
    const cTop = contact.getBoundingClientRect().top + sy;
    const aTop = about.getBoundingClientRect().top + sy;

    // Where the About text is (page coordinates): the bulb appears centred on it.
    let tTop = Infinity, tBot = -Infinity, tL = Infinity, tR = -Infinity;
    texts.forEach((el) => {
      const r = el.getBoundingClientRect();
      tTop = Math.min(tTop, r.top + sy); tBot = Math.max(tBot, r.bottom + sy);
      tL = Math.min(tL, r.left); tR = Math.max(tR, r.right);
    });
    const homeS = clamp(Math.min((vh - hh) * 0.5, (tR - tL) * 0.8, 300), 120, 300);
    const home = { x: (tL + tR) / 2 - homeS / 2, y: (tTop + tBot) / 2 - homeS / 2, s: homeS };

    // Stage 0: once About fills the screen (heading under the nav), scrolling on fades the
    // text out and the bulb in, in the same place (both scroll with the page).
    const s0 = Math.max(0, aTop - hh);
    const fadeStart = s0 + vh * 0.04;
    const fadeEnd = fadeStart + vh * 0.36;
    // Stage 1: from the text's place down to the spot above the statement line. Ends when
    // the statement page fills the screen.
    const end1 = stop ? Math.max(fadeEnd + 1, sTop - hh) : fadeEnd + 1;
    if (!stop) stop = home;   // no statement page: stage 2 starts from the text's place
    // Stage 2: statement spot -> Contact. Ends when Contact fills the screen; the bulb rests
    // above the line for the first 20% of the way.
    const end2 = Math.max(end1 + 1, cTop - hh);
    const start2 = spr ? end1 + (end2 - end1) * 0.2 : end1;
    L = { vw, vh, hh, land, stop, home, fadeStart, fadeEnd, end1, start2, end2 };
  }

  let running = false;

  let lastOp = "", lastTf = ""; // Perf (Dec 14): only touch the styles when they change
  function place(x, y, s, op) {
    const o = op.toFixed(3);
    const tf = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(s / BASE).toFixed(4)})`;
    if (o !== lastOp) { lastOp = o; fly.style.opacity = o; }
    if (tf !== lastTf) { lastTf = tf; fly.style.transform = tf; }
  }

  function frame() {
    if (!L) measure();
    const sy = window.scrollY;
    const landY = L.land.y - sy; // landing spot on screen right now

    if (reduce.matches) { setText(1); place(L.land.x, landY, L.land.s, 1); return; }

    const stopY = L.stop.y - sy; // the spot above the statement line, on screen right now

    // Stage 2: from the statement spot down to Contact (and resting there after).
    if (sy >= L.start2) {
      setText(0);
      const e2 = ease(clamp((sy - L.start2) / (L.end2 - L.start2 || 1), 0, 1));
      place(lerp(L.stop.x, L.land.x, e2), lerp(stopY, landY, e2), lerp(L.stop.s, L.land.s, e2), 1);
      return;
    }

    // Stage 0: the text fades out, the bulb fades in where the text was.
    // Dec 16 (Davis "let the text go fully, then only the bulb should appear, don't let it
    // overlap"): the text fades out in the first 45% of the way, the bulb only fades in
    // after a short pause, in the last 45%. They are never visible together.
    const k = clamp((sy - L.fadeStart) / (L.fadeEnd - L.fadeStart || 1), 0, 1);
    setText(1 - ease(clamp(k / 0.45, 0, 1)));
    // It rides up with the text's place, but never closer than 24px under the nav.
    const homeY = Math.max(L.home.y - sy, L.hh + 24);
    if (sy < L.fadeEnd) {
      const ek = ease(clamp((k - 0.55) / 0.45, 0, 1));
      const s = L.home.s * (0.85 + 0.15 * ek), off = (L.home.s - s) / 2; // grow from its centre
      place(L.home.x + off, homeY + off + (1 - ek) * 24, s, ek);
      return;
    }

    // Stage 1: from the text's place down to the spot above the statement line.
    const e = ease(clamp((sy - L.fadeEnd) / (L.end1 - L.fadeEnd || 1), 0, 1));
    place(lerp(L.home.x, L.stop.x, e), lerp(homeY, stopY, e), lerp(L.home.s, L.stop.s, e), 1);
  }

  function loop() { if (!running) return; frame(); requestAnimationFrame(loop); }
  // Perf (Dec 14): .is-away pauses the bulb's own looping CSS animations while it is off
  // screen (see "Perf" block at the end of styles.css).
  function start() { fly.classList.remove("is-away"); if (!running) { running = true; requestAnimationFrame(loop); } }
  function stop() { running = false; frame(); fly.classList.add("is-away"); }

  // Run the animation only while About or Contact is near the screen.
  const near = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => (en.isIntersecting ? near.add(en.target) : near.delete(en.target)));
    near.size ? start() : stop();
  }, { rootMargin: "50% 0px" });
  io.observe(about); if (statement) io.observe(statement); io.observe(contact);

  const remeasure = () => { measure(); frame(); };
  window.addEventListener("resize", remeasure);
  window.addEventListener("load", remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  // Layout above can change after images/videos load; re-measure now and then while near.
  setInterval(() => { if (running) measure(); }, 1500);
  reduce.addEventListener && reduce.addEventListener("change", remeasure);
  window.addEventListener("scroll", () => { if (!running) frame(); }, { passive: true });
  remeasure();
})();
