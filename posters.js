/* Camovra: POSTER WALL after Works (Dec 17, Davis). Styles: posters.css.
   1. SHRINK: as Works scrolls away, its video + sphere of cards hold still and shrink into
      the glossy Camovra orb (the same one the Works burst comes out of).
   2. BURST:  the orb squeezes and blows apart, and the posters fly out into a curved wall.
   3. EXPLORE: the wall stays pinned for a while. Drag it (mouse), swipe it (touch or trackpad
      sideways) or use the arrow keys; it glides and snaps to a poster. Tap/click a poster to
      see it large (arrows, swipe, Esc to close).
   Steps 1-2 are TRIGGERED (Dec 17, Davis): one scroll down from Works plays them by itself,
   one scroll up from the wall plays them back (see "TRIGGER" below).

   TO CHANGE THE POSTERS: put the files in assets/posters/ (4:5 portrait, about 800x1000 webp)
   and list them below, left to right. Square or odd-shaped posters: pad them to 4:5 first
   (the Dec 17 copies were padded with their own edge colour, so nothing gets cropped). */
(() => {
  const DIR = "assets/posters/";
  const POSTERS = [
    { src: "poster-01.webp", alt: "CJ Buildware poster: Ultimate Beauty tiles" },
    { src: "poster-18.webp", alt: "Denz Dine Out grand opening poster" },
    { src: "poster-02.webp", alt: "CJ Buildware poster: PurePour basin tap" },
    { src: "poster-03.webp", alt: "Milano Ceramica Independence Day poster" },
    { src: "poster-21.webp", alt: "Able Village World Tourism Day poster" },
    { src: "poster-04.webp", alt: "CJ Buildware poster: Soak in Style bath mixer" },
    { src: "poster-27.webp", alt: "White Dental Care Merry Christmas poster" },
    { src: "poster-23.webp", alt: "Milano Ceramica Onam poster" },
    { src: "poster-05.webp", alt: "CJ Buildware poster: Simplicity is the new luxury" },
    { src: "poster-31.webp", alt: "Vland Merry Christmas poster" },
    { src: "poster-26.webp", alt: "Launching soon poster" },
    { src: "poster-06.webp", alt: "CJ Buildware poster: FlowKraft wall-hung toilet" },
    { src: "poster-20.webp", alt: "Camovra poster: We are hiring" },
    { src: "poster-07.webp", alt: "CJ Buildware Independence Day poster" },
    { src: "poster-08.webp", alt: "CJ Buildware poster: Outlook wash basin" },
    { src: "poster-28.webp", alt: "Denz Dine Out Merry Christmas poster" },
    { src: "poster-25.webp", alt: "CJ Buildware Happy Fathers Day poster" },
    { src: "poster-09.webp", alt: "HNC Institute of Paramedical Science admission poster" },
    { src: "poster-10.webp", alt: "CJ Buildware poster: shower heads" },
    { src: "poster-11.webp", alt: "CJ Buildware poster: Adding a different perspective" },
    { src: "poster-17.webp", alt: "Milano Ceramica poster: Live the real texture" },
    { src: "poster-12.webp", alt: "HNC Healthcare Independence Day poster" },
    { src: "poster-13.webp", alt: "CJ Buildware poster: rain shower" },
    { src: "poster-24.webp", alt: "BEC Gandhi Jayanti poster" },
    { src: "poster-29.webp", alt: "C.P. Ayurveda Hospital Merry Christmas poster" },
    { src: "poster-14.webp", alt: "CJ Buildware poster: Designed for pure excellence" },
    { src: "poster-15.webp", alt: "CJ Buildware poster: Feel the Art" },
    { src: "poster-22.webp", alt: "CJ Buildware Happy Onam poster" },
    { src: "poster-16.webp", alt: "CJ Buildware poster: Trim rim collection" },
    { src: "poster-30.webp", alt: "CJ Buildware Merry Christmas poster" },
  ];
  const START = 8;   // the poster in the middle when the wall first opens (0 = first)

  // Scroll lengths, in screen heights: the burst, then how long the wall stays pinned to play with
  const LEN = { BURST: 0.6, HOLD: 1.0 };

  /* Wall shape (fitted to Davis's reference): the posters stand on the inside of a big
     cylinder; you look in from near its front edge, so the middle ones are far and small and
     the side ones close, big and turned toward you. All sizes are shares of U (~screen width). */
  const GEO = {
    STEP: 32,      // degrees between posters
    R: 0.248,      // cylinder radius
    P: 1.72,       // camera distance (x R)
    D: -0.56,      // cylinder centre offset (x R); negative = nearer to you
    H: 0.16,       // poster height
    ASPECT: 0.8,   // 4:5
    RADIUS: 0.012, // corner rounding
    FIT_H: 1.9,    // U is never more than this x the screen height under the nav (cards stay on screen)
    PHONE_U: 5.4,  // phones: U = this x screen width (one big poster + the edges of its neighbours; was 3.6)
    FADE_TO: 146,  // degrees: posters further round than this are hidden
  };
  const DRAG = { FRICTION: 0.92, SNAP: 0.14, RUBBER: 0.35 };

  const section = document.querySelector(".posters");
  if (!section) return;
  const html = document.documentElement;
  const works = document.getElementById("works");
  const scene = works && works.querySelector(".ws-scene");
  const main = works && works.querySelector(".ws-main");
  const wsWorld = works && works.querySelector(".ws-world");
  // the client card and the arrows fade away while the sphere shrinks (looked up late: works.js builds .ws-info)
  const extras = () => works ? works.querySelectorAll(".ws-info, .ws-nav") : [];
  const view = section.querySelector(".ps-view");
  const world = section.querySelector(".ps-world");
  const hint = section.querySelector(".ps-hint");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = POSTERS.length;
  // the wall loops (Dec 17, Davis: "no need an end, put it in loop"): offsets wrap round the list
  const wrap = (x) => x - N * Math.round(x / N);
  const mod = (i) => ((i % N) + N) % N;

  /* ---------- drag / swipe state ---------- */
  let pos = START;        // which poster is in the middle (fractional while moving)
  let vel = 0, target = null, dragging = false, moved = false, animating = false;
  let burstDone = false;

  /* ---------- the posters ---------- */
  const cards = POSTERS.map((p, i) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "ps-card";
    el.setAttribute("aria-label", `Open poster ${i + 1} of ${N}: ${p.alt}`);
    const img = document.createElement("img");
    img.src = DIR + p.src;
    img.alt = "";
    img.decoding = "async";
    img.loading = "lazy";
    img.draggable = false;
    el.appendChild(img);
    world.appendChild(el);
    el.addEventListener("click", (e) => { if (moved) { e.preventDefault(); return; } openBox(i); });
    el.addEventListener("focus", () => { const d = wrap(i - pos); if (Math.abs(d) > 0.5) glideTo(Math.round(pos + d)); });
    // (capped at 4 = the edge of the screen, so posters further round are fully in place when you swipe to them)
    // burst order: centre first, then outwards, with a little randomness; alternate spin
    return { el, i, delay: Math.min(4, Math.abs(wrap(i - START))) * 0.07 + Math.random() * 0.05, spin: (i % 2 ? -1 : 1) * (18 + Math.random() * 14) };
  });

  /* ---------- the Camovra orb (same look as the Works burst orb, styles from works.css) ---------- */
  const orb = document.createElement("div");
  orb.className = "ws-orb ps-orb";
  orb.setAttribute("aria-hidden", "true");
  orb.innerHTML = '<span class="ws-orb-logo"></span><span class="ws-orb-shine"></span>';
  const logo = document.querySelector(".site-header .brand-mark");
  if (logo) { const copy = logo.cloneNode(true); copy.removeAttribute("class"); orb.firstChild.appendChild(copy); }
  else orb.firstChild.textContent = "CAMOVRA";
  // Dec 21 (Davis "remove that black sphere completely"): the orb is no longer added; Works shrinks
  // to the middle and the posters burst out of that point. true brings it back.
  const SHOW_ORB = false;
  if (SHOW_ORB) document.body.appendChild(orb);

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const outBack = (x) => { const c1 = 1.35, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  // Dec 25: vh = the CSS 100svh (camovraVH in index.html), never window.innerHeight, which an iPhone can
  // report far too big while loading: that moved the Works video over the hero and piled up "More" / "from us".
  const screenH = () => (window.camovraVH ? window.camovraVH() : window.innerHeight);
  let vh = screenH(), headH = 84, U = 1000, Rpx = 248, stepPx = 150;
  const size = () => {
    vh = screenH();
    const vw = html.clientWidth;
    headH = view.offsetTop || 84;
    const avail = vh - headH;
    U = vw < 700 ? Math.min(vw * GEO.PHONE_U, avail * 2.7) : Math.min(vw, avail * GEO.FIT_H);
    Rpx = GEO.R * U;
    const h = GEO.H * U;
    const s = GEO.STEP * Math.PI / 180;
    stepPx = Rpx * GEO.P * Math.sin(s) / (GEO.P + GEO.D + Math.cos(s));   // screen distance of one poster near the middle
    section.style.setProperty("--ps-p", (GEO.P * Rpx).toFixed(1) + "px");
    section.style.setProperty("--ps-h", h.toFixed(1) + "px");
    section.style.setProperty("--ps-w", (h * GEO.ASPECT).toFixed(1) + "px");
    section.style.setProperty("--ps-r", (GEO.RADIUS * U).toFixed(1) + "px");
    // free space above / below the middle poster, for the "more" / "from us" words
    const midH = h * GEO.P / (GEO.P + GEO.D + 1);
    section.style.setProperty("--ps-gap", Math.max(40, (avail - midH) / 2).toFixed(1) + "px");
    orb.style.setProperty("--ps-orb", Math.round(Math.min(220, vw * 0.36, avail * 0.3)) + "px");
    section.style.height = "calc(" + ((1 + LEN.BURST + LEN.HOLD) * 100).toFixed(0) + " * var(--one-svh, 1svh))";   // Dec 28: pinned screen height on iPhone Chrome (index.html)
  };

  const clearWorks = () => {
    if (!scene) return;
    scene.style.translate = scene.style.scale = scene.style.transformOrigin = "";
    main.style.translate = main.style.scale = "";
    extras().forEach((el) => { el.style.filter = ""; });
  };

  const render = () => {
    const top = section.getBoundingClientRect().top;
    const pre = reduce ? 1 : clamp((vh - top) / vh);        // 0 while Works fills the screen, 1 once the wall is pinned
    const after = Math.max(0, -top) / vh;                    // screens scrolled since the wall pinned
    const burst = reduce ? 1 : clamp(after / LEN.BURST);
    burstDone = burst >= 0.95;   // Dec 18: was >= 1, so a 1-2px nudge up after landing made the wall ignore swipes/drags
    section.classList.toggle("is-ready", burstDone);
    // "more" / "from us" come in with the burst and go out with it
    section.style.setProperty("--ps-in", easeInOut(clamp((burst - 0.35) / 0.5)).toFixed(3));

    /* 1. shrink the Works sphere + video into the orb, holding them still (and moving them
          to the wall's centre) while the Works page scrolls away */
    const wallY = headH + (vh - headH) / 2;
    if (scene && main && wsWorld && !reduce) {
      if (pre <= 0) clearWorks();
      else if (pre >= 1) { clearWorks(); scene.style.scale = main.style.scale = "0"; }
      else {
        const wTop = works.getBoundingClientRect().top;
        const sphereY = wsWorld.offsetTop;                   // sphere centre inside Works
        const e = easeInOut(clamp(pre / 0.85));
        const ty = -wTop + (wallY - sphereY) * e;
        const s = Math.max(0, 1 - e);
        scene.style.transformOrigin = `50% ${sphereY}px`;
        scene.style.translate = `0 ${ty.toFixed(1)}px`;
        scene.style.scale = s.toFixed(4);
        main.style.translate = `0 ${ty.toFixed(1)}px`;
        main.style.scale = s.toFixed(4);
        const f = 1 - clamp(pre / 0.3);
        extras().forEach((el) => { el.style.filter = f < 1 ? `opacity(${f.toFixed(3)})` : ""; });
      }
    }

    /* the orb: grows in as the cards shrink into it, squeezes, then blows apart as the posters come out */
    if (!reduce && SHOW_ORB) {
      const grow = easeInOut(clamp((pre - 0.35) / 0.5));
      const squeeze = clamp(burst / 0.08);
      const blow = clamp((burst - 0.08) / 0.16);
      const sc = grow * (1 - 0.12 * squeeze * (1 - blow)) * (1 + 0.9 * blow);
      const op = grow * (1 - blow);
      orb.style.top = wallY.toFixed(1) + "px";
      orb.style.transform = `scale(${sc.toFixed(3)})`;
      orb.style.opacity = op.toFixed(3);
      orb.style.visibility = op > 0.002 ? "visible" : "hidden";
    }

    /* 2 + 3. the wall */
    for (const k of cards) {
      const th = -wrap(k.i - pos) * GEO.STEP;   // list order = left to right on screen, looping
      const a = Math.abs(th);
      // fade the ones swinging round past the side of the screen; never draw the far side of the ring
      let op = clamp((GEO.FADE_TO - a) / 18);
      let tf;
      const t = clamp((burst - 0.06 - k.delay) / 0.6);
      if (t >= 1) {
        tf = `translateZ(${(-GEO.D * Rpx).toFixed(1)}px) rotateY(${th.toFixed(2)}deg) translateZ(${(-Rpx).toFixed(1)}px)`;
      } else {
        const e = outBack(t);
        const sc = 0.12 + 0.88 * Math.min(1, e);
        tf = `translateZ(${(-GEO.D * Rpx).toFixed(1)}px) rotateY(${(th * e).toFixed(2)}deg) translateZ(${(-Rpx * e).toFixed(1)}px) rotateZ(${(k.spin * (1 - t)).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        op *= clamp(t * 5);
      }
      if (op <= 0.001) {
        if (k.vis !== false) { k.el.style.visibility = "hidden"; k.el.tabIndex = -1; k.vis = false; }
        continue;
      }
      if (k.vis !== true) { k.el.style.visibility = ""; k.el.tabIndex = 0; k.vis = true; }
      k.el.style.opacity = op.toFixed(3);
      k.el.style.transform = tf;
    }
  };

  /* ---------- glide + snap ---------- */
  const tick = () => {
    if (!dragging) {
      if (target === null && Math.abs(vel) > 0.002) {
        pos += vel; vel *= DRAG.FRICTION;
      } else {
        if (target === null) target = Math.round(pos);
        const d = target - pos;
        pos += d * DRAG.SNAP;
        vel = 0;
        if (Math.abs(d) < 0.001) { pos = target; target = null; animating = false; render(); return; }
      }
    }
    render();
    requestAnimationFrame(tick);
  };
  const kick = () => { if (!animating) { animating = true; requestAnimationFrame(tick); } };
  const glideTo = (i) => { target = i; vel = 0; kick(); };
  const rubber = (p) => p;   // no ends any more (loop)

  const seen = () => { if (hint) hint.classList.add("is-used"); };

  // mouse + touch drag (vertical touch still scrolls the page: touch-action pan-y in the CSS)
  let startX = 0, startY = 0, startPos = 0, lastX = 0, lastT = 0, pid = null;
  view.addEventListener("pointerdown", (e) => {
    if (!burstDone || (e.pointerType === "mouse" && e.button !== 0)) return;
    pid = e.pointerId; startX = lastX = e.clientX; startY = e.clientY; startPos = pos; lastT = performance.now();
    moved = false; dragging = false;
  });
  view.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!dragging) {
      // Dec 18: a sideways drag that starts a little diagonal still counts as sideways
      if (Math.abs(dx) < 6 || Math.abs(dx) * 2 < Math.abs(dy)) { if (Math.abs(dy) > 24) pid = null; return; }
      dragging = moved = true; target = null; seen();
      try { view.setPointerCapture(pid); } catch (err) { /* pointer already gone */ }
      section.classList.add("is-dragging");
    }
    const now = performance.now();
    const v = -(e.clientX - lastX) / stepPx / Math.max(1, now - lastT) * 16;   // posters per frame
    vel = vel * 0.5 + v * 0.5;
    lastX = e.clientX; lastT = now;
    pos = rubber(startPos - dx / stepPx);
    kick();
  });
  const endDrag = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    if (!dragging) return;
    dragging = false;
    section.classList.remove("is-dragging");
    if (performance.now() - lastT > 80) vel = 0;
    // land on the poster the throw would reach
    glideTo(Math.round(pos + vel / (1 - DRAG.FRICTION)));
    setTimeout(() => { moved = false; }, 0);
  };
  view.addEventListener("pointerup", endDrag);
  view.addEventListener("pointercancel", endDrag);

  // One axis per wheel gesture (Dec 18, Davis: "swipe right goes one page up"). A trackpad
  // swipe often starts with a tiny diagonal tick (e.g. x -1, y -1), which used to count as
  // "scroll up" and sent the page back to Works. Now the first ~8px decide the gesture's
  // axis and it stays locked until the fingers (and their momentum) stop for 200ms.
  let gT = 0, gX = 0, gY = 0, gAxis = null, gEv = null;
  const axisOf = (e) => {
    if (e.shiftKey) return "x";
    if (gEv === e) return gAxis;
    gEv = e;
    const now = performance.now();
    if (now - gT > 200) { gX = 0; gY = 0; gAxis = null; }
    gT = now;
    const k = e.deltaMode === 1 ? 16 : 1;
    const ax = Math.abs(e.deltaX) * k, ay = Math.abs(e.deltaY) * k;
    if (!gAxis) {
      gX += ax; gY += ay;
      if (gX + gY >= 8) gAxis = gX * 2 >= gY ? "x" : "y";
    } else if (gAxis === "x" && ay >= 4 && ay > ax * 2) {
      gAxis = "y";   // Dec 22 (Davis "mid-swipe I can't scroll down, it stutters"): a clear up/down move takes over at once, even during the swipe's momentum
    } else if (gAxis === "y" && ax >= 4 && ax > ay * 2) {
      gAxis = "x";   // and a clear sideways move takes over from a scroll the same way
    }
    return gAxis;   // null = not sure yet
  };

  // trackpad sideways swipe / shift+wheel
  let wheelT = null;
  view.addEventListener("wheel", (e) => {
    if (!burstDone) return;
    const dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
    if (axisOf(e) !== "x") return;   // vertical (or not sure yet): the page / trigger handles it
    e.preventDefault();
    seen();
    target = null; vel = 0;
    pos = rubber(pos + dx / stepPx * 0.6);
    render();
    clearTimeout(wheelT);
    wheelT = setTimeout(() => glideTo(Math.round(pos)), 140);
  }, { passive: false });

  // keyboard: arrows move the wall while a poster has focus
  section.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const to = Math.round(target ?? pos) + (e.key === "ArrowRight" ? 1 : -1);
    glideTo(to); cards[mod(to)].el.focus({ preventScroll: true });
  });

  /* ---------- big view (lightbox) ---------- */
  const box = document.createElement("div");
  box.className = "ps-box";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Poster");
  box.hidden = true;
  box.innerHTML = `
    <img class="ps-box-img" alt="">
    <button class="ps-box-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="ps-box-prev" type="button" aria-label="Previous poster"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="ps-box-next" type="button" aria-label="Next poster"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <span class="ps-box-count" aria-live="polite"></span>`;
  document.body.appendChild(box);
  const boxImg = box.querySelector(".ps-box-img");
  const boxCount = box.querySelector(".ps-box-count");
  let boxI = 0, lastFocus = null;
  const showBox = (i) => {
    boxI = (i + N) % N;
    boxImg.src = DIR + POSTERS[boxI].src;
    boxImg.alt = POSTERS[boxI].alt;
    boxCount.textContent = `${String(boxI + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`;
    glideTo(Math.round(pos + wrap(boxI - pos)));   // the wall follows, so closing lands on the same poster
  };
  function openBox(i) {
    lastFocus = document.activeElement;
    showBox(i);
    box.hidden = false;
    html.classList.add("ps-box-open");
    requestAnimationFrame(() => box.classList.add("is-open"));
    box.querySelector(".ps-box-close").focus({ preventScroll: true });
  }
  const closeBox = () => {
    box.classList.remove("is-open");
    html.classList.remove("ps-box-open");
    setTimeout(() => { box.hidden = true; }, reduce ? 0 : 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  box.querySelector(".ps-box-close").addEventListener("click", closeBox);
  box.querySelector(".ps-box-prev").addEventListener("click", () => showBox(boxI - 1));
  box.querySelector(".ps-box-next").addEventListener("click", () => showBox(boxI + 1));
  box.addEventListener("click", (e) => { if (e.target === box) closeBox(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeBox();
    else if (e.key === "ArrowLeft") showBox(boxI - 1);
    else if (e.key === "ArrowRight") showBox(boxI + 1);
    else if (e.key === "Tab") {   // keep focus inside
      const f = [...box.querySelectorAll("button")];
      const at = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  // swipe between posters in the big view (phones)
  let bx = null, by = 0;
  box.addEventListener("touchstart", (e) => { if (e.touches.length === 1) { bx = e.touches[0].clientX; by = e.touches[0].clientY; } }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (bx === null) return;
    const dx = e.changedTouches[0].clientX - bx, dy = e.changedTouches[0].clientY - by;
    bx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) showBox(boxI + (dx < 0 ? 1 : -1));
  });

  /* ---------- TRIGGER (Dec 17, Davis): one scroll plays the whole move ----------
     From Works, one scroll down (wheel, trackpad, swipe or key) plays the shrink into the orb
     and the burst into the wall by itself. From the wall (where it lands), one scroll up plays
     it back to Works. The page is moved for you; the momentum left over is swallowed.
     Scrolling inside the wall's pinned part and on to Services is normal. */
  const MOVE = { DOWN_MS: 1300, UP_MS: 1000 };   // Dec 21 (Davis "make it fast"): was 2600 / 1900
  const secTop = () => section.getBoundingClientRect().top;
  const worksRest = () => window.scrollY + secTop() - vh;                  // Works fills the screen
  const wallRest = () => window.scrollY + secTop() + LEN.BURST * vh;       // the wall has just landed
  const canDown = () => { const t = secTop(); return t > -LEN.BURST * vh + 6 && t <= vh + 6; };
  const canUp = () => { const t = secTop(); return t >= -LEN.BURST * vh - 6 && t < vh - 6; };
  let gliding = false;
  const easeSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
  const glide = (to, ms) => {
    if (gliding || window.camovraGliding) return;   // Dec 26: one glide at a time on the whole page (works.js glides too)
    const from = window.scrollY;
    if (Math.abs(to - from) < 2) return;
    if (reduce) { window.scrollTo({ top: to, behavior: "instant" }); render(); return; }
    gliding = true; window.camovraGliding = true;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      window.scrollTo({ top: from + (to - from) * easeSine(k), behavior: "instant" });
      render();
      if (k < 1) return requestAnimationFrame(step);
      gliding = false; window.camovraGliding = false;
      coolDown();
    };
    requestAnimationFrame(step);
  };
  // swallow the trackpad's leftover momentum after a move (a new, growing scroll goes through)
  let cool = false, coolT = null, coolPrev = 0, coolEnd = 0, coolDir = 0;
  const coolDown = () => {
    if (!cool) { coolPrev = 1e9; coolEnd = performance.now() + 1500; }
    cool = true;
    clearTimeout(coolT);
    coolT = setTimeout(() => { cool = false; }, 200);
  };
  const go = (down) => {
    coolDir = down ? 1 : -1;
    if (down) glide(wallRest(), MOVE.DOWN_MS); else glide(worksRest(), MOVE.UP_MS);
  };
  /* Works must finish its own intro first (tagline + first burst). Until then a scroll down
     at Works is held, so the page never half-scrolls or jumps on to the posters early. */
  // Dec 21 (Davis "make it fast"): with the video rows (html.works-strip) the 2s card burst is not shown,
  // so only the tagline and the rows sliding in hold the page; it no longer waits out is-bursting.
  const worksBusy = () => !!works && (html.classList.contains("tagline-on") || works.classList.contains("is-waiting") || (works.classList.contains("is-bursting") && !html.classList.contains("works-strip")));
  const atWorks = () => { const t = secTop(); return t > vh - 6 && t <= vh + 6; };
  // only a NEW scroll gesture triggers: the tail of an earlier flick (trackpad momentum,
  // e.g. from the hero -> Works glide) never does
  let wLastT = 0, wLastA = 0, wFalling = false;
  const freshWheel = (e) => {
    const now = performance.now(), a = Math.abs(e.deltaY);
    const fresh = now - wLastT > 300 || (wFalling && a >= 8 && a > wLastA * 1.6);
    wFalling = a < wLastA || (wFalling && a === wLastA);
    wLastT = now; wLastA = a;
    return fresh;
  };
  const onWheel = (e) => {
    if (html.classList.contains("ps-box-open") || e.ctrlKey) return;
    if (gliding) { e.preventDefault(); return; }
    const ax = axisOf(e);
    if (ax === "x") return;                                 // sideways = the wall's own swipe
    if (ax === null) {                                      // not sure yet: hold the page at the two stops
      if ((e.deltaY > 0 && canDown()) || (e.deltaY < 0 && canUp())) e.preventDefault();
      return;
    }
    const fresh = freshWheel(e);
    if (e.defaultPrevented) return;                         // works.js / the tagline used it
    if (worksBusy()) { if (e.deltaY > 0 && atWorks()) e.preventDefault(); return; }
    if (!fresh) {                                           // leftover momentum: hold the page still at the two stops
      if ((e.deltaY > 0 && canDown()) || (e.deltaY < 0 && canUp())) e.preventDefault();
      return;
    }
    if (cool) {
      const a = Math.abs(e.deltaY), dir = Math.sign(e.deltaY);
      if (dir !== coolDir || (performance.now() > coolEnd && a >= 4) || (a > coolPrev * 1.5 && a >= 6)) { cool = false; clearTimeout(coolT); }
      else { coolPrev = a; e.preventDefault(); coolDown(); return; }
    }
    if (e.deltaY > 0 && canDown()) { e.preventDefault(); go(true); }
    else if (e.deltaY < 0 && canUp()) { e.preventDefault(); go(false); }
  };
  // Dec 26: tHeld = this swipe started a move, so it stays held until the finger lifts (its leftover
  // movement used to nudge the page off the stop, and the next swipe then fought the phone's own scroll)
  let tY = null, tX = 0, tSide = false, tHeld = false;
  const onTouchStart = (e) => { tSide = false; tHeld = false; tY = e.touches.length === 1 ? e.touches[0].clientY : null; tX = tY === null ? 0 : e.touches[0].clientX; };
  const onTouchEnd = () => { tHeld = false; };
  // Dec 18: while the wall is up, a sideways touch moves only the posters (the page must not pan up/down with it)
  const wallUp = () => burstDone && secTop() > -(LEN.BURST + LEN.HOLD) * vh;
  const onTouchMove = (e) => {
    if (gliding || tHeld) { if (e.cancelable) e.preventDefault(); return; }
    if (tSide) { if (e.cancelable) e.preventDefault(); return; }
    if (tY === null || html.classList.contains("ps-box-open") || e.defaultPrevented) return;
    const dy = tY - e.touches[0].clientY, dx = tX - e.touches[0].clientX;
    if (Math.hypot(dx, dy) < 24) {                           // Dec 18: decide the axis once the finger has moved a bit;
      if (((dy > 0 && canDown()) || (dy < 0 && canUp())) && e.cancelable) e.preventDefault();   // until then the page holds still at the stops
      return;
    }
    if (Math.abs(dx) * 2 >= Math.abs(dy)) {                 // sideways touch = the wall's drag, for the whole touch
      tY = null;
      if (wallUp()) { tSide = true; if (e.cancelable) e.preventDefault(); }
      return;
    }
    if (worksBusy()) { if (dy > 0 && atWorks() && e.cancelable) e.preventDefault(); return; }
    const down = dy > 0 && canDown();
    if (!down && !(dy < 0 && canUp())) return;
    // Dec 26: if the phone already scrolls the page itself, never glide on top of it (they fought:
    // the page jumped back and forth); settle() finishes the move once that scroll stops
    if (!e.cancelable) { tY = null; return; }
    e.preventDefault(); tY = null; tHeld = true; go(down);
  };
  const onKey = (e) => {
    if (html.classList.contains("ps-box-open") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
    const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
    if (gliding && (down || up)) { e.preventDefault(); return; }
    if (e.defaultPrevented) return;
    if (worksBusy()) { if (down && atWorks()) e.preventDefault(); return; }
    if (down && canDown()) { e.preventDefault(); go(true); }
    else if (up && canUp()) { e.preventDefault(); go(false); }
  };
  // stopped half way (scrollbar drag, a jump)? finish the move in the direction you were going
  let lastY = window.scrollY, lastDir = 1, settleT = null;
  const settle = () => {
    if (gliding || worksBusy()) return;
    const t = secTop();
    if (t > -LEN.BURST * vh + 6 && t < vh - 6) go(lastDir > 0);
  };

  /* ---------- run only near the screen ---------- */
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    if (y !== lastY) { lastDir = y > lastY ? 1 : -1; lastY = y; }
    clearTimeout(settleT);
    if (!gliding) settleT = setTimeout(settle, 200);
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; render(); });
  };
  const listen = (on) => {
    const fn = on ? "addEventListener" : "removeEventListener";
    window[fn]("scroll", onScroll, { passive: true });
    window[fn]("wheel", onWheel, { passive: false });
    window[fn]("touchstart", onTouchStart, { passive: true });
    window[fn]("touchmove", onTouchMove, { passive: false });
    window[fn]("touchend", onTouchEnd, { passive: true });
    window[fn]("touchcancel", onTouchEnd, { passive: true });
    window[fn]("keydown", onKey);
    tHeld = false;
  };
  let listening = false;
  new IntersectionObserver((entries) => {
    const on = entries[0].isIntersecting;
    if (on !== listening) { listening = on; listen(on); }
    render();   // when leaving: one last frame puts Works back / hides the orb
  }, { rootMargin: "100% 0px 100% 0px" }).observe(section);

  let rs = null;
  window.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { size(); render(); }, 120); });
  // Dec 25: also re-measure whenever the pinned stage (100svh) really changes height, even if the
  // browser sends no resize event (iPhone browsers that lay the page out at another size first)
  const stage = section.querySelector(".ps-stage");
  if (stage && "ResizeObserver" in window) {
    let stageH = stage.offsetHeight;
    new ResizeObserver(() => { const h = stage.offsetHeight; if (h !== stageH) { stageH = h; size(); render(); } }).observe(stage);
  }
  size();
  render();
})();
