// Camovra hero: intro sequence, mobile menu, scroll-to-join puzzle, generative backdrop.
// Everything here is an enhancement. Without JS the menu links show inline and the puzzle renders joined.
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ---------- Intro: loader, logo rising out of white paint, flight to the nav ---------- */
  // Only runs when the head script added .intro-play (JS on, motion allowed). Plays on every load.
  (function intro() {
    const root = document.documentElement;
    const overlay = document.querySelector(".intro");
    if (window.__introFailsafe) window.clearTimeout(window.__introFailsafe);
    if (!overlay || !root.classList.contains("intro-play")) return;

    const SVGNS = "http://www.w3.org/2000/svg";
    const bg = overlay.querySelector(".intro-bg");
    const loader = overlay.querySelector(".intro-loader");
    const pct = overlay.querySelector(".intro-pct");
    const stage = overlay.querySelector(".intro-stage");
    const navMark = document.querySelector(".brand-mark");

    const LOADER_MIN = 900;  // ms: the bar never fills faster than this
    const LOADER_MAX = 2200; // ms: and always completes by this, even on a slow connection
    const EMERGE = 1200;     // ms: logo rises out of the paint (centre)
    const HOLD = 250;        // ms: beat with the logo on screen
    const SINK = 850;        // ms: same effect in reverse, logo sinks back in
    const TRAVEL = 950;      // ms: the drained paint travels as one drop to the nav spot
    const REVEAL = 650;      // ms: white fades away during the drop's journey
    const FILL = 1200;       // ms: the landed ink floods the empty logo shape
    const DROP = 58;         // px: diameter of the paint drop

    let done = false;
    const timers = [];
    const later = (fn, ms) => timers.push(window.setTimeout(fn, ms));
    const anims = [];
    let rafId = null;

    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const span = (t, a, b) => clamp01((t - a) / (b - a));

    /* ---- Build logo copies from the nav logo, so they match it exactly.
       A "pair" is a dent (the impression in the paint) plus the logo that rises out of it. ---- */
    const makeLogo = (kind, id, parent) => {
      const svg = navMark.cloneNode(true);
      svg.removeAttribute("class");
      svg.setAttribute("class", "intro-logo intro-logo--" + kind);
      svg.style.visibility = "visible";
      // Unique ids per copy for the lens mask and the deboss filter.
      const mask = svg.querySelector("mask");
      const maskId = "intro-lens-" + kind + "-" + id;
      if (mask) {
        mask.id = maskId;
        svg.querySelectorAll("[mask]").forEach((el) => el.setAttribute("mask", "url(#" + maskId + ")"));
      }
      if (kind === "dent") {
        // Inner shadow along the top edges: the shape reads as pressed into the paint.
        const filterId = "intro-deboss-" + id;
        const strong = id === "nav"; // small size needs a deeper impression to read
        const sd = strong ? 16 : 9, dy = strong ? 16 : 10, op = strong ? 0.6 : 0.42, rim = strong ? 0.14 : 0.08;
        const defs = svg.querySelector("defs") || svg.insertBefore(document.createElementNS(SVGNS, "defs"), svg.firstChild);
        defs.insertAdjacentHTML("beforeend",
          '<filter id="' + filterId + '" x="-5%" y="-20%" width="110%" height="140%" color-interpolation-filters="sRGB">' +
            '<feFlood flood-color="#000" flood-opacity="' + op + '" result="c"/>' +
            '<feComposite in="c" in2="SourceAlpha" operator="out" result="outside"/>' +
            '<feGaussianBlur in="outside" stdDeviation="' + sd + '" result="blur"/>' +
            '<feOffset in="blur" dx="0" dy="' + dy + '" result="off"/>' +
            '<feComposite in="off" in2="SourceAlpha" operator="in" result="inner"/>' +
            '<feFlood flood-color="#000" flood-opacity="' + rim + '" result="rim"/>' +
            '<feComposite in="rim" in2="SourceAlpha" operator="in" result="rimIn"/>' +
            // On the dark page, a faint light catch on the lower inside edges sells the depth.
            '<feFlood flood-color="#f2f4f1" flood-opacity="' + (op * 0.35).toFixed(3) + '" result="hc"/>' +
            '<feComposite in="hc" in2="SourceAlpha" operator="out" result="hout"/>' +
            '<feGaussianBlur in="hout" stdDeviation="' + (sd * 0.6).toFixed(1) + '" result="hblur"/>' +
            '<feOffset in="hblur" dx="0" dy="' + (-dy * 0.6).toFixed(1) + '" result="hoff"/>' +
            '<feComposite in="hoff" in2="SourceAlpha" operator="in" result="hi"/>' +
            '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="rimIn"/><feMergeNode in="inner"/><feMergeNode in="hi"/></feMerge>' +
          "</filter>");
        const g = document.createElementNS(SVGNS, "g");
        g.setAttribute("filter", "url(#" + filterId + ")");
        Array.from(svg.childNodes).forEach((n) => { if (n !== defs) g.appendChild(n); });
        svg.appendChild(g);
      }
      parent.appendChild(svg);
      return svg;
    };

    const makePair = (id, parent, liftPx) => ({
      dent: makeLogo("dent", id, parent),
      rise: makeLogo("rise", id, parent),
      liftPx,
    });

    // Centre pair (big), and a pair laid exactly over the nav logo's spot.
    const centre = navMark ? makePair("centre", stage, 16) : null;
    let navPair = null;
    const navSpot = document.createElement("div");
    navSpot.className = "intro-navspot";
    overlay.appendChild(navSpot);
    const placeNavSpot = () => {
      const r = navMark.getBoundingClientRect();
      Object.assign(navSpot.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    };

    /* ---- Finish: hand the page over (also used by skip) ---- */
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach((t) => window.clearTimeout(t));
      if (rafId !== null) cancelAnimationFrame(rafId);
      anims.forEach((a) => { try { a.cancel(); } catch (e) {} });
      root.classList.remove("intro-play");
      removeSkip();
      if (location.hash === "#intro") {
        try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
      }
    };

    /* ---- Skip on any key, click, tap or wheel ---- */
    const skipEvents = ["keydown", "pointerdown", "wheel", "touchstart"];
    const onSkip = () => finish();
    skipEvents.forEach((t) => window.addEventListener(t, onSkip, { passive: true }));
    const removeSkip = () => skipEvents.forEach((t) => window.removeEventListener(t, onSkip, { passive: true }));

    if (!centre) { finish(); return; }

    /* ---- Phase 1: loader. Follows real loading, but never faster than LOADER_MIN
       and always reaches 100% by LOADER_MAX. ---- */
    let real = document.readyState === "complete" ? 1 : 0.55;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { real = Math.max(real, 0.85); });
    window.addEventListener("load", () => { real = 1; }, { once: true });

    const t0 = performance.now();
    let shown = 0;

    const loadTick = (now) => {
      const elapsed = now - t0;
      const byTime = clamp01(elapsed / LOADER_MIN);
      const cap = elapsed >= LOADER_MAX ? 1 : real;
      const goal = Math.min(byTime, cap);
      shown += (goal - shown) * 0.18;
      if (goal - shown < 0.004) shown = goal;
      loader.style.setProperty("--p", shown.toFixed(4)); // drives the bar and the bulb lighting up
      pct.textContent = Math.round(shown * 100) + "%";
      if (shown >= 1) {
        later(() => { loader.classList.add("is-done"); later(emerge, 320); }, 180);
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(loadTick);
    };
    rafId = requestAnimationFrame(loadTick);

    /* ---- The rise effect, drawn at progress t (0 = sunk / invisible, 1 = flat logo).
       Played forwards it rises out of the paint; backwards it sinks back in. ---- */
    const drawPair = (pair, t) => {
      const { dent, rise, liftPx, noDent } = pair;

      // Dent: fades in, holds, then fills back in as the logo leaves it.
      const dentIn = easeOut(span(t, 0, 0.3));
      const dentOut = span(t, 0.6, 0.95);
      dent.style.opacity = noDent ? "0" : (dentIn * (1 - dentOut)).toFixed(3);

      // Logo: revealed bottom-up through a soft "surface" line, lifting and settling.
      // Without a dent (nav logo forming out of paint) the rise starts straight away.
      const r = noDent ? easeInOut(span(t, 0, 0.85)) : easeInOut(span(t, 0.25, 0.9));
      if (r >= 1) {
        rise.style.webkitMaskImage = rise.style.maskImage = "none";
        rise.style.filter = rise.style.transform = "none";
        rise.style.opacity = "1";
        return;
      }
      const edge = -20 + r * 130; // % from the bottom where the surface line sits
      const m = `linear-gradient(to top, #000 ${edge}%, transparent ${edge + 20}%)`;
      rise.style.opacity = (noDent ? t > 0 : t > 0.25) ? "1" : "0";
      rise.style.webkitMaskImage = m;
      rise.style.maskImage = m;
      const lift = Math.sin(Math.PI * r); // 0 -> 1 -> 0: shadow while in the air
      const k = liftPx / 16;
      rise.style.transform = `translateY(${((1 - r) * liftPx).toFixed(2)}px)`;
      rise.style.filter = `drop-shadow(0 ${(lift * 10 * k).toFixed(1)}px ${(lift * 14 * k).toFixed(1)}px rgba(0, 0, 0, ${(lift * 0.22).toFixed(3)}))`;
    };

    const play = (pair, duration, reverse, then, onFrame) => {
      const s0 = performance.now();
      const tick = (now) => {
        const p = clamp01((now - s0) / duration);
        drawPair(pair, reverse ? 1 - p : p);
        if (onFrame) onFrame(p);
        if (p < 1) { rafId = requestAnimationFrame(tick); return; }
        rafId = null;
        then();
      };
      rafId = requestAnimationFrame(tick);
    };

    /* ---- Phase 2: the logo rises out of the white in the centre ---- */
    const emerge = () => play(centre, EMERGE, false, () => later(sink, HOLD));

    /* ---- Paint drop elements: one main drop and a small trailing droplet ---- */
    const makeDot = (cls, size) => {
      const el = document.createElement("span");
      el.className = "intro-drop " + cls;
      el.style.width = el.style.height = size + "px";
      el.style.margin = (-size / 2) + "px 0 0 " + (-size / 2) + "px";
      overlay.appendChild(el);
      return el;
    };
    const drop = makeDot("intro-drop--main", DROP);
    const trail = makeDot("intro-drop--trail", Math.round(DROP * 0.38));
    const setDot = (el, x, y, extra) => { el.style.transform = `translate(${x}px, ${y}px) ${extra || ""}`; };

    const centreOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
    // The yellow camera "O" of the wordmark: the drop leaves from it and lands in it (Davis, Dec 5).
    // Its centre in logo units is (621.5, 467.5); as a fraction of the logo box:
    const O_FX = (621.5 + 36) / 1076, O_FY = (467.5 - 357) / 221;
    const oOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width * O_FX, y: r.top + r.height * O_FY, w: r.width, h: r.height }; };
    let from = null;

    /* ---- Phase 3: the logo sinks back into the paint, and the black drains into one drop ---- */
    const sink = () => {
      const c = oOf(centre.rise);
      from = { x: c.x, y: c.y }; // the drop gathers in the yellow "O"
      play(centre, SINK, true, travel, (p) => {
        const g = easeOut(span(p, 0.3, 1)); // drop swells as the logo drains away
        // A little wobble as it gathers, like liquid settling.
        const wob = 1 + Math.sin(p * Math.PI * 3) * 0.06 * (1 - p);
        drop.style.opacity = g > 0 ? "1" : "0";
        setDot(drop, from.x, from.y, `scale(${(g * wob).toFixed(3)}, ${(g / wob).toFixed(3)})`);
      });
    };

    /* ---- Phase 4: the drop travels to the nav spot while the white lifts away ---- */
    const travel = () => {
      placeNavSpot();
      const to = oOf(navSpot); // lands in the nav logo's "O"
      // Curved path: rise first, then swing across (quadratic Bezier).
      const ctrl = { x: from.x + (to.x - from.x) * 0.15, y: to.y - 40 };
      const at = (t) => ({
        x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * ctrl.x + t * t * to.x,
        y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * ctrl.y + t * t * to.y,
      });

      overlay.classList.add("is-leaving");
      overlay.style.pointerEvents = "none";
      // Dec 8 (Davis): the hero text and the ink poster enter now, while the drop is still
      // travelling to the nav (hero-ink.js listens for this).
      document.dispatchEvent(new Event("camovra:intro-reveal"));
      anims.push(bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: REVEAL, delay: 120, easing: "ease-in-out", fill: "forwards" }));

      // The nav logo waits as an empty impression for the ink to fill.
      navPair = makePair("nav", navSpot, 0);
      prepareFill(navPair.rise);
      navPair.dent.style.opacity = "0";
      navPair.rise.style.opacity = "1";

      const s0 = performance.now();
      let prev = from;
      let prevT = s0;
      trail.style.opacity = "1";
      const tick = (now) => {
        const p = clamp01((now - s0) / TRAVEL);
        const e = easeInOut(p);
        const pos = at(e);
        // Stretch along the direction of travel, squash across it (keeps the volume).
        const dt = Math.max(1, now - prevT);
        const vx = (pos.x - prev.x) / dt, vy = (pos.y - prev.y) / dt;
        const speed = Math.hypot(vx, vy);
        const stretch = 1 + Math.min(0.9, speed * 0.32);
        const angle = Math.atan2(vy, vx) * 180 / Math.PI;
        const size = 1 - 0.3 * e; // shrinks a little on the way to the smaller nav logo
        setDot(drop, pos.x, pos.y, `rotate(${angle.toFixed(1)}deg) scale(${(size * stretch).toFixed(3)}, ${(size / stretch).toFixed(3)})`);
        // Trailing droplet lags behind and is absorbed near the end.
        const tp = at(easeInOut(clamp01(p - 0.09)));
        const ts = (1 - span(p, 0.75, 0.98)) * (0.6 + 0.4 * Math.sin(Math.PI * p));
        setDot(trail, tp.x, tp.y, `scale(${ts.toFixed(3)})`);
        navPair.dent.style.opacity = easeOut(span(p, 0.45, 0.9)).toFixed(3);
        prev = pos; prevT = now;
        if (p < 1) { rafId = requestAnimationFrame(tick); return; }
        rafId = null;
        trail.style.opacity = "0";
        // Dec 9 (Davis): the drop has landed; the hero poster fades in now (hero-ink.js).
        document.dispatchEvent(new Event("camovra:intro-landed"));
        splash(to);
      };
      rafId = requestAnimationFrame(tick);
    };

    /* ---- Ink fill: a liquid blob, drawn as an SVG mask inside the logo, so the black
       only ever appears inside the letterforms. ---- */
    const VB = { x: -36, y: 357, w: 1076, h: 221 }; // the logo's viewBox (bulb + wordmark)
    let fillPath = null;
    const prepareFill = (svg) => {
      const defs = svg.querySelector("defs") || svg.insertBefore(document.createElementNS(SVGNS, "defs"), svg.firstChild);
      const mask = document.createElementNS(SVGNS, "mask");
      mask.id = "intro-ink-fill";
      mask.setAttribute("maskUnits", "userSpaceOnUse");
      mask.setAttribute("x", "-400"); mask.setAttribute("y", "-200");
      mask.setAttribute("width", "1900"); mask.setAttribute("height", "1200");
      fillPath = document.createElementNS(SVGNS, "path");
      fillPath.setAttribute("fill", "#fff");
      fillPath.setAttribute("d", "M0 0Z");
      mask.appendChild(fillPath);
      defs.appendChild(mask);
      const g = document.createElementNS(SVGNS, "g");
      g.setAttribute("mask", "url(#intro-ink-fill)");
      Array.from(svg.childNodes).forEach((n) => { if (n !== defs) g.appendChild(n); });
      svg.appendChild(g);
    };

    // A wobbly circle: radius rippled by two sine waves that drift over time.
    const blob = (cx, cy, R, phase) => {
      const N = 72;
      let d = "";
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = R * (1 + 0.07 * Math.sin(5 * a + phase) + 0.045 * Math.sin(9 * a - phase * 1.4) + 0.03 * Math.sin(3 * a + phase * 0.6));
        d += (i ? "L" : "M") + (cx + Math.cos(a) * r).toFixed(1) + " " + (cy + Math.sin(a) * r * 0.85).toFixed(1);
      }
      return d + "Z";
    };

    /* ---- Phase 5: the drop lands in the middle of the empty logo and floods it ---- */
    const splash = (to) => {
      // Where the drop landed, in the logo's own coordinates (the middle of the mark).
      const cx = 621.5, cy = 467.5; // the "O" (logo units): the light spreads out from it
      const startR = (DROP * 0.7 / 2) * (VB.w / to.w); // same size as the drop on screen
      const endR = VB.w * 0.72;                         // from the "O", enough to reach the bulb at the far left

      // The drop sinks into the letters: a quick squash, then it is gone into the fill.
      const base = `translate(${to.x}px, ${to.y}px)`;
      anims.push(drop.animate([
        { transform: `${base} scale(0.7, 0.7)`, opacity: 1 },
        { transform: `${base} scale(0.82, 0.5)`, opacity: 1, offset: 0.5 },
        { transform: `${base} scale(0.5, 0.35)`, opacity: 0 },
      ], { duration: 240, easing: "ease-out", fill: "forwards" }));

      const s0 = performance.now();
      const tick = (now) => {
        const p = clamp01((now - s0) / FILL);
        // Gathers, spreads, then slows as it reaches the ends, like ink soaking outward.
        const R = startR + (endR - startR) * easeInOut(p);
        fillPath.setAttribute("d", blob(cx, cy, R, now / 180));
        // The empty impression fades as it fills up.
        navPair.dent.style.opacity = (1 - span(p, 0.55, 1)).toFixed(3);
        if (p < 1) { rafId = requestAnimationFrame(tick); return; }
        rafId = null;
        later(finish, 80);
      };
      rafId = requestAnimationFrame(tick);
    };
  })();

  /* ---------- Hero height: one full screen minus the nav (see .hero in styles.css) ---------- */
  const header = document.querySelector(".site-header");
  if (header) {
    const setHeaderH = () => document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
    setHeaderH();
    if ("ResizeObserver" in window) new ResizeObserver(setHeaderH).observe(header);
    else window.addEventListener("resize", setHeaderH);
    // Dec 11: the nav stays on screen; it gets its off-white backing only after the page scrolls.
    const markScrolled = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    markScrolled();
    window.addEventListener("scroll", markScrolled, { passive: true });
  }

  /* ---------- Bold nav link for the section in view (Dec 11, Davis) ----------
     A line sits 40% down the screen (below the nav); whichever linked section crosses it
     gets .is-current + aria-current. Sections with no link (hero, Why) leave none bold.
     "Home" (#top) is left out: #top is the whole page, so it would always count as current. */
  const navLinks = [...document.querySelectorAll('.nav-list a[href^="#"]:not([href="#top"])')]
    .map((a) => ({ a, el: document.getElementById(a.getAttribute("href").slice(1)) }))
    .filter((l) => l.el);
  if (navLinks.length) {
    let spyQueued = false;
    const spy = () => {
      spyQueued = false;
      const headH = header ? header.offsetHeight : 0;
      const probe = headH + (window.innerHeight - headH) * 0.4;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      // "Home" shows as soon as the first page after the hero (Works) crosses the same line (Dec 22)
      document.documentElement.classList.toggle("past-hero", navLinks[0].el.getBoundingClientRect().top <= probe);
      let current = atBottom ? navLinks[navLinks.length - 1] : null;
      if (!current) {
        for (const l of navLinks) {
          const r = l.el.getBoundingClientRect();
          if (r.top <= probe && r.bottom > probe) { current = l; break; }
        }
      }
      navLinks.forEach((l) => {
        const on = l === current;
        l.a.classList.toggle("is-current", on);
        if (on) l.a.setAttribute("aria-current", "location");
        else l.a.removeAttribute("aria-current");
      });
    };
    const queueSpy = () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } };
    spy();
    window.addEventListener("scroll", queueSpy, { passive: true });
    window.addEventListener("resize", queueSpy);
  }

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");

  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector(".nav-toggle-label").textContent = open ? "Close" : "Menu";
      nav.classList.toggle("is-open", open);
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Escape closes the menu and returns focus to the button.
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Following a link closes the menu.
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });

    // Reset if the window grows past the phone breakpoint.
    window.matchMedia("(min-width: 721px)").addEventListener("change", (e) => {
      if (e.matches) setOpen(false);
    });
  }

  /* ---------- Puzzle: click or tap to join ---------- */
  // progress 0 = apart and floating, 1 = joined.
  // The pieces float apart until the visitor clicks or taps them; then they play a
  // ~1 second join with the snap pulse, ring and a buzz. Another click pulls them apart.
  // Scrolling is left entirely to the browser.
  // Performance: only transform and opacity change; no layout is read during the
  // animation; the backdrop art dims and stops redrawing while it plays.
  const root = document.documentElement;
  const puzzle = document.getElementById("puzzle");

  // No .motion means reduced motion or no head script: pieces are already joined.
  if (puzzle && root.classList.contains("motion")) {
    const svg = puzzle.querySelector("svg");
    const darkPos = puzzle.querySelector(".pc-dark-pos");
    const orangePos = puzzle.querySelector(".pc-orange-pos");
    const darkFloat = puzzle.querySelector(".pc-dark-float");
    const orangeFloat = puzzle.querySelector(".pc-orange-float");

    // Apart pose, matching the .motion rules in styles.css.
    const APART = {
      dark: { x: -46, y: 26, r: -11 },
      orange: { x: 52, y: -30, r: 12 },
    };
    const JOIN_MS = 1000;   // the join (and the split) take about a second
    const SNAP_FOR = 650;   // ms the snap pulse class stays on

    let shown = 0;          // progress actually drawn
    let joined = false;     // where the puzzle is heading / resting
    let anim = null;        // { from, to, t0, dur, done } while a join or split plays
    let rafId = null;
    let isJoinedClass = false;
    const start = performance.now();

    const clamp = (v) => Math.min(1, Math.max(0, v));
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    // Join: a tiny wind-up, a smooth glide over the full second, then a small
    // overshoot at the end so the pieces "click" together (ease-in-out-back).
    const easeSnap = (t) => {
      const c2 = 0.8 * 1.525;
      return t < 0.5
        ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
        : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
    };

    const buzz = () => {
      // Android Chrome only, and only after the visitor has interacted with the page.
      try { if ("vibrate" in navigator) navigator.vibrate(15); } catch (e) { /* visual pulse is enough */ }
    };

    const snap = () => {
      // Restart the CSS pulse without forcing a layout: drop the class, re-add it next frame.
      puzzle.classList.remove("is-snapped");
      requestAnimationFrame(() => requestAnimationFrame(() => puzzle.classList.add("is-snapped")));
      buzz();
      window.setTimeout(() => puzzle.classList.remove("is-snapped"), SNAP_FOR + 40);
    };

    const setBusy = (on) => root.classList.toggle("puzzle-busy", on);

    const pose = (now) => {
      const apart = 1 - shown;           // shown already carries the easing
      const t = (now - start) / 1000;
      const amp = clamp(apart);          // the float fades out as they close in

      darkPos.style.transform =
        `translate(${APART.dark.x * apart}px, ${APART.dark.y * apart}px) rotate(${APART.dark.r * apart}deg)`;
      orangePos.style.transform =
        `translate(${APART.orange.x * apart}px, ${APART.orange.y * apart}px) rotate(${APART.orange.r * apart}deg)`;
      darkFloat.style.transform =
        `translateY(${Math.sin(t * 1.5) * 14 * amp}px) rotate(${Math.sin(t * 1.1) * 2.5 * amp}deg)`;
      orangeFloat.style.transform =
        `translateY(${Math.sin(t * 1.3 + 2) * 13 * amp}px) rotate(${Math.sin(t * 0.9 + 1) * 3 * amp}deg)`;

      const j = shown > 0.98;
      if (j !== isJoinedClass) { isJoinedClass = j; puzzle.classList.toggle("is-joined", j); }
    };

    const draw = (now) => {
      if (anim) {
        const p = clamp((now - anim.t0) / anim.dur);
        const k = anim.to > anim.from ? easeSnap(p) : easeInOut(p);
        shown = anim.from + (anim.to - anim.from) * k;
        if (p >= 1) {
          shown = anim.to;
          const done = anim.done;
          anim = null;
          setBusy(false);
          if (done) done();
        }
      }
      pose(now);
      // Keep running while apart (they float) or mid-animation; rest once joined.
      if (anim || shown < 1) rafId = requestAnimationFrame(draw);
      else rafId = null;
    };

    const kick = () => {
      if (!root.classList.contains("motion")) return; // reduced motion turned on mid-visit
      if (rafId === null) rafId = requestAnimationFrame(draw);
    };

    // Play to 1 (join) or 0 (split). The length scales with how far there is to go.
    const play = (to, done) => {
      joined = to === 1;
      const dist = Math.abs(to - shown);
      if (dist < 0.001) { if (done) done(); return; }
      setBusy(true);
      anim = { from: shown, to, t0: performance.now(), dur: Math.max(250, JOIN_MS * dist), done };
      kick();
    };

    // Click, tap, Enter or Space joins them; doing it again pulls them apart.
    // Scrolling is never touched: the page scrolls exactly as the visitor scrolls.
    const toggle = () => {
      if (joined) play(0); else play(1, snap);
      svg.setAttribute("aria-pressed", String(joined));
    };
    svg.setAttribute("role", "button");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("aria-pressed", "false");
    svg.addEventListener("click", toggle);
    // A mouse click or tap should not leave the puzzle focused (no ring after clicking);
    // Tab still focuses it for keyboard users.
    svg.addEventListener("pointerdown", (e) => { if (e.pointerType !== "") e.preventDefault(); });
    svg.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });

    // Reduced motion switched on mid-visit: settle joined and stop.
    try {
      window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
        if (!e.matches) return;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
        anim = null;
        setBusy(false);
        root.classList.remove("motion");
        svg.removeAttribute("role"); svg.removeAttribute("tabindex"); svg.removeAttribute("aria-pressed");
        [darkPos, orangePos, darkFloat, orangeFloat].forEach((el) => { el.style.transform = ""; });
        puzzle.classList.add("is-joined");
      });
    } catch (e) { /* older browsers */ }

    kick();
  }

  /* ---------- Scroll reveal (Services cards) ---------- */
  // Hidden only after .reveal-ready is set here, so nothing is lost without JS.
  (function reveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length || !root.classList.contains("motion") || !("IntersectionObserver" in window)) return;

    // Stagger cards in the same row a little.
    document.querySelectorAll(".services-grid .reveal").forEach((el, i) => {
      el.style.setProperty("--reveal-delay", `${(i % 3) * 90}ms`);
    });
    document.querySelectorAll(".why-list .reveal").forEach((el, i) => {
      el.style.setProperty("--reveal-delay", `${(i % 2) * 90}ms`);
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    root.classList.add("reveal-ready");
    items.forEach((el) => io.observe(el));

    // Reduced motion switched on mid-visit: show everything.
    try {
      window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
        if (!e.matches) return;
        io.disconnect();
        root.classList.remove("reveal-ready");
      });
    } catch (e) { /* older browsers */ }
  })();

  /* ---------- Light page for Services ---------- */
  // Like a room's lights switching on as you walk in: once Services reaches the
  // middle of the screen the page turns white; scrolling back up turns it dark again.
  (function lightServices() {
    const svc = document.getElementById("services");
    const team = document.getElementById("team");
    const quote = document.querySelector(".about-quote");
    if (!svc) return;
    const meta = document.querySelector('meta[name="theme-color"]');
    let light = null, ticking = false;
    const update = () => {
      ticking = false;
      // Dark again once Our Team reaches the middle (Davis, Dec 7): white only for
      // Services and Clients.
      const mid = window.innerHeight * 0.5;
      // White again from the About quote ("We don't just create advertisements...")
      // to the end of the page (Davis, Dec 7).
      const past = (el) => el && el.getBoundingClientRect().top < mid;
      // EXPERIMENT (Dec 8, Davis): white hero too, until Works reaches the middle.
      // To revert: delete heroWhite from the line below (and the head-script line in index.html).
      // Perf (Dec 14): not needed while the site is always white (on = true); restore with the old rule.
      // const heroWhite = !past(document.getElementById("works"));
      // Dec 9 (Davis): keep the whole site white; never switch to dark. Old rule kept for revert:
      // const on = heroWhite || (past(svc) && !past(team)) || past(quote);
      const on = true;
      if (on === light) return;
      light = on;
      root.classList.toggle("is-light", on);
      if (meta) meta.setAttribute("content", on ? "#f4f4f4" : "#1c1d20");
      document.dispatchEvent(new Event("camovra:theme"));
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  })();

  /* ---------- Contact form: check the fields, then open the visitor's email app ---------- */
  // No server and no keys in this file: the message goes out from the visitor's own email.
  // To use a form service later (Formspree, Web3Forms...), set the form's action and method
  // and remove the mailto part below.
  (function contactForm() {
    const form = document.querySelector(".connect-form");
    if (!form) return;
    const to = form.getAttribute("data-to") || "";
    const note = form.querySelector(".form-note");
    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    // Dec 14: first name + email are required; last name, service and description are optional.
    const fields = [
      { el: form.elements.first, err: "cf-first-err", check: (v) => v.length >= 1 || "Please tell us your first name." },
      { el: form.elements.email, err: "cf-email-err", check: (v) => EMAIL.test(v) || "Please enter a valid email, like name@company.com." },
    ];
    const validate = (f) => {
      const ok = f.check(f.el.value.trim());
      const msg = ok === true ? "" : ok;
      f.el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) f.el.setAttribute("aria-describedby", f.err); else f.el.removeAttribute("aria-describedby");
      document.getElementById(f.err).textContent = msg;
      return !msg;
    };
    fields.forEach((f) => f.el.addEventListener("blur", () => { if (f.el.value) validate(f); }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = fields.filter((f) => !validate(f));
      if (bad.length) { bad[0].el.focus(); return; }
      const val = (n) => (form.elements[n] ? form.elements[n].value.trim() : "");
      const name = (val("first") + " " + val("last")).trim();
      const service = val("service");
      const subject = (service ? service + " enquiry from " : "Project enquiry from ") + name;
      const body = (service ? "Service: " + service + "\n\n" : "") + (val("message") || "(no description)") +
        "\n\n" + name + "\n" + val("email");
      window.location.href = "mailto:" + encodeURIComponent(to).replace("%40", "@") +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      if (note) note.textContent = "Your email app should open now. If it doesn't, write to us at " + to + ".";
    });
  })();

  /* ---------- How we work: the line draws itself as you scroll ---------- */
  // Plain analogy: a progress bar tied to the scroll position, split into three pieces
  // (one between each pair of numbers). Scrolling back up undraws it. Off with reduced motion.
  (function steps() {
    const list = document.querySelector(".steps");
    if (!list || !root.classList.contains("motion")) return;
    const items = Array.from(list.children);
    const segs = items.length - 1;
    let ticking = false;

    const update = () => {
      ticking = false;
      const r = list.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the list's top reaches 85% down the screen, 1 when its bottom passes 60%.
      const start = vh * 0.85, end = vh * 0.6;
      const total = (start - end) + r.height;
      const p = Math.min(1, Math.max(0, (start - r.top) / total));
      const drawn = p * segs; // e.g. 1.5 = first line full, second half drawn
      items.forEach((el, i) => {
        el.style.setProperty("--seg", Math.min(1, Math.max(0, drawn - i)).toFixed(3));
        // A number lights once the line reaches it (the first one as soon as drawing starts).
        el.classList.toggle("is-dim", i === 0 ? p <= 0 : drawn < i - 0.02);
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    // Reduced motion switched on mid-visit: show the finished line.
    try {
      window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
        if (!e.matches) return;
        window.removeEventListener("scroll", onScroll);
        items.forEach((el) => { el.style.removeProperty("--seg"); el.classList.remove("is-dim"); });
      });
    } catch (e) { /* older browsers */ }
  })();

  /* ---------- Generative backdrop: seeded Truchet tiling ---------- */
  // Each square cell holds two quarter-circle arcs (the same curve as the puzzle tabs),
  // in one of two orientations. Random orientations link up into long winding paths.
  // Every so often one cell turns a quarter, re-routing the paths around it.
  // Seeded, so every visitor sees the same starting pattern.
  (function art() {
    const canvas = document.querySelector(".site-art");
    if (!canvas || !canvas.getContext) return;
    // Perf (Dec 14): the backdrop is hidden (display:none in works.css), so don't keep
    // drawing it 30 times a second behind the page.
    if (getComputedStyle(canvas).display === "none") return;
    const ctx = canvas.getContext("2d");
    const css = getComputedStyle(document.documentElement);
    let LINE = css.getPropertyValue("--art-line").trim() || "#f2f4f1";
    let ACCENT = css.getPropertyValue("--art-accent").trim() || "#ffc928";
    const SEED = 0xca30a;
    const FLIP_EVERY = 1400; // ms between quarter-turns
    const FLIP_FOR = 700;    // ms per quarter-turn
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // mulberry32: tiny seeded PRNG.
    const rng = (a) => () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    let W = 0, H = 0, size = 56, cols = 0, rows = 0, tiles = [];
    let rand = rng(SEED);
    let flipping = null; // { i, start }
    let timer = null, rafId = null;
    // Random glows (Dec 8, Davis): soft spots that brighten the lines on their own, then
    // fade. The mouse makes no difference. Each glow: centre, start time, length.
    let glows = [];
    let glowTimer = null;
    let lastFrame = 0;
    const GLOW_R = 190, GLOW_MS = 3600, GLOW_MAX = 3;

    const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = Math.round(Math.min(64, Math.max(40, W / 24)));
      cols = Math.ceil(W / size) + 1; rows = Math.ceil(H / size) + 1;
      rand = rng(SEED);
      tiles = [];
      for (let i = 0; i < cols * rows; i++) {
        tiles.push({ o: rand() < 0.5 ? 0 : 1, accent: rand() < 0.07 });
      }
    };

    // Quieter behind the headline (left), a little stronger toward the right edge.
    const strength = (x, y) => {
      const across = 0.28 + 0.72 * smooth(0.2, 0.8, x / W);
      const down = 1 - 0.35 * smooth(0.7, 1, y / H);
      return across * down;
    };

    const drawTile = (i, turn) => {
      const t = tiles[i];
      const cx = (i % cols) * size + size / 2;
      const cy = Math.floor(i / cols) * size + size / 2;
      let a = (t.accent ? 0.34 : 0.17) * strength(cx, cy);
      let g = 0;
      for (const gl of glows) {
        const d = Math.hypot(cx - gl.x, cy - gl.y);
        if (d < GLOW_R) g = Math.max(g, gl.k * (1 - smooth(0, GLOW_R, d)));
      }
      a += 0.3 * g;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((t.o + turn) * Math.PI / 2);
      ctx.globalAlpha = Math.min(a, 0.6);
      ctx.strokeStyle = t.accent || g > 0.35 ? ACCENT : LINE;
      ctx.lineWidth = t.accent ? 2 : 1.25;
      const h = size / 2;
      ctx.beginPath();
      ctx.arc(-h, -h, h, 0, Math.PI / 2);
      ctx.moveTo(0, h);
      ctx.arc(h, h, h, Math.PI, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    };

    const render = (now) => {
      // Glow strength: eases in, holds, eases out (a slow sine over GLOW_MS).
      glows = glows.filter((gl) => now - gl.start < GLOW_MS);
      for (const gl of glows) gl.k = Math.sin(Math.PI * Math.min(1, (now - gl.start) / GLOW_MS));
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } // one loop at a time
      ctx.clearRect(0, 0, W, H);
      let turn = 0;
      if (flipping) {
        const p = Math.min(1, (now - flipping.start) / FLIP_FOR);
        turn = ease(p);
        if (p >= 1) { tiles[flipping.i].o = (tiles[flipping.i].o + 1) % 4; flipping = null; turn = 0; }
      }
      for (let i = 0; i < tiles.length; i++) drawTile(i, flipping && flipping.i === i ? turn : 0);
      lastFrame = now;
      rafId = flipping || glows.length ? requestAnimationFrame(tick) : null;
    };
    // About 30 frames a second is plenty for a slow glow and halves the work.
    const tick = (now) => {
      if (!flipping && now - lastFrame < 32) { rafId = requestAnimationFrame(tick); return; }
      render(now);
    };

    const request = () => { if (rafId === null) rafId = requestAnimationFrame(render); };

    // Dark/light switch: redraw every frame while the colours fade, reading them fresh.
    document.addEventListener("camovra:theme", () => {
      const until = performance.now() + 800;
      const step = (now) => {
        LINE = getComputedStyle(document.documentElement).getPropertyValue("--art-line").trim() || LINE;
        render(now);
        if (now < until) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    // Page reloaded while already scrolled into Services: catch up.
    if (document.documentElement.classList.contains("is-light")) document.dispatchEvent(new Event("camovra:theme"));

    // Rest while the puzzle animates (the art runs behind the whole page now).
    const resting = () => document.documentElement.classList.contains("puzzle-busy");

    const flip = () => {
      if (flipping || resting()) return;
      const i = Math.floor(rand() * tiles.length);
      flipping = { i, start: performance.now() };
      request();
    };

    // A new glow somewhere random every 1.4 to 3 seconds, at most a few at once.
    const spawnGlow = () => {
      glowTimer = window.setTimeout(spawnGlow, 1400 + Math.random() * 1600);
      if (resting() || glows.length >= GLOW_MAX) return;
      glows.push({ x: Math.random() * W, y: Math.random() * H, start: performance.now(), k: 0 });
      request();
    };

    const sync = () => {
      const run = !document.hidden && !reduce.matches;
      if (run && !timer) timer = window.setInterval(flip, FLIP_EVERY);
      if (!run && timer) { window.clearInterval(timer); timer = null; }
      if (run && !glowTimer) glowTimer = window.setTimeout(spawnGlow, 600);
      if (!run && glowTimer) { window.clearTimeout(glowTimer); glowTimer = null; glows = []; request(); }
    };

    let resizeT = null;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeT);
      resizeT = window.setTimeout(() => { flipping = null; build(); request(); }, 150);
    });

    // (Dec 8) The pointer glow is gone: hovering makes no difference; glows are random.

    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", () => { sync(); request(); });

    build();
    render(performance.now());
    canvas.classList.add("is-ready");
    sync();
  })();
})();

/* Ringing telephone: pause the animation while Why choose us is off-screen (Dec 7). */
(function phoneRing() {
  const phone = document.querySelector(".why-phone");
  if (!phone || !("IntersectionObserver" in window)) return;
  phone.classList.add("is-off");
  new IntersectionObserver((entries) => {
    entries.forEach((e) => phone.classList.toggle("is-off", !e.isIntersecting));
  }).observe(phone);
})();

/* "Our Team" heading: words rise out of a mask the first time the Team section scrolls into
   view (Dec 11, Davis). Only adds classes; CSS block "Our Team heading reveal" does the motion.
   No JS or reduced motion = heading just shows as before. Revert: delete this block. */
(function teamTitleReveal() {
  const title = document.querySelector("#team .w-title");
  if (!title || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const words = title.textContent.trim().split(/\s+/);
  const boxed = title.querySelector(".w-box")?.textContent.trim(); // "Team" keeps its blue box
  title.setAttribute("aria-label", words.join(" "));
  title.innerHTML = words
    .map((w, i) => `<span class="tt-w${w === boxed ? " w-box" : ""}" aria-hidden="true" style="--i:${i}">${w}</span>`)
    .join(" ");
  title.classList.add("tt-armed");
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    title.classList.add("tt-in");
    io.disconnect();
  }, { threshold: 0.6 });
  io.observe(title);
})();

/* Why Us -> logo (Dec 16, Davis; was the puzzle join from Dec 13): scroll scrubs the "WHY US?" poster apart,
   then cam + the lens O + vra join into the Camovra logo. Pinned via CSS .is-scrub.
   Reduced motion / no JS: nothing here runs and the joined puzzle sits under the poster.
   Revert: delete this block (and the CSS block "Why Us -> puzzle join"). */
(function whyPuzzle() {
  const sec = document.querySelector("#why.why-us");
  if (!sec || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const big = sec.querySelector(".why-big");
  const close = sec.querySelector(".why-close");
  const chips = [...sec.querySelectorAll(".why-chips li")];
  const vsTable = sec.querySelector(".why-vs");
  const join = sec.querySelector(".why-join");
  // Dec 16 (Davis): the puzzle is replaced by the logo forming: cam + lens O + vra (+ bulb last).
  const cam = sec.querySelector(".wl-cam");
  const vra = sec.querySelector(".wl-vra");
  const lensO = sec.querySelector(".wl-o");
  const bulb = sec.querySelector(".wl-bulb");
  const ring = sec.querySelector(".wl-ring");
  const cap = sec.querySelector(".wj-cap");
  if (!big || !join || !cam || !vra || !lensO) return;
  let art = null;   // the arc art canvas behind WHY US? (why-art.js); fades out with the poster
  sec.classList.add("is-scrub");

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  // Each chip flies away from the middle of the poster, in its own direction.
  const dirs = chips.map((li) => {
    const x = parseFloat(li.style.getPropertyValue("--x")) || 0;
    const y = parseFloat(li.style.getPropertyValue("--y")) || 0;
    const dx = x - 30, dy = y - 45, len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  });

  let queued = false, lastP = -1;
  function frame() {
    queued = false;
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 84;
    const r = sec.getBoundingClientRect();
    const run = r.height - ((window.camovraVH ? window.camovraVH() : window.innerHeight) - hh);   // Dec 25: the pin is 100svh tall, so use the CSS screen height
    const p = run > 0 ? clamp((hh - r.top) / run) : 1;
    // Perf (Dec 14): nothing changes while Why is off screen (p stuck at 0 or 1): skip the writes.
    if (p === lastP) return;
    lastP = p;

    const out = ease(seg(p, 0.1, 0.4));          // poster breaks up
    big.style.transform = `scale(${1 - 0.3 * out})`;
    big.style.opacity = String(1 - out);
    if (vsTable) {                                // Dec 19: the Them vs Us table leaves with the poster
      vsTable.style.opacity = out > 0 ? String(1 - out) : "";
      vsTable.style.translate = `${out * 30}vw 0`;
    }
    if (close) close.style.opacity = String(1 - seg(p, 0.06, 0.26));
    chips.forEach((li, i) => {
      const [dx, dy] = dirs[i];
      li.style.translate = `${dx * out * 55}vw ${dy * out * 55}vh`;
      li.style.rotate = `${(dx < 0 ? -1 : 1) * out * 35}deg`;
      li.style.opacity = out > 0 ? String(1 - out) : ""; // leave the pop-in reveal alone at rest
    });

    art = art || sec.querySelector(".why-art-canvas");
    if (art) art.style.opacity = String(1 - out);   // no art on the logo page (Davis)

    // cam from the left, vra from the right, the lens O spins in between, all lock together
    join.style.opacity = String(seg(p, 0.28, 0.36));
    const slide = ease(seg(p, 0.3, 0.72)), k = 1 - slide;
    cam.setAttribute("transform", `translate(${-1000 * k} 0)`);
    vra.setAttribute("transform", `translate(${1000 * k} 0)`);
    const o = ease(seg(p, 0.36, 0.76));
    lensO.setAttribute("transform", `rotate(${-270 * (1 - o)} 621.5 467.5) translate(621.5 467.5) scale(${Math.max(0.001, o)}) translate(-621.5 -467.5)`);
    const s = seg(p, 0.76, 0.86);                 // yellow ring flash as they lock
    if (ring) {
      ring.style.opacity = s > 0 && s < 1 ? String(Math.sin(Math.PI * s)) : "0";
      ring.setAttribute("r", String(100 + 90 * s));
    }
    if (bulb) {                                   // the bulb joins last, so the end is the full logo
      const b = ease(seg(p, 0.78, 0.9));
      bulb.style.opacity = String(b);
      bulb.setAttribute("transform", `translate(40 462) scale(${0.6 + 0.4 * b}) translate(-40 -462)`);
    }
    if (cap) {
      const c = seg(p, 0.86, 0.96);
      cap.style.opacity = String(c);
      cap.style.transform = `translateY(${(1 - c) * 16}px)`;
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => { lastP = -1; queue(); });
  frame();
})();

/* Why Us chips wiggle (Dec 13, Davis: "remove the cards going in circles, let it wiggle around
   WHY US at some distance"). Each chip stays on its own resting spot around the words and just
   wiggles there: a small, lively, random-looking jiggle (mixed sine waves, own speeds) plus a
   slight tilt rock, on top of the shape morph. The wiggle size is worked out per chip from the
   free space around it, so it can never reach the letters (a comfortable gap is kept), another
   chip, the closing line, the nav or the screen edges. Uses CSS `translate`/`rotate` on .why-chip,
   so the morph and the scroll fly-out keep working. Reduced motion: nothing runs.
   Revert: delete this block. */
(function whyChipsWiggle() {
  const sec = document.querySelector("#why.why-us");
  if (!sec || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const chips = [...sec.querySelectorAll(".why-chip")];
  const lis = chips.map((c) => c.parentElement);
  const words = [...sec.querySelectorAll(".why-w, .why-u")];
  const close = sec.querySelector(".why-close");
  const pin = sec.querySelector(".why-pin") || sec;
  if (!chips.length || !words.length) return;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const R = (d) => ({ l: d.left, r: d.right, t: d.top, b: d.bottom });
  const union = (a, b) => ({ l: Math.min(a.l, b.l), r: Math.max(a.r, b.r), t: Math.min(a.t, b.t), b: Math.max(a.b, b.b) });
  // Gap between two boxes (0 if they touch or overlap).
  const gap = (a, b) => Math.max(0, Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b));
  const waves = chips.map(() => ({
    ax: rnd(1.5, 2.6), bx: rnd(0.6, 1.1), px: rnd(0, 6.3), qx: rnd(0, 6.3),
    ay: rnd(1.4, 2.4), by: rnd(0.5, 1.0), py: rnd(0, 6.3), qy: rnd(0, 6.3),
    ar: rnd(1.2, 2.0), pr: rnd(0, 6.3),
  }));
  let amp = [], running = false, start = 0, visible = false;

  function measure() {
    const savedLi = lis.map((li) => [li.style.translate, li.style.rotate, li.style.transform, li.style.transition]);
    lis.forEach((li) => { li.style.transition = "none"; li.style.translate = ""; li.style.rotate = ""; li.style.transform = "none"; });
    const keep = chips.map((c) => [c.style.translate, c.style.rotate]);
    chips.forEach((c) => { c.style.translate = ""; c.style.rotate = ""; });
    const P = pin.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(chips[0]).fontSize) || 16;
    const maxA = Math.max(6, Math.min(16, fs * 0.7));                // wiggle size cap
    const keepOff = Math.max(10, fs * 0.6);                          // comfortable gap from the letters
    const B = { l: P.left + 6, r: P.right - 6, t: P.top + 8, b: P.bottom - 6 };
    const L = words.map((w) => R(w.getBoundingClientRect())).reduce(union);
    let T = null;
    if (close) { const rg = document.createRange(); rg.selectNodeContents(close); T = R(rg.getBoundingClientRect()); }
    const rects = chips.map((c) => R(c.getBoundingClientRect()));
    amp = rects.map((r, i) => {
      // Room each way; the rock (tilt) and the morph's slight skew get a few px of margin.
      let room = Math.min(r.l - B.l, B.r - r.r, r.t - B.t, B.b - r.b) - 3;
      room = Math.min(room, gap(r, L) - keepOff);
      if (T) room = Math.min(room, gap(r, T) - 6);
      rects.forEach((o, j) => { if (j !== i) room = Math.min(room, gap(r, o) / 2 - 4); });
      return Math.max(0, Math.min(maxA, room));
    });
    lis.forEach((li, i) => { li.style.translate = savedLi[i][0]; li.style.rotate = savedLi[i][1]; li.style.transform = savedLi[i][2]; void li.offsetWidth; li.style.transition = savedLi[i][3]; });
    chips.forEach((c, i) => { c.style.translate = keep[i][0]; c.style.rotate = keep[i][1]; });
    sec.whyWiggleAmp = amp;                                          // read-only, for checking in dev tools
  }

  function frame(now) {
    if (!running) return;
    const t = (now - start) / 1000;
    const ease = Math.max(0, Math.min(1, t / 0.8));
    chips.forEach((c, i) => {
      const w = waves[i], A = amp[i] * ease;
      // Each wave pair stays within [-1, 1], so the chip never moves more than A.
      const x = A * (0.65 * Math.sin(w.ax * t + w.px) + 0.35 * Math.sin(w.bx * t + w.qx));
      const y = A * (0.65 * Math.sin(w.ay * t + w.py) + 0.35 * Math.sin(w.by * t + w.qy));
      const rot = Math.min(3, A / 4) * Math.sin(w.ar * t + w.pr);
      c.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      c.style.rotate = `${rot.toFixed(2)}deg`;
    });
    requestAnimationFrame(frame);
  }

  function begin() {
    if (running) return;
    measure();
    running = true;
    start = performance.now();
    requestAnimationFrame(frame);
  }
  const stop = () => { running = false; };

  new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      visible = e.isIntersecting;
      if (visible) setTimeout(() => { if (visible) begin(); }, 900);
      else stop();
    });
  }, { threshold: 0.6 }).observe(sec.querySelector(".why-stage") || sec);

  let rz;
  window.addEventListener("resize", () => {
    clearTimeout(rz);
    rz = setTimeout(() => { if (running) { stop(); begin(); } }, 250);
  });
})();

/* Perf (Dec 14): mark sections that are more than a screen away with .is-away, so their
   looping CSS animations pause (see "Perf" block at the end of styles.css). Visible = unchanged. */
(function pauseAway() {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle("is-away", !e.isIntersecting));
  }, { rootMargin: "100% 0px" });
  document.querySelectorAll("#why, #team, #clients, #about").forEach((s) => io.observe(s));
})();
