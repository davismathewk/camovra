/* Camovra: Works section, "showcase" (Dec 16, Davis)
   One video plays in the middle. All the works sit around it on a slowly turning 3D
   sphere (cards on the far side are smaller, blurrier and darker). Moving the mouse tilts
   the sphere; clicking a card puts that video in the middle.
   Old ring version: backups/works-before-showcase/

   =====================================================================
   ADD YOUR VIDEOS HERE: one line per video, in the order you want them.
     title    : used for screen readers and the counter announcement (required)
     category : optional label
     poster   : still image, e.g. "works/posters/cafe.webp"
     video    : the video file, e.g. "works/videos/cafe.mp4" (optional)
     company  : client name shown on the right while it plays (Dec 17, Davis)
     place    : client location shown under the name; leave "" until known (shows a placeholder)
   The first line is the one playing when the page loads.
   ===================================================================== */
/* Dec 20 (Davis, reference "make the second page like this, videos instead of photos"): STRIP = true
   hides the sphere and shows two rows of playing videos (top row hanging down, bottom row standing up)
   with a small title in the middle; built by works-strip.js / works-strip.css. Clicking a video opens
   it in the middle with sound (the player below). STRIP = false = the ball/ring view again. */
const STRIP = true;
if (STRIP) document.documentElement.classList.add("works-strip");

const WORKS = [
  { title: "Showroom walkthrough",      category: "Brand reel",    poster: "works/posters/work-02.webp", video: "works/videos/work-02.mp4",
    company: "Milano Ceramica", place: "Trichambaram, Taliparamba" },
  { title: "Gokulam Grand",             category: "Hotel reel",    poster: "works/posters/work-01.webp", video: "works/videos/work-01.mp4",
    company: "Gokulam Grand", place: "Kushalnagar" },
  { title: "CJ Buildware Diwali offer", category: "Festive ad",    poster: "works/posters/work-03.webp", video: "works/videos/work-03.mp4",
    company: "CJ Buildware", place: "Kushalnagar, Karnataka" },
  { title: "Gokulam Grand Resort",      category: "Hotel reel",    poster: "works/posters/work-04.webp", video: "works/videos/work-04.mp4",
    company: "Gokulam Grand Resort", place: "Coorg" },
  { title: "CJ Buildware showroom",     category: "Showroom reel", poster: "works/posters/work-05.webp", video: "works/videos/work-05.mp4",
    company: "CJ Buildware", place: "Kushalnagar, Karnataka" },
  // Dec 17 (Davis added more videos): web copies of the originals in works/videos, 480x854; the two wide ones are cropped to the centre
  { title: "American Standard",         category: "Brand reel",    poster: "works/posters/work-06.webp", video: "works/videos/work-06.mp4",
    company: "Milano Ceramica", place: "" },
  { title: "Milano Ceramica",           category: "Brand reel",    poster: "works/posters/work-07.webp", video: "works/videos/work-07.mp4",
    company: "Milano Ceramica", place: "" },
  { title: "Dine Out restaurant",       category: "Restaurant reel", poster: "works/posters/work-08.webp", video: "works/videos/work-08.mp4",
    company: "Denz Dine Out", place: "" },
  { title: "Able Village",              category: "Resort reel",   poster: "works/posters/work-09.webp", video: "works/videos/work-09.mp4",
    company: "Able Village", place: "Taliparamba" },
];

/* Sphere settings. CARDS = how many cards sit on the sphere (videos repeat to fill it).
   SPIN = seconds for one full turn. BAND = how far toward the poles cards go (1 = all the way). */
/* ALL OFF-WHITE switch (Dec 16, Davis "same off white background to all the pages, I'll change it later").
   true  = every page off-white (Works, Services, Our Team, Clients); the black look is kept, just switched off.
   false = back to the black Works -> Our Team with the fade to off-white. */
const ALL_LIGHT = true;
if (ALL_LIGHT) document.documentElement.classList.add("all-light");

const SPHERE = { CARDS: 30, SPIN: 70, BAND: 0.94, SIZE: 0.88 };   // SIZE: whole ball scale (Dec 16, Davis "a little smaller"; 1 = before)   // Dec 16: more cards, closer to the poles, so the ball visibly closes top and bottom

(function works() {
  "use strict";

  const section = document.getElementById("works");
  if (!section) return;
  const scene = section.querySelector(".ws-scene");
  const world = section.querySelector(".ws-world");
  const main = section.querySelector(".ws-main");
  const video = section.querySelector(".ws-main video");
  const countEls = section.querySelectorAll(".ws-count");
  const live = section.querySelector(".works-live");
  // Client name + location on the right of the playing video (Dec 17, Davis). Built here so
  // index.html stays as it is; styles at the end of works.css ("Client info panel").
  const info = document.createElement("div");
  info.className = "ws-info";
  info.setAttribute("aria-hidden", "true");   // the live region already announces the change
  info.innerHTML = '<p class="ws-info-k"><span class="ws-info-dot"></span><span class="ws-info-cat"></span></p>'
    + '<h3 class="ws-info-co"></h3>'
    + '<p class="ws-info-loc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg><span></span></p>';
  section.appendChild(info);
  const infoCat = info.querySelector(".ws-info-cat"), infoCo = info.querySelector(".ws-info-co"), infoLoc = info.querySelector(".ws-info-loc span");
  const items = WORKS.filter((w) => w && w.title);
  const N = items.length;
  if (!scene || !world || !main || !video || !N) return;

  const pad = (n) => String(n).padStart(2, "0");
  const mod = (a, n) => ((a % n) + n) % n;
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceMQ.matches;
  let cur = 0;
  let inView = false;
  let sound = false;   // true once the visitor clicked the video (sound on)

  /* ---------- Cards on the sphere ----------
     Points spread evenly over a ball (a "Fibonacci sphere": like seeds in a sunflower,
     each one a golden-angle turn from the last). Cards always face you (billboards), so
     every thumbnail stays readable while the ball turns. */
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  const pts = Array.from({ length: SPHERE.CARDS }, (_, k) => {
    const y = (1 - (2 * (k + 0.5)) / SPHERE.CARDS) * SPHERE.BAND;   // -BAND..BAND, top to bottom
    const r = Math.sqrt(1 - y * y);
    return { x: Math.cos(k * GOLD) * r, y, z: Math.sin(k * GOLD) * r };
  });
  /* Every card plays its video (Dec 16, Davis). Instead of 24 <video> players, each work
     has ONE hidden muted player, and every card is a small canvas that copies the current
     frame from it (~30 times a second). Analogy: one TV station, many small TV sets.
     Until a video has loaded, the card shows its poster. All of it stops off screen. */
  const sources = items.map((it) => {
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    if (it.video) v.src = it.video;
    const img = new Image();
    img.decoding = "async";
    img.src = it.poster;
    return { v, img };
  });
  const cards = pts.map((p, k) => {
    const i = k % N;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ws-float";
    b.tabIndex = -1;  // keyboard users have the arrows; these are extra mouse targets
    b.dataset.index = String(i);
    b.setAttribute("aria-label", `Play ${items[i].title}`);
    const cv = document.createElement("canvas");
    cv.width = 144; cv.height = 256;   // resized in size()
    b.appendChild(cv);
    world.appendChild(b);
    return { el: b, p, i, k, cv, ctx: cv.getContext("2d"), blur: -1, op: -1 };   // k = card number (Dec 20, flat layout)
  });
  // Draw the source (video frame, or the poster until the video has a frame) cropped to 9:16.
  const draw = (c) => {
    const s = sources[c.i];
    const src = s.v.readyState >= 2 ? s.v : (s.img.complete && s.img.naturalWidth ? s.img : null);
    if (!src) return;
    const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
    const W = c.cv.width, H = c.cv.height;
    const sc = Math.max(W / sw, H / sh);
    const dw = sw * sc, dh = sh * sc;
    c.ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  };
  const playSources = (on) => sources.forEach((s) => {
    if (on) { s.v.preload = "auto"; s.v.play().catch(() => {}); } else s.v.pause();
  });

  let R = 400, SX = 1, ringX = 300, ringY = 200;   // SX = sideways stretch of the ball   // sphere radius in px, set from the screen size
  const size = () => {
    const w = scene.clientWidth;
    // the scene now runs up behind the nav, so size the sphere from the space below it
    const h = section.clientHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0);
    // Dec 16 (Davis: "end the sphere"): the whole ball fits on the screen, so its curved
    // bottom (and top) can be seen instead of being cut off.
    // The ball hangs a little below the page into the black space under it, so when you
    // scroll on, its curved bottom is the last thing you see of Works.
    R = w < 700 ? Math.min(w * 0.62, h * 0.5) : Math.min(w * 0.42, h * 0.6);
    // Dec 16 (Davis: "more expanded to the left and right"): the ball is stretched sideways,
    // up to ~46% of the screen width each side on desktop.
    SX = w < 700 ? 1.12 : Math.max(1, Math.min(1.8, (w * 0.46) / R));
    R *= SPHERE.SIZE;   // shrink the whole ball (sideways stretch kept)
    scene.style.perspective = Math.round(R * 3.2) + "px";
    const cw = Math.round(R * 0.22);
    section.style.setProperty("--card", cw + "px");
    // flat 2D ring (Dec 20): just outside the middle video's sides, short enough that the top and
    // bottom of the ring pass BEHIND the video, and never past the screen edge
    const mw = main.offsetWidth || cw * 3.4, mh = main.offsetHeight || cw * 6;
    ringX = Math.min(mw / 2 + cw * 1.6, w / 2 - cw * 0.6 - 8) / SX;   // divided by SX: the render multiplies it back
    ringY = Math.max(0, mh / 2 - (cw * 16 / 9) / 2 - 4);   // top/bottom cards fully hidden behind the video
    const px = Math.min(200, Math.round(cw * 1.4 * Math.min(2, window.devicePixelRatio || 1)));
    cards.forEach((c) => { c.cv.width = px; c.cv.height = Math.round(px * 16 / 9); draw(c); });
  };

  let frame = false;
  let spin = 0, tx = 0, ty = 0, rx = 0, ry = 0, last = 0, raf = null;
  let sw = 0, swT = 0, kick = 0, scrollBusy = 0;   // swipe: extra sphere turn that follows the fingers, and the push after a change

  /* ---------- Burst intro (Dec 16, Davis) ----------
     The first time Works fills the screen after the page loads, only the middle video is
     there; it pops in, gives a small pulse, and all the cards burst out of it into the
     sphere, overshoot a touch and settle, while the sphere spins fast and slows to its
     normal turn. Once per page load; skipped with reduced motion.
     Analogy: a firework shell (the video) that opens into a ball of sparks (the cards). */
  // ORB = how long the small Camovra sphere shows before it bursts (ms).
  // Dec 21 (Davis "remove that black sphere completely"): SHOW_ORB = false = no black Camovra ball;
  // the cards/rows come straight in as the tagline letters meet. true + DELAY 1550 brings it back
  // (backup backups/before-no-black-orb).
  const SHOW_ORB = false;
  const BURST = { ORB: 1350, DELAY: SHOW_ORB ? 1550 : 450, STAGGER: 22, DUR: 1500, SPIN_MS: 2600, SPIN_BOOST: 9 };
  let burst = reduce ? "done" : "wait";   // "wait" | start time (ms) | "done"
  if (burst === "wait") section.classList.add("is-waiting");
  const order = cards.map((_, k) => k).sort(() => Math.random() - 0.5);   // random burst order
  order.forEach((k, n) => { cards[k].delay = BURST.DELAY + n * BURST.STAGGER; });
  const outBack = (x) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  /* The small Camovra sphere (Dec 16, Davis): a glossy 3D-looking ball with the Camovra logo
     turning on its face. It grows in, turns for a moment, squeezes, then blows apart and the
     cards fly out of it. The logo is a copy of the one in the nav. */
  const makeOrb = () => {
    const orb = document.createElement("div");
    orb.className = "ws-orb";
    orb.setAttribute("aria-hidden", "true");
    orb.innerHTML = '<span class="ws-orb-logo"></span><span class="ws-orb-shine"></span>';
    const logo = document.querySelector(".site-header .brand-mark");
    if (logo) {
      const copy = logo.cloneNode(true);
      copy.removeAttribute("class");
      orb.firstChild.appendChild(copy);
    }
    else orb.firstChild.textContent = "CAMOVRA";
    section.appendChild(orb);
    return orb;
  };

  /* Tagline page (Dec 17, Davis): before the burst, a black page with "We make great
     advertisements. / And We'll do it for you" plays (tagline.js); its letters fly into the
     orb and then the burst below runs. Remove tagline.js to go straight to the burst. */
  let tagStarted = false;
  const startBurst = () => {
    if (burst !== "wait") return;
    const tag = window.CamovraTagline;
    if (tag && !tagStarted && tag.wants(section)) {
      tagStarted = true;
      tag.play(section, main, startBurstNow, BURST.DELAY);
      return;
    }
    if (tagStarted) return;   // the tagline calls startBurstNow itself
    startBurstNow();
  };
  const startBurstNow = () => {
    if (burst !== "wait") return;
    burst = performance.now();
    section.classList.add("is-bursting");
    const orb = SHOW_ORB ? makeOrb() : null;
    if (!orb) { /* no black sphere (Dec 21) */ }
    else if (orb.animate) {
      orb.animate([
        { transform: "scale(0)", opacity: 0, filter: "blur(10px)", easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: "scale(1.08)", opacity: 1, filter: "blur(0)", offset: 0.3, easing: "ease-in-out" },
        { transform: "scale(1)", opacity: 1, filter: "blur(0)", offset: 0.45 },
        { transform: "scale(1.02)", opacity: 1, filter: "blur(0)", offset: 0.76, easing: "ease-in" },
        { transform: "scale(0.84)", opacity: 1, filter: "blur(0)", offset: 0.86, easing: "cubic-bezier(.1,.7,.3,1)" },   // squeeze...
        { transform: "scale(2.6)", opacity: 0, filter: "blur(24px)" },   // ...and burst
      ], { duration: BURST.DELAY + 250, fill: "forwards" })   // linear overall: keyframe offsets are real times
        .onfinish = () => orb.remove();
    } else setTimeout(() => orb.remove(), BURST.DELAY);
    // the middle video, heading and arrows come in as the cards fly out
    setTimeout(() => {
      section.classList.remove("is-waiting");
      if (main.animate) {
        main.animate([
          { transform: "scale(0.55)", opacity: 0, filter: "blur(14px)" },
          { transform: "scale(1.045)", opacity: 1, filter: "blur(0)", offset: 0.42 },
          { transform: "scale(0.985)", offset: 0.68 },
          { transform: "scale(1)" },
        ], { duration: 1150, delay: 120, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
      }
    }, BURST.DELAY);
    start();
  };

  const render = () => {
    const now = performance.now();
    const bt = typeof burst === "number" ? now - burst : null;
    if (bt !== null && bt > BURST.DELAY + cards.length * BURST.STAGGER + BURST.DUR) {
      burst = "done";
      section.classList.remove("is-bursting");
    }
    const a = spin + sw + rx, b = ry;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    for (const c of cards) {
      // how far this card is out of the middle video: 0 = inside it, 1 = on the sphere
      let e = 1, fade = 1, sc = 1, extraBlur = 0;
      if (burst === "wait") { e = 0; fade = 0; }
      else if (bt !== null) {
        const t = Math.min(1, Math.max(0, (bt - c.delay) / BURST.DUR));
        e = outBack(t);
        fade = Math.min(1, t * 4);
        sc = 0.35 + 0.65 * Math.min(1, t * 1.6);
        extraBlur = (1 - t) * 5;
      }
      // Dec 20 (Davis "remove the 3d sphere, let the black sphere burst into a 2d shape"): FLAT = true
      // lays the cards out as a flat 2D ring (one card per work) around the video that turns slowly,
      // no depth, tilt or far-side blur. Click a card = it comes to the middle and plays (unchanged).
      // FLAT = false brings the 3D ball back (backup works-before-flat-2d has the ball + glass outline).
      const FLAT = true;
      let x1, y2, z2;
      if (FLAT) {
        // one card per work on a flat ring (ellipse) around the video, turning slowly; the repeats
        // that the 3D ball needed are hidden
        const th = (c.k / N) * Math.PI * 2 + a - Math.PI / 2;
        x1 = (ringX / R) * Math.cos(th); y2 = (ringY / R) * Math.sin(th); z2 = 1;
      } else {
        // turn around the vertical axis, then tilt forward/back
        x1 = c.p.x * ca + c.p.z * sa;
        const z1 = -c.p.x * sa + c.p.z * ca;
        y2 = c.p.y * cb - z1 * sb;
        z2 = c.p.y * sb + z1 * cb;
      }
      // depth 0 = nearest point of the ball, 1 = far side (flat: everything is "near")
      const d = FLAT ? 0 : (1 - z2) / 2;
      const k = R * e;
      c.el.style.transform = FLAT
        ? `translate(${(x1 * k * SX).toFixed(1)}px, ${(y2 * k).toFixed(1)}px) translate(-50%, -50%)${sc !== 1 ? ` scale(${sc.toFixed(3)})` : ""}`
        : `translate3d(${(x1 * k * SX).toFixed(1)}px, ${(y2 * k).toFixed(1)}px, ${(z2 * k).toFixed(1)}px) translate(-50%, -50%)${sc !== 1 ? ` scale(${sc.toFixed(3)})` : ""}`;
      c.el.style.zIndex = String(Math.round(z2 * 100) + 100);
      const blur = Math.round(((FLAT ? 0 : 1.5 + d * 7) + extraBlur) * 2) / 2;   // 3D: 1.5px near .. 8.5px far, half-px steps; flat: sharp
      const op = Math.round((0.95 - d * 0.6) * fade * 20) / 20;      // 0.95 near .. 0.35 far
      const gone = FLAT && c.k >= N;   // flat ring shows each work once
      if (gone !== c.gone) { c.gone = gone; c.el.style.visibility = gone ? "hidden" : ""; }
      if (blur !== c.blur || op !== c.op) {
        c.blur = blur; c.op = op;
        c.el.style.filter = `blur(${blur}px) brightness(${(0.95 - d * 0.45).toFixed(2)})`;
        c.el.style.opacity = String(op);
      }
    }
  };
  const loop = (now) => {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    // fast swirl during the burst, easing back to the normal slow turn
    let boost = 1;
    if (typeof burst === "number") {
      const u = Math.min(1, Math.max(0, now - burst - BURST.DELAY) / BURST.SPIN_MS);
      boost = 1 + BURST.SPIN_BOOST * Math.pow(1 - u, 3);
    }
    if (!reduce && burst !== "wait") spin += (dt / 1000) * (2 * Math.PI / SPHERE.SPIN) * boost;
    sw += (swT - sw) * 0.18;
    const k1 = kick * Math.min(1, dt * 0.0045); kick -= k1; spin += k1;
    rx += (tx - rx) * 0.06;
    ry += (ty - ry) * 0.06;
    render();
    frame = !frame;
    if (frame && now > scrollBusy && !STRIP) cards.forEach(draw);   // strip mode: the hidden ball cards are not drawn   // copy video frames at ~30fps (skipped while the page is scrolling, so scrolling stays smooth)
    raf = inView && !reduce ? requestAnimationFrame(loop) : null;
  };
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };

  section.addEventListener("pointermove", (e) => {
    if (reduce || e.pointerType === "touch") return;
    const r = section.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6;    // radians of extra turn
    ty = -((e.clientY - r.top) / r.height - 0.5) * 0.35;  // radians of tilt
  });
  section.addEventListener("pointerleave", () => { tx = 0; ty = 0; });

  /* ---------- The video in the middle ---------- */
  const setPlayIcon = () => {
    section.classList.toggle("is-sound", sound);
    main.setAttribute("aria-pressed", String(sound));
    main.setAttribute("aria-label", `${items[cur].title}: ${sound ? "turn sound off" : "turn sound on"}`);
  };
  const fill = () => {
    const it = items[cur];
    infoCat.textContent = it.category || "Client";
    infoCo.textContent = it.company || it.title;
    infoLoc.textContent = it.place || "Location to be added";
    info.classList.toggle("is-noplace", !it.place);
    requestAnimationFrame(() => info.classList.remove("is-out"));
    countEls.forEach((c) => { c.textContent = `${pad(cur + 1)} / ${pad(N)}`; });
    video.muted = !sound;   // Dec 16 (Davis): sound stays as the visitor set it
    video.poster = it.poster || "";
    if (it.video) video.src = it.video; else video.removeAttribute("src");
    video.load();
    if (inView && (!reduce || sound)) video.play().catch(() => {
      // a browser that refuses sound here: carry on muted
      if (sound) { sound = false; video.muted = true; setPlayIcon(); video.play().catch(() => {}); }
    });
    cards.forEach((c) => c.el.classList.toggle("is-current", Number(c.el.dataset.index) === cur));
    setPlayIcon();
  };

  // Switch: the video slides off the way it was swiped (or sinks back for arrows/clicks),
  // the sphere gets a push the same way, and the new one comes in from the other side.
  let busy = false;
  const DIST = () => main.offsetWidth * 1.1;
  const pose = (px) => {   // where the middle video sits while being dragged px sideways
    const u = px / DIST();
    return `translateX(${px.toFixed(1)}px) rotateY(${(-u * 18).toFixed(2)}deg) scale(${(1 - Math.abs(u) * 0.12).toFixed(3)})`;
  };
  let queued = 0;
  const show = (i, announce = true, dir = 0, fromPx = 0) => {
    i = mod(i, N);
    // Dec 21: a NEXT/PREVIOUS press during the fade is remembered and runs right after it, not dropped
    if (busy) { const dd = i === mod(cur + 1, N) ? 1 : i === mod(cur - 1, N) ? -1 : 0; if (dd) queued = dd; return; }
    if (i === cur) { springBack(); return; }
    if (!dir) dir = i === mod(cur + 1, N) ? 1 : i === mod(cur - 1, N) ? -1 : 0;
    document.dispatchEvent(new CustomEvent("camovra-works-show", { detail: { i, dir } }));   // Dec 21: lets the video arc (works-strip.js) turn with it
    spin += sw; sw = 0; swT = 0;                 // keep the turn the fingers already gave it
    if (!reduce) info.classList.add("is-out");   // the name slides out with the old video, back in with the new
    if (!reduce) kick += -dir * 0.55;
    if (reduce || !main.animate) { main.style.transform = ""; main.style.opacity = ""; cur = i; fill(); }
    else {
      busy = true;
      const d = DIST();
      const fromO = 1 - Math.min(0.3, Math.abs(fromPx) / d * 0.3);
      // Dec 21 (Davis "let it fade out, let the arc rotate, then the next video fades in"): the
      // video fades out where it is (no slide), the arc turns the next one into the middle
      // (works-strip.js), then the new video fades in over it. Old slide version: backups/works-before-fade-transition.
      const OUT_MS = 260, IN_DELAY = 220, IN_MS = 460;
      const out = main.animate([{ transform: pose(fromPx), opacity: fromO, filter: "blur(0)" },
                                { transform: pose(fromPx) + " scale(0.96)", opacity: 0, filter: "blur(4px)" }],
                               { duration: OUT_MS, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
      main.style.transform = ""; main.style.opacity = "";
      out.onfinish = () => {
        cur = i; fill();
        const inn = main.animate([{ transform: "scale(0.985)", opacity: 0, filter: "blur(4px)" },
                                  { transform: "scale(1)", opacity: 1, filter: "blur(0)" }],
                                 { duration: IN_MS, delay: IN_DELAY, easing: "cubic-bezier(.25,.8,.3,1)", fill: "backwards" });
        out.cancel();
        inn.onfinish = () => { busy = false; if (queued) { const q = queued; queued = 0; show(cur + q, true, q); } };
      };
    }
    if (announce && live) live.textContent = `${items[i].company || items[i].title}${items[i].place ? ", " + items[i].place : ""}, ${i + 1} of ${N}`;
  };
  // drag that didn't go far enough: glide back to the middle
  const springBack = () => {
    swT = 0;
    const px = drag; drag = 0;
    if (!px || reduce || !main.animate) { main.style.transform = ""; main.style.opacity = ""; return; }
    const o = main.style.opacity || 1;
    main.style.transform = ""; main.style.opacity = "";
    main.animate([{ transform: pose(px), opacity: o }, { transform: pose(0), opacity: 1 }],
                 { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  };

  /* Swipe to change video (Dec 16, Davis: "make it smooth"). A sideways two-finger trackpad
     swipe, or a finger swipe on a phone, drags the middle video and turns the sphere with
     your fingers. Past COMMIT px it changes right away and glides on; let go earlier and it
     glides back (or changes if you passed HALF). One swipe = one video: the trackpad keeps
     sending "momentum" events after your fingers lift, so those are ignored until they stop. */
  const SWIPE = { COMMIT: 140, HALF: 60, FOLLOW: 0.85, TURN: 0.0032, END_MS: 160, QUIET_MS: 260 };
  let drag = 0, swLock = false, swEnd = null, swQuiet = null, swOn = false;
  // Dec 16 (Davis: "after I swipe / reach the page I have to tap before it responds again"):
  // the trackpad's momentum tail never pauses while you keep using it, so nothing may wait for a
  // pause. A NEW gesture is spotted by its deltas growing again (a momentum tail only shrinks),
  // and any lock also ends after LOCK_MS once the deltas are real again (not the last faint tail).
  const LOCK_MS = 1500;
  let swPrev = 0, swLockEnd = 0;
  const lockSwipe = (a) => { swLock = true; swPrev = a; swLockEnd = performance.now() + LOCK_MS; };
  const dragTo = (px) => {
    drag = px;
    swT = px * SWIPE.TURN;   // fingers left = front of the ball turns left
    const u = Math.min(1, Math.abs(px) / DIST());
    main.style.transform = pose(px);
    main.style.opacity = String(1 - u * 0.3);
  };
  const release = () => {
    const px = drag;
    if (Math.abs(px) > SWIPE.HALF) { drag = 0; show(cur + (px < 0 ? 1 : -1), true, px < 0 ? 1 : -1, px); return true; }
    springBack();
    return false;
  };
  section.addEventListener("wheel", (e) => {
    const ax = Math.abs(e.deltaX), ay = Math.abs(e.deltaY), a = Math.max(ax, ay);
    const sideways = ax > ay * 1.5 && ax >= 3;   // a 1px sideways jitter at the start of a scroll is not a swipe
    if (swOn && !sideways && ay >= 4 && ay > ax * 2) {
      // clearly scrolling up/down now: stop swiping and let the page scroll straight away
      clearTimeout(swEnd); clearTimeout(swQuiet);
      if (!swLock && drag) springBack();
      drag = 0; swOn = false; swLock = false;
      return;
    }
    if (!swOn && !sideways) return;            // up/down scrolls the page as usual
    if (swLock && ((performance.now() > swLockEnd && a >= 4) || (a > swPrev * 1.5 && a >= 6))) { swLock = false; drag = 0; }   // a new swipe
    else if (swLock) swPrev = a;
    e.preventDefault();
    swOn = true;
    clearTimeout(swQuiet);
    swQuiet = setTimeout(() => { swOn = false; swLock = false; }, SWIPE.QUIET_MS);
    if (swLock || busy) return;                // momentum tail of a swipe that already changed
    const dx = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
    dragTo(drag - dx * SWIPE.FOLLOW);
    clearTimeout(swEnd);
    swPrev = a;
    if (Math.abs(drag) > SWIPE.COMMIT) { lockSwipe(a); release(); return; }
    swEnd = setTimeout(() => { if (!swLock && release()) lockSwipe(swPrev); }, SWIPE.END_MS);   // only a change locks out the momentum tail
  }, { passive: false });

  let tsX = null, tsY = null, tAxis = null;
  section.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || busy) { tsX = null; return; }
    tsX = e.touches[0].clientX; tsY = e.touches[0].clientY; tAxis = null;
  }, { passive: true });
  section.addEventListener("touchmove", (e) => {
    if (tsX === null) return;
    const dx = e.touches[0].clientX - tsX, dy = e.touches[0].clientY - tsY;
    if (!tAxis && Math.hypot(dx, dy) > 8) tAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (tAxis === "x") { if (e.cancelable) e.preventDefault(); dragTo(dx); }
  }, { passive: false });
  const touchDone = () => {
    if (tsX === null) return;
    tsX = null;
    if (tAxis === "x") release();
  };
  section.addEventListener("touchend", touchDone, { passive: true });
  section.addEventListener("touchcancel", () => { if (tsX !== null) { tsX = null; springBack(); } }, { passive: true });

  world.addEventListener("click", (e) => {
    const f = e.target.closest(".ws-float");
    if (f) show(Number(f.dataset.index));
  });
  section.querySelector(".ws-prev")?.addEventListener("click", () => show(cur - 1));
  section.querySelector(".ws-next")?.addEventListener("click", () => show(cur + 1));
  section.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(cur - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(cur + 1); }
  });

  // No play button (Dec 16, Davis): the video always plays muted; clicking (or Enter/Space
  // on) the video turns the sound on, clicking again turns it off.
  const toggle = () => {
    sound = !sound;
    video.muted = !sound;
    if (video.paused) video.play().catch(() => {});
    setPlayIcon();
  };
  // Dec 22 (Davis: clicking the middle of the black tagline page started the video with sound):
  // clicks only reach the video once Works itself fills the screen, not while the tagline page
  // (or the intro) still sits over it.
  const worksReached = () => {
    if (document.documentElement.classList.contains("tagline-on") || section.classList.contains("is-waiting")) return false;
    const r = section.getBoundingClientRect();
    return Math.abs(r.top) < window.innerHeight * 0.15;
  };
  main.addEventListener("click", () => { if (worksReached()) toggle(); });
  // For works-strip.js (Dec 20): lets the video rows open a work in the middle player.
  window.camovraWorks = {
    items, sources,
    open: (i) => show(i),
    soundOn: () => { if (!sound) toggle(); },
    soundOff: () => { if (sound) toggle(); },
  };
  document.dispatchEvent(new CustomEvent("camovra-works-ready"));
  main.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (worksReached()) toggle(); }
  });

  /* ---------- Smoke (Dec 16, Davis): two layers of soft grey smoke drifting slowly in
     opposite directions behind everything. Pure CSS animation (works.css); added here so
     index.html stays as it is. Paused off screen via .is-live. ---------- */
  const smoke = document.createElement("div");
  smoke.className = "ws-smoke";
  smoke.setAttribute("aria-hidden", "true");
  smoke.innerHTML = "<i></i><i></i>";
  section.prepend(smoke);

  /* ---------- Only run while on screen (perf) ---------- */
  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    section.classList.toggle("is-live", inView);
    if (inView) { start(); if (!reduce) playSources(true); if (!reduce || sound) video.play().catch(() => {}); }
    else { video.pause(); playSources(false); if (sound) { sound = false; video.muted = true; setPlayIcon(); } }
  }, { threshold: 0.15 }).observe(section);

  let rs = null;
  window.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { size(); render(); }, 120); });
  sources.forEach((s, i) => s.img.addEventListener("load", () => cards.forEach((c) => { if (c.i === i) draw(c); })));
  size();
  render();

  /* ---------- Black sheet slides up over the still hero (kept from the Dec 11 Works) ----------
     The first scroll down from the hero glides the sheet all the way up in one move; BRAND
     rides up on its edge. Once the sheet covers the screen, the hero is hidden. */
  const html = document.documentElement;
  const hero = document.querySelector(".hero");
  const brand = hero && hero.querySelector(".hero-brand");
  let covered = null, brandTr = null, gliding = false;
  const header = document.querySelector(".site-header");
  let navDark = null, navOver = null;
  const clientsEl = document.getElementById("clients");   // Dec 16 (Davis): Our Team is black too; the fade happens going into Clients (now after Team)
  let scrollT = -1;
  let headH = header ? header.offsetHeight : 0;   // cached: reading it every scroll frame forced layout
  window.addEventListener("resize", () => { headH = header ? header.offsetHeight : 0; });
  const onScrollWorks = () => {
    const top = section.getBoundingClientRect().top;
    const isCovered = top <= 2;
    if (isCovered !== covered) { covered = isCovered; html.classList.toggle("hero-covered", isCovered); }
    if (isCovered) startBurst();
    // Nav goes black while it sits over the black pages (Dec 16, Davis), off-white elsewhere.
    const mid = headH / 2;
    // Services (the page after Works) is black too, so the nav stays black over both.
    const lastDark = document.getElementById("team") || document.getElementById("services") || section;   // black runs to the end of Our Team (Dec 16, Davis)
    // flips as soon as the black page reaches the nav's bottom edge; the colours then fade (works.css)
    const dark = !ALL_LIGHT && top <= headH && lastDark.getBoundingClientRect().bottom > headH + 1;   // light again as soon as the next page sits right under the nav
    if (dark !== navDark) { navDark = dark; html.classList.toggle("nav-dark", dark); }
    // Over Works (resting at the top) the nav is see-through, so the sphere carries on up behind it.
    const over = top <= headH && top > -mid * 2;   // only while Works sits at the top; once you scroll on, the nav is solid black again
    if (over !== navOver) { navOver = over; html.classList.toggle("nav-over-works", over); }
    // Black to off-white on scroll (Dec 16, Davis): t goes 0 -> 1 while Clients' top rises
    // through the screen; background, nav and text colours follow (works.css).
    if (clientsEl) {
      const vh = window.innerHeight;
      const ct = clientsEl.getBoundingClientRect().top;
      const t = ALL_LIGHT ? 1 : Math.min(1, Math.max(0, (vh * 0.8 - ct) / (vh * 0.5)));   // as Clients' top rises from 80% to 30% of the screen
      const tq = Math.round(t * 200) / 200;
      if (tq !== scrollT) {
        scrollT = tq;
        const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
        const rgb = (c) => `rgb(${c[0]} ${c[1]} ${c[2]})`;
        const e = tq * tq * (3 - 2 * tq);                                   // smooth start and end
        const f = Math.min(1, Math.max(0, (tq - 0.46) / 0.08));             // text flips light -> dark quickly at the middle, so it is never grey on grey
        const fs = f * f * (3 - 2 * f);
        html.style.setProperty("--scroll-bg", rgb(mix([0, 0, 0], [244, 244, 244], e)));
        html.style.setProperty("--scroll-dark", (1 - e).toFixed(3));   // Our Team's charcoal/grain/lines fade out with the black
        html.style.setProperty("--scroll-fg", rgb(mix([244, 244, 244], [28, 29, 32], fs)));
        html.style.setProperty("--scroll-muted", rgb(mix([207, 207, 207], [76, 76, 79], fs)));
        html.style.setProperty("--scroll-ink", rgb(mix([244, 244, 244], [0, 0, 0], fs)));     // Team names (black when done)
        html.style.setProperty("--scroll-role", rgb(mix([190, 190, 190], [68, 68, 68], fs)));  // Team roles (#444 when done)
      }
    }
    syncBlockers();
    if (brand && hero) {
      const lift = Math.min(0, top - hero.getBoundingClientRect().bottom);
      const tr = lift ? `0 ${lift.toFixed(1)}px` : "";
      if (tr !== brandTr) { brandTr = tr; brand.style.translate = tr; }
    }
  };
  const GLIDE_MS = 1000;   // Dec 21 (Davis): 650 too fast, 800 still a bit fast
  const worksY = () => section.getBoundingClientRect().top + window.scrollY;
  // Dec 26: within 6px of Works counts as Works, the stop posters.js owns: at 4px both scripts used to glide at once
  const inHero = () => section.getBoundingClientRect().top > 6;
  const glide = () => {
    if (gliding || window.camovraGliding) return;   // Dec 26: one glide at a time on the whole page (posters.js glides too)
    const from = window.scrollY, to = worksY();
    if (reduce) { window.scrollTo({ top: to, behavior: "instant" }); onScrollWorks(); return; }
    gliding = true; window.camovraGliding = true;
    const t0 = performance.now();
    const ease = (x) => -(Math.cos(Math.PI * x) - 1) / 2;   // Dec 21: soft sine in-out (old cubic in-out started too slow, ease-out felt too quick)
    const step = (now) => {
      const k = Math.min(1, (now - t0) / GLIDE_MS);
      window.scrollTo({ top: from + (to - from) * ease(k), behavior: "instant" });
      if (k < 1) return requestAnimationFrame(step);
      gliding = false; window.camovraGliding = false;
      coolDown();
      onScrollWorks();
    };
    requestAnimationFrame(step);
  };
  // After the glide, the trackpad keeps sending the rest of that flick ("momentum"); without
  // this the page would lurch on past Works the moment the glide lands. Swallow wheel events
  // until they pause for 200ms.
  // Dec 16 fix: it used to wait for a 200ms pause, which never comes while you keep scrolling,
  // so the page seemed stuck until a tap. Now only the shrinking tail is swallowed, for at most
  // 1.5s; a new scroll (deltas growing again, or scrolling up) goes through at once.
  let cool = false, coolT = null, coolPrev = 0, coolEnd = 0;
  const endCool = () => { cool = false; clearTimeout(coolT); syncBlockers(); };
  const coolDown = () => {
    if (!cool) { coolPrev = 1e9; coolEnd = performance.now() + 1500; }
    cool = true;
    clearTimeout(coolT);
    coolT = setTimeout(endCool, 200);
  };
  const onWheel = (e) => {
    if (gliding) { e.preventDefault(); return; }
    if (cool) {
      const a = Math.abs(e.deltaY);
      if (e.deltaY < 0 || (performance.now() > coolEnd && a >= 4) || (a > coolPrev * 1.5 && a >= 6)) endCool();   // a new scroll: let it through
      else { coolPrev = a; e.preventDefault(); coolDown(); return; }
    }
    if (e.ctrlKey || e.deltaY <= 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !inHero()) return;
    if (html.classList.contains("intro-play")) return;
    e.preventDefault();
    glide();
  };
  /* Dec 26 (Davis: the page position changed rapidly when starting to scroll on his phone): a phone
     starts scrolling the page itself within the first few px of a swipe. The page used to be held only
     after 10px, so the phone's own scroll had often begun and the glide then fought it. Now the page
     is held from the very first move, a glide never starts once the phone is already scrolling
     (settle() finishes that move when it stops), and the swipe that started a glide stays held until
     the finger lifts, so its leftover movement can't nudge the page off Works. */
  let touchY = null, touchHeld = false;
  window.addEventListener("touchstart", (e) => { touchY = e.touches.length === 1 ? e.touches[0].clientY : null; touchHeld = false; }, { passive: true });
  const touchOff = () => { if (touchHeld) { touchHeld = false; syncBlockers(); } };
  window.addEventListener("touchend", touchOff, { passive: true });
  window.addEventListener("touchcancel", touchOff, { passive: true });
  const onTouchMove = (e) => {
    if (gliding || touchHeld) { if (e.cancelable) e.preventDefault(); return; }
    if (touchY === null || !inHero() || html.classList.contains("intro-play")) return;
    const dy = touchY - e.touches[0].clientY;
    if (dy < 0) return;                                // finger going down (scrolling up, pull to refresh): the phone's own
    if (!e.cancelable) { touchY = null; return; }      // the phone is already scrolling: no glide on top of it
    e.preventDefault();
    if (dy > 10) { touchY = null; touchHeld = true; glide(); }
  };
  // These listeners can block scrolling, so they are only attached while in the hero.
  let blockersOn = false;
  const syncBlockers = () => {
    const want = gliding || cool || touchHeld || !covered;
    if (want === blockersOn) return;
    blockersOn = want;
    const fn = want ? "addEventListener" : "removeEventListener";
    window[fn]("wheel", onWheel, { passive: false });
    window[fn]("touchmove", onTouchMove, { passive: false });
  };
  window.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "PageDown", " ", "Spacebar"].includes(e.key) || e.shiftKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select, button, a, [contenteditable]") && e.key === " ") return;
    if (!inHero() || html.classList.contains("intro-play")) return;
    e.preventDefault();
    glide();
  });
  /* No half-way stop between the hero and Works (Dec 16, Davis: "the second page has
     entered the first page"). If scrolling ever stops with Works only partly up over the
     hero (scrollbar drag, a scroll during the intro, the browser restoring an old scroll
     spot), it finishes the move: on up to Works, or back to the hero if barely moved. */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  let settleT = null;
  const settle = () => {
    if (gliding) return;
    const t = section.getBoundingClientRect().top, vh = window.camovraVH ? window.camovraVH() : window.innerHeight;   // Dec 25: the CSS screen height (index.html)
    if (t <= 2 || t >= vh - 1) return;
    if (html.classList.contains("intro-play")) { settleT = setTimeout(settle, 300); return; }
    // Scrolling back UP is never taken over (Dec 16, Davis: "make that scroll smooth, it should not
    // be trigger based"): the page simply follows your scroll and stays wherever you stop.
    if (lastDir < 0) return;
    // going down: barely moved -> back to the hero; otherwise on to Works
    if (t > vh * 0.85) window.scrollTo({ top: Math.max(0, worksY() - vh), behavior: reduce ? "instant" : "smooth" });
    else glide();
  };
  let lastY = window.scrollY, lastDir = 1;

  let ticking = false;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    scrollBusy = performance.now() + 120;
    if (y !== lastY) { lastDir = y > lastY ? 1 : -1; lastY = y; }
    clearTimeout(settleT);
    settleT = setTimeout(settle, 180);
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScrollWorks(); });
  }, { passive: true });
  onScrollWorks();

  const onReduce = (e) => {
    reduce = e.matches;
    if (reduce) { burst = "done"; section.classList.remove("is-waiting", "is-bursting"); tx = ty = 0; render(); playSources(false); if (!sound) video.pause(); }
    else if (inView) { start(); playSources(true); video.play().catch(() => {}); }
  };
  try { reduceMQ.addEventListener("change", onReduce); } catch (err) { reduceMQ.addListener(onReduce); }

  fill();
})();

/* ---------- Our Team backdrop v2 (Dec 16): big CAMOVRA word + soft top light + floor light ----------
   The word sits at the bottom, in the floor light under the photos (Davis). It is sized so it
   always clears the lowest name/role and ends just above the section's bottom edge; the floor
   light is centred on it. Styles: "Our Team backdrop v2" block in works.css.
   To remove: delete this block and that CSS block. */
(() => {
  const team = document.getElementById("team");
  if (!team) return;
  const deco = document.createElement("div");
  deco.className = "tm-deco";
  deco.setAttribute("aria-hidden", "true");
  deco.innerHTML = '<span class="tm-word">CAMOVRA</span>';
  team.prepend(deco);
  const word = deco.firstChild;
  const place = () => {
    const box = team.getBoundingClientRect();
    if (!box.height || window.innerWidth < 700) return;
    let low = 0;
    team.querySelectorAll("figcaption").forEach((f) => { low = Math.max(low, f.getBoundingClientRect().bottom - box.top); });
    const top = low + 18, bottom = box.height - 10;
    const h = Math.max(40, bottom - top);                    // room for the letters
    const fs = Math.min(window.innerWidth * 0.19, h / 0.74); // cap height of Archivo 900 is about 0.74em
    word.style.fontSize = `${fs.toFixed(1)}px`;
    word.style.top = `${(bottom - fs * 0.8).toFixed(1)}px`;
    deco.style.setProperty("--floor-y", `${(bottom - fs * 0.4).toFixed(1)}px`);
  };
  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(place, 120); };
  window.addEventListener("resize", later);
  team.querySelectorAll("img").forEach((im) => { if (!im.complete) im.addEventListener("load", later, { once: true }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  later();
})();
