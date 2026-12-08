/* Camovra: Works section
   A 3D ring of video cards you can drag, swipe or arrow through, and a player
   that opens the clicked card's video.

   =====================================================================
   ADD YOUR VIDEOS HERE: one line per video, in the order you want them.
     title    : shown on the card and in the player (required)
     category : small yellow label, e.g. "Brand film" (optional)
     poster   : still image for the card, e.g. "works/posters/cafe.webp" (optional;
                a .jpg with the same name is used if the .webp is missing)
     video    : the video file, e.g. "works/videos/cafe.mp4" (optional)
     tagline  : one italic line in the player (optional)
     text     : one or two sentences in the player (optional)
     ratio    : "9/16" (default, vertical) or "16/9" for landscape (optional)
   Missing poster: the card shows a branded placeholder.
   Missing video, or a file that fails to load: the player says "coming soon".
   Paths are relative to index.html.
   ===================================================================== */
const WORKS = [
  // The first line is the card shown in the middle when the section loads.
  { title: "Showroom walkthrough",   category: "Brand reel",    poster: "works/posters/work-02.webp", video: "works/videos/work-02.mp4", tagline: "", text: "" },
  { title: "Gokulam Grand",          category: "Hotel reel",    poster: "works/posters/work-01.webp", video: "works/videos/work-01.mp4", tagline: "", text: "" },
  { title: "CJ Buildware Diwali offer", category: "Festive ad", poster: "works/posters/work-03.webp", video: "works/videos/work-03.mp4", tagline: "", text: "" },
  { title: "Gokulam Grand Resort",   category: "Hotel reel",    poster: "works/posters/work-04.webp", video: "works/videos/work-04.mp4", tagline: "", text: "" },
  { title: "CJ Buildware showroom",  category: "Showroom reel", poster: "works/posters/work-05.webp", video: "works/videos/work-05.mp4", tagline: "", text: "" },
];

(function works() {
  "use strict";

  const section = document.getElementById("works");
  const stage = section && section.querySelector(".works-stage");
  const track = section && section.querySelector(".works-track");
  const pop = section && section.querySelector(".works-pop");
  if (!section || !stage || !track || !pop) return;

  const items = WORKS.filter((w) => w && w.title);
  const N = items.length;
  const pad = (n) => String(n).padStart(2, "0");
  const mod = (a, n) => ((a % n) + n) % n;
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceMQ.matches;

  const prevBtn = section.querySelector(".works-prev");
  const nextBtn = section.querySelector(".works-next");
  const counter = section.querySelector(".works-count");
  const live = section.querySelector(".works-live");

  if (!N) {
    section.classList.add("is-empty");
    return;
  }

  /* ---------- Build the cards from WORKS ---------- */
  // Each card is a real <button>, so Enter/Space and screen readers work for free.
  const cards = items.map((item, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "works-card";
    btn.dataset.index = String(i);
    btn.setAttribute("aria-label", `Play ${item.title}${item.category ? ", " + item.category : ""}. ${i + 1} of ${N}`);

    const media = document.createElement("span");
    media.className = "works-card-media";
    media.setAttribute("aria-hidden", "true");
    media.innerHTML = `<span class="works-card-ph"><span class="works-card-num">${pad(i + 1)}</span></span>`;

    if (item.poster) {
      const img = new Image();
      img.className = "works-card-img";
      img.alt = "";
      img.decoding = "async";
      img.loading = "lazy";        // the ring is below the hero, so fetch posters as it nears the screen
      img.fetchPriority = "low";
      img.width = 432;
      img.height = 768;
      img.draggable = false;
      img.addEventListener("error", () => {
        // WebP missing: try the .jpg twin once; otherwise show the branded placeholder.
        if (/\.webp$/i.test(img.src) && !img.dataset.fallback) {
          img.dataset.fallback = "1";
          img.src = img.src.replace(/\.webp$/i, ".jpg");
        } else img.remove();
      });
      img.src = item.poster;
      media.appendChild(img);
    }

    const cap = document.createElement("span");
    cap.className = "works-card-cap";
    cap.setAttribute("aria-hidden", "true");
    cap.innerHTML = `<span class="works-card-cat"></span><span class="works-card-title"></span>`;
    cap.firstChild.textContent = item.category || "";
    cap.lastChild.textContent = item.title;

    const play = document.createElement("span");
    play.className = "works-card-play";
    play.setAttribute("aria-hidden", "true");
    play.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg>';

    btn.append(media, play, cap);
    track.appendChild(btn);
    return btn;
  });

  if (N < 2) section.classList.add("is-single");

  /* ---------- Ring geometry ----------
     pos is a float in "card units": 0 = first card in front, 1 = second, ...
     Each card sits at an angle of (offset x step) around a vertical axis.
     Only transform and opacity are written per frame. */
  let pos = 0;          // current rotation
  let target = 0;       // where the spring is heading
  let vel = 0;          // card units per ms, used for the spring and fling
  let raf = null;
  let geo = { w: 240, r: 300, step: 38, pxPerCard: 200 };

  const measure = () => {
    const w = cards[0].offsetWidth || 240;
    const step = Math.max(18, Math.min(26, 360 / N)); // degrees between cards
    // Radius so that neighbours sit about 0.9 card-widths apart in front.
    const r = (w * 0.9) / Math.sin((step * Math.PI) / 180);
    geo = { w, r, step, pxPerCard: w * 0.85 };
  };

  const frontIndex = () => mod(Math.round(pos), N);

  const render = () => {
    const { r, step } = geo;
    for (let i = 0; i < N; i++) {
      // Shortest signed distance from the front, so the ring loops forever.
      let d = i - pos;
      d = d - N * Math.round(d / N);
      const deg = d * step;
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const x = Math.sin(rad) * r;
      const z = (cos - 1) * r;
      const ad = Math.abs(d);
      // Fade with distance; fully gone a bit before the back of the ring.
      let op = ad < 0.5 ? 1 : Math.max(0, 1 - (ad - 0.5) * 0.3);
      // With few cards, fade out before the seam at the back so none jumps sides visibly.
      op *= Math.min(1, Math.max(0, (N / 2 - ad) / 0.9));
      const card = cards[i];
      card.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${deg.toFixed(2)}deg)`;
      card.style.opacity = op.toFixed(3);
      card.style.zIndex = String(1000 - Math.round(ad * 10));
      const hidden = op < 0.05;
      if (card._hidden !== hidden) {
        card._hidden = hidden;
        card.style.visibility = hidden ? "hidden" : "";
      }
    }
  };

  /* ---------- Front card, focus and announcements ---------- */
  let lastFront = -1;
  const syncFront = (announce) => {
    const f = frontIndex();
    if (announce) say(f);
    if (f === lastFront) return;
    lastFront = f;
    cards.forEach((c, i) => {
      const isFront = i === f;
      c.classList.toggle("is-front", isFront);
      c.tabIndex = isFront ? 0 : -1; // roving tabindex: one Tab stop for the whole ring
    });
    if (counter) counter.textContent = `${pad(f + 1)} / ${pad(N)}`;
    preview(f);
  };

  // Screen readers hear the new card once the ring has settled, not on every frame.
  let lastSaid = 0; // first card needs no announcement on load
  function say(f) {
    if (!live || f === lastSaid) return;
    lastSaid = f;
    live.textContent = `${items[f].title}, ${f + 1} of ${N}`;
  }

  /* ---------- Motion: spring toward target ---------- */
  let lastT = 0;
  const tick = (t) => {
    const dt = Math.min(32, lastT ? t - lastT : 16);
    lastT = t;
    // Critically damped-ish spring: snappy, no wobble.
    const k = 0.00022, c = 0.03;
    const a = (target - pos) * k - vel * c;
    vel += a * dt;
    pos += vel * dt;
    if (Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.00002) {
      pos = target;
      vel = 0;
      render();
      syncFront(true);
      raf = null;
      lastT = 0;
      return;
    }
    render();
    syncFront(false);
    raf = requestAnimationFrame(tick);
  };

  const run = () => {
    if (reduce) {
      pos = target;
      vel = 0;
      render();
      syncFront(true);
      return;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const goTo = (i, focus) => {
    // Pick the nearest copy of index i so the ring takes the short way round.
    const cur = Math.round(target);
    let d = mod(i, N) - mod(cur, N);
    d = d - N * Math.round(d / N);
    target = cur + d;
    run();
    if (focus) cards[mod(i, N)].focus({ preventScroll: true });
  };
  const step = (dir, focus) => goTo(Math.round(target) + dir, focus);

  /* ---------- Drag and swipe ----------
     Three ways to turn the ring, all sharing the same "follow, then fling and settle":
     - mouse: click and drag (pointer events)
     - phone/tablet: one-finger horizontal swipe (touch events, see below)
     - laptop trackpad: two-finger horizontal swipe (wheel events with deltaX)
     touch-action: pan-y on the stage means vertical swipes still scroll the page
     natively; only horizontal movement turns the ring. */
  let drag = null;
  let suppressClick = false;

  const stopSpring = () => { if (raf) { cancelAnimationFrame(raf); raf = null; lastT = 0; } };

  // Move the ring with the finger/mouse. g = gesture state, x = current clientX.
  const follow = (g, x, t) => {
    const dt = Math.max(1, t - g.lastT);
    g.v = (-(x - g.lastX) / geo.pxPerCard) / dt; // cards per ms
    g.lastX = x;
    g.lastT = t;
    pos = g.start - (x - g.x) / geo.pxPerCard;
    target = pos;
    vel = 0;
    render();
    syncFront(false);
  };

  // Let go: carry the release speed a little further, then settle on a whole card.
  const release = (g) => {
    stage.classList.remove("is-dragging");
    suppressClick = true; // the click that follows a drag must not pop a video out
    setTimeout(() => { suppressClick = false; }, 0);
    const fling = reduce ? 0 : Math.max(-3, Math.min(3, g.v * 180));
    target = Math.round(pos + fling);
    vel = reduce ? 0 : g.v * 0.6;
    run();
  };

  // Mouse and pen. Touch is handled separately below: Safari on iPhone does not
  // reliably deliver horizontal pointer moves inside the 3D ring.
  stage.addEventListener("pointerdown", (e) => {
    if (N < 2 || e.pointerType === "touch" || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: target, moved: false, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  });

  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      drag.moved = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
      stopSpring();
    }
    follow(drag, e.clientX, e.timeStamp);
  });

  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.moved) { stage.classList.remove("is-dragging"); return; }
    release(d);
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("lostpointercapture", endDrag);

  /* Phone swipe. The first 8px decide the direction: sideways turns the ring (and
     stops the page from moving), up/down is left to the browser to scroll the page. */
  let swipe = null;
  stage.addEventListener("touchstart", (e) => {
    if (N < 2 || e.touches.length !== 1) { swipe = null; return; }
    const t = e.touches[0];
    swipe = { x: t.clientX, y: t.clientY, start: target, axis: null, lastX: t.clientX, lastT: e.timeStamp, v: 0 };
  }, { passive: true });

  stage.addEventListener("touchmove", (e) => {
    if (!swipe) return;
    if (e.touches.length !== 1) { endSwipe(); return; } // a second finger: pinch-zoom wins
    const t = e.touches[0];
    if (!swipe.axis) {
      const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      swipe.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (swipe.axis === "x") {
        swipe.start = target;
        swipe.x = t.clientX; // start following from here, so there is no jump
        swipe.lastX = t.clientX;
        stage.classList.add("is-dragging");
        stopSpring();
      }
    }
    if (swipe.axis !== "x") return;
    if (e.cancelable) e.preventDefault();
    follow(swipe, t.clientX, e.timeStamp);
  }, { passive: false });

  const endSwipe = () => {
    const g = swipe;
    swipe = null;
    if (g && g.axis === "x") release(g);
  };
  stage.addEventListener("touchend", endSwipe);
  stage.addEventListener("touchcancel", endSwipe);

  /* Laptop trackpad: two-finger sideways swipe arrives as wheel events with deltaX,
     followed by a tail of smaller "momentum" events. The ring follows them all, then
     settles on the nearest card once they stop. Mostly-vertical scrolling is left
     alone, so the page still scrolls. Each gesture is locked to one direction, so a
     slightly diagonal swipe doesn't jitter between scrolling and turning. */
  let wheel = null;
  stage.addEventListener("wheel", (e) => {
    if (N < 2 || e.ctrlKey) return; // ctrlKey = pinch-zoom on trackpads
    if (typeof popOpen !== "undefined" && popOpen) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientWidth : 1;
    const dx = e.deltaX * unit, dy = e.deltaY * unit;
    if (!wheel) {
      if (dx === 0 && dy === 0) return;
      wheel = { axis: Math.abs(dx) > Math.abs(dy) ? "x" : "y", timer: 0 };
      if (wheel.axis === "x") { stopSpring(); stage.classList.add("is-dragging"); }
    }
    clearTimeout(wheel.timer);
    wheel.timer = setTimeout(() => {
      const w = wheel;
      wheel = null;
      if (w.axis !== "x") return;
      stage.classList.remove("is-dragging");
      target = Math.round(pos);
      vel = 0;
      run();
    }, 160);
    if (wheel.axis !== "x") return;
    e.preventDefault(); // also stops the browser's swipe-back/forward
    pos += dx / geo.pxPerCard;
    target = pos;
    vel = 0;
    render();
    syncFront(false);
  }, { passive: false });
  stage.addEventListener("dragstart", (e) => e.preventDefault());

  /* ---------- Clicks and keys ---------- */
  track.addEventListener("click", (e) => {
    const card = e.target.closest(".works-card");
    if (!card) return;
    if (suppressClick) { e.preventDefault(); return; }
    const i = Number(card.dataset.index);
    goTo(i, false);
    openingEvent = e;
    openPop(i, card);
  });

  stage.addEventListener("keydown", (e) => {
    if (N < 2) return;
    const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key in map && e.target.closest(".works-card")) {
      e.preventDefault(); // only while a card has focus, so arrows still scroll elsewhere
      step(map[e.key], true);
    } else if (e.key === "Home") {
      e.preventDefault(); goTo(0, true);
    } else if (e.key === "End") {
      e.preventDefault(); goTo(N - 1, true);
    }
  });

  if (prevBtn) prevBtn.addEventListener("click", () => step(-1, false));
  if (nextBtn) nextBtn.addEventListener("click", () => step(1, false));

  /* ---------- Muted preview on the front card ----------
     If the front card has a video, it plays silently on the card (like the
     recording). Skipped with reduced motion, data saver, or when off screen. */
  let inView = false;
  let previewEl = null;
  const saveData = navigator.connection && navigator.connection.saveData;

  function preview(f) {
    if (previewEl) {
      previewEl.pause();
      previewEl.remove();
      previewEl = null;
    }
    const item = items[f];
    if (!item || !item.video || reduce || saveData || !inView || popOpen) return;
    const v = document.createElement("video");
    v.className = "works-card-video";
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("aria-hidden", "true");
    v.addEventListener("error", () => v.remove());
    v.addEventListener("playing", () => v.classList.add("is-on"), { once: true });
    v.src = item.video;
    cards[f].querySelector(".works-card-media").appendChild(v);
    previewEl = v;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) preview(frontIndex());
      else if (previewEl) previewEl.pause();
    }, { threshold: 0.25 }).observe(stage);
  }

  document.addEventListener("visibilitychange", () => {
    if (!previewEl) return;
    if (document.hidden) previewEl.pause();
    else if (inView && !popOpen) previewEl.play().catch(() => {});
  });

  /* ---------- Pop-out player ----------
     No overlay and no new window. The clicked card lifts out of the ring and
     grows into a player in the same spot on the page, then plays there.

     How the lift works (FLIP: First, Last, Invert, Play):
       First  - measure where the card is in the ring right now.
       Last   - lay the player out at its final size and measure that.
       Invert - transform the player so it sits exactly on top of the card.
       Play   - remove that transform with a transition, so it grows out of the ring.
     Closing runs the same thing backwards into the card's slot.
     Only transform and opacity animate. */
  const pVideo = pop.querySelector(".player-video");
  const pMedia = pop.querySelector(".player-media");
  const pInner = pop.querySelector(".works-pop-inner");
  const pMissing = pop.querySelector(".player-missing");
  const pCat = pop.querySelector(".player-cat");
  const pTitle = pop.querySelector(".player-title");
  const pTag = pop.querySelector(".player-tagline");
  const pText = pop.querySelector(".player-text");
  const pCount = pop.querySelector(".player-count");
  const pPrev = pop.querySelector(".player-prev");
  const pNext = pop.querySelector(".player-next");
  const pClose = pop.querySelector(".player-close");
  const pCta = pop.querySelector(".player-cta");
  const head = section.querySelector(".works-head");
  const controls = section.querySelector(".works-controls");
  const LIFT_MS = 560;
  const DROP_MS = 460;
  const EASE = "cubic-bezier(0.2, 0.75, 0.2, 1)";
  let popOpen = false;
  let openingEvent = null;
  let current = 0;
  let animTimer = null;

  const showMissing = (on) => {
    pMissing.hidden = !on;
    pVideo.hidden = on;
  };

  // Fill the player with one video's words and file. play() is called straight
  // from the click or key press, so the browser allows it to start with sound.
  const load = (i) => {
    current = mod(i, N);
    const item = items[current];
    pCat.textContent = item.category || "";
    pCat.hidden = !item.category;
    pTitle.textContent = item.title;
    pTag.textContent = item.tagline || "";
    pTag.hidden = !item.tagline;
    pText.textContent = item.text || "";
    pText.hidden = !item.text;
    pCount.textContent = `${pad(current + 1)} / ${pad(N)}`;
    pInner.setAttribute("aria-label", `Now playing: ${item.title}`);
    pInner.style.setProperty("--ratio", item.ratio || "9/16");
    pInner.classList.toggle("is-landscape", /^16\s*\/\s*9$/.test(item.ratio || ""));
    pMissing.style.backgroundImage = item.poster ? `url("${encodeURI(item.poster)}")` : "";

    resetPlayState();
    pVideo.pause();
    if (item.video) {
      showMissing(false);
      if (item.poster) pVideo.poster = item.poster; else pVideo.removeAttribute("poster");
      pVideo.src = item.video;
      const p = pVideo.play();
      if (p && p.catch) p.catch(() => {}); // autoplay refused: the poster shows; a tap on it plays
    } else {
      pVideo.removeAttribute("src");
      pVideo.load();
      showMissing(true);
    }
  };

  pVideo.addEventListener("error", () => {
    if (pVideo.getAttribute("src")) showMissing(true); // wrong path or unsupported file
  });

  const lift = (i, on) => cards[mod(i, N)].classList.toggle("is-lifted", on);

  // Transform that puts the player's media box exactly over rect `r`.
  const invert = (r) => {
    const m = pMedia.getBoundingClientRect();
    if (!m.width || !r.width) return "none";
    return `translate(${(r.left - m.left).toFixed(1)}px, ${(r.top - m.top).toFixed(1)}px) scale(${(r.width / m.width).toFixed(4)}, ${(r.height / m.height).toFixed(4)})`;
  };

  // The ring and its words step back (and out of the Tab order) while a video is out.
  const setBackdrop = (on) => {
    section.classList.toggle("is-popped", on);
    [stage, controls, head].forEach((el) => { if (el) el.inert = on; });
  };

  function openPop(i, fromCard) {
    clearTimeout(animTimer);
    pop.classList.remove("is-dropping");
    if (previewEl) previewEl.pause();
    const card = fromCard || cards[mod(i, N)];
    const first = card.getBoundingClientRect();           // First

    if (popOpen) lift(current, false);
    load(i);
    lift(current, true);
    popOpen = true;
    pop.hidden = false;
    setBackdrop(true);

    if (!reduce) {
      pMedia.style.transition = "none";
      pMedia.style.transform = invert(first);              // Last + Invert
      pMedia.getBoundingClientRect();                      // commit the start pose
      pMedia.style.transition = `transform ${LIFT_MS}ms ${EASE}`;
      pMedia.style.transform = "";                         // Play
    }
    requestAnimationFrame(() => pop.classList.add("is-open"));
    pClose.focus({ preventScroll: true });

    // If the grown player doesn't fit on screen, bring it into view once.
    const r = pInner.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.top < 0 || r.bottom > vh) {
      const delta = (r.top + r.bottom) / 2 - vh / 2;
      window.scrollBy({ top: delta, behavior: reduce ? "auto" : "smooth" });
    }
  }

  function closePop(instant) {
    if (!popOpen) return;
    popOpen = false;
    clearTimeout(animTimer);
    pVideo.pause();
    pop.classList.remove("is-open");
    setBackdrop(false);
    const card = cards[current];

    const finish = () => {
      pop.hidden = true;
      pop.classList.remove("is-dropping");
      pMedia.style.transition = "";
      pMedia.style.transform = "";
      pVideo.removeAttribute("src"); // stop downloading
      pVideo.load();
      resetPlayState();
      lift(current, false);
      card.focus({ preventScroll: true });
      preview(frontIndex());
    };

    if (instant || reduce) { finish(); return; }
    pop.classList.add("is-dropping");
    pMedia.style.transition = `transform ${DROP_MS}ms ${EASE}`;
    pMedia.style.transform = invert(card.getBoundingClientRect()); // back into its slot
    animTimer = setTimeout(finish, DROP_MS + 20);
  }

  // Previous / next while a video is out: swap it in place and turn the ring
  // behind it, so closing drops the card back into the right slot.
  const popStep = (dir) => {
    const next = mod(current + dir, N);
    lift(current, false);
    goTo(next, false);
    load(next);
    lift(next, true);
  };

  pClose.addEventListener("click", () => closePop(false));
  pPrev.addEventListener("click", () => popStep(-1));
  pNext.addEventListener("click", () => popStep(1));
  if (pCta) pCta.addEventListener("click", () => closePop(true)); // then the link scrolls on

  // Esc closes from anywhere; arrows step through videos while focus is in the player.
  document.addEventListener("keydown", (e) => {
    if (!popOpen) return;
    if (e.key === "Escape") { e.preventDefault(); closePop(false); return; }
    if (e.key === "Tab") {
      // Keep Tab cycling through the caption bar while a video is out.
      const f = [...pInner.querySelectorAll("a[href], button:not([hidden])")].filter((el) => el.offsetParent);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      return;
    }
    if (N < 2 || !pop.contains(e.target)) return;
    if (e.key === "ArrowRight") { e.preventDefault(); popStep(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); popStep(-1); }
  });

  // Tap on the video: pause / play (Davis, Dec 4). Tap anywhere else: the card goes back.
  // The buttons and link in the caption bar keep their own jobs.
  const pFlash = pop.querySelector(".player-flash");
  const pState = pop.querySelector(".player-state");
  let flashTimer = 0;
  function togglePlay() {
    const pausing = !pVideo.paused;
    if (pausing) pVideo.pause();
    else { const p = pVideo.play(); if (p && p.catch) p.catch(() => {}); }
    pMedia.classList.toggle("is-paused", pausing);
    // Flash the icon for what just happened: pause bars when paused, play arrow when resumed.
    // While paused, a faint play arrow stays so the visitor knows it is waiting.
    pFlash.classList.toggle("shows-pause", pausing);
    pFlash.classList.remove("is-flashing");
    void pFlash.offsetWidth; // restart the animation
    pFlash.classList.add("is-flashing");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => pFlash.classList.remove("is-flashing"), 650);
    pState.textContent = pausing ? "Paused" : "Playing";
  }
  function resetPlayState() {
    pMedia.classList.remove("is-paused");
    pFlash.classList.remove("is-flashing", "shows-pause");
    pState.textContent = "";
  }
  pVideo.addEventListener("play", () => pMedia.classList.remove("is-paused"));

  document.addEventListener("click", (e) => {
    if (!popOpen || e === openingEvent) return; // ignore the very click that opened it
    if (e.target.closest(".player-info a, .player-info button")) return;
    if (pMedia.contains(e.target) && pVideo.getAttribute("src") && !pVideo.hidden) {
      togglePlay();
      return;
    }
    closePop(false);
  });

  // When a video finishes, it returns to the ring by itself.
  pVideo.addEventListener("ended", () => closePop(false));

  // Scrolled away or tab hidden: pause (it stays out until closed).
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      if (popOpen && !entries[0].isIntersecting) pVideo.pause();
    }, { threshold: 0.2 }).observe(pInner);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && popOpen) pVideo.pause(); });

  /* ---------- Start ---------- */
  measure();
  render();
  syncFront(false);
  section.classList.add("is-ready");

  let rt = null;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { measure(); render(); }, 120);
  });

  const onReduce = (e) => { reduce = e.matches; run(); preview(frontIndex()); };
  try { reduceMQ.addEventListener("change", onReduce); } catch (err) { reduceMQ.addListener(onReduce); }
})();
