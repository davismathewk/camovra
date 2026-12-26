/* Camovra: tagline page between the hero and Works (Dec 17, Davis)
   When the hero lifts up, a black page shows, text dead centre:
     1. "We make great advertisements." rises in word by word; a red stroke sweeps under
        "advertisements" and three small sparks pop off the full stop.
     2. "And We'll do it for you" is typed in live, with a blinking caret.
     3. Every letter flies into the middle, where the Camovra sphere (the orb in works.js)
        grows, bursts, and the Works page appears.
   It plays once per page load, when Works first fills the screen (works.js calls play()).
   Scrolling down while it plays skips ahead (it never blocks the page); scrolling up works.
   Reduced motion: skipped, Works shows straight away.
   Analogy: a film's title card that dissolves into the first shot.
   To remove it: delete the <div class="ws-tag"> in index.html and the two tagline tags. */
(() => {
  // Timings in ms. TYPE = time per typed letter.
  const T = { WORD: 110, RISE: 720, LINE: 650, STROKE_IN: 520, STROKE_HOLD: 520, STROKE_OUT: 420,
              CARET: 1750, TYPE_START: 2050, TYPE: 55, HOLD: 750, MORPH: 820, ORB_AT: 380, FADE: 600 };

  const tag = document.querySelector(".ws-tag");
  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!tag) return;
  if (reduce || !tag.animate) { tag.remove(); return; }

  // Split the lines into letters (words kept together so a line never breaks inside a word).
  const split = (el) => {
    const out = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "ws-tag-word";
            [...p].forEach((ch) => {
              const c = document.createElement("span");
              c.className = "ws-tag-ch";
              c.textContent = ch;
              w.appendChild(c);
              out.push(c);
            });
            frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return out;
  };
  const line1 = tag.querySelector(".ws-tag-l1");
  const line2 = tag.querySelector(".ws-tag-l2");
  const chars1 = split(line1);
  const chars2 = split(line2);
  const words1 = [...line1.querySelectorAll(".ws-tag-word")];
  const red = line1.querySelector(".ws-tag-red");
  const caret = document.createElement("span");
  caret.className = "ws-tag-caret";
  caret.setAttribute("aria-hidden", "true");
  tag.classList.add("is-ready");   // line 1 hidden under its mask, line 2 letters hidden

  // Nav: light text on a clear bar while the black page sits under it.
  let active = true;
  const header = document.querySelector(".site-header");
  const syncNav = () => {
    const sec = tag.parentElement;
    if (!sec) return;
    const r = sec.getBoundingClientRect(), h = header ? header.offsetHeight : 0;
    html.classList.toggle("tagline-on", active && r.top <= h && r.bottom > h);
  };
  let tick = false;
  window.addEventListener("scroll", () => {
    if (!active || tick) return;
    tick = true;
    requestAnimationFrame(() => { tick = false; syncNav(); });
  }, { passive: true });
  window.addEventListener("resize", syncNav);
  syncNav();

  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearAll = () => { timers.forEach(clearTimeout); timers.length = 0; };

  let phase = "idle";   // idle | play | morph | done
  let t0 = 0, burstFn = null, burstDelay = 1550, mainEl = null;

  // ---- 1. Line one: words rise from under a mask, then the red stroke and sparks ----
  const playLine1 = () => {
    words1.forEach((w, i) => {
      w.animate([
        { transform: "translateY(105%)", opacity: 0 },
        { transform: "translateY(0)", opacity: 1 },
      ], { duration: T.RISE, delay: i * T.WORD, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    });
    if (red) {
      const s = document.createElement("span");
      s.className = "ws-tag-stroke";
      s.setAttribute("aria-hidden", "true");
      red.appendChild(s);
      const at = words1.indexOf(red.querySelector(".ws-tag-word")) * T.WORD + T.RISE * 0.55;
      s.animate([
        { transform: "scaleX(0)", transformOrigin: "0 50%" },
        { transform: "scaleX(1)", transformOrigin: "0 50%", offset: 0.4 },
        { transform: "scaleX(1)", transformOrigin: "100% 50%", offset: 0.62 },
        { transform: "scaleX(0)", transformOrigin: "100% 50%" },
      ], { duration: T.STROKE_IN + T.STROKE_HOLD + T.STROKE_OUT, delay: at, easing: "cubic-bezier(.6,0,.3,1)", fill: "both" })
        .onfinish = () => s.remove();
      // three small sparks off the full stop
      const dot = chars1[chars1.length - 1];
      const box = document.createElement("span");
      box.className = "ws-tag-sparks";
      box.setAttribute("aria-hidden", "true");
      [-55, -15, 25].forEach((deg, k) => {
        const sp = document.createElement("i");
        sp.style.rotate = deg + "deg";
        box.appendChild(sp);
        sp.animate([
          { transform: "translateX(0.15em) scaleX(0)", opacity: 1 },
          { transform: "translateX(0.35em) scaleX(1)", opacity: 1, offset: 0.45 },
          { transform: "translateX(0.75em) scaleX(0)", opacity: 0 },
        ], { duration: 520, delay: at + T.STROKE_IN + k * 40, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" });
      });
      dot.appendChild(box);
      later(() => box.remove(), at + T.STROKE_IN + 900);
    }
  };

  // ---- 2. Line two: typed in letter by letter ----
  let typed = 0;
  const typeNext = () => {
    if (phase !== "play") return;
    if (typed >= chars2.length) { later(endTyping, T.HOLD); return; }
    const c = chars2[typed++];
    c.classList.add("is-on");
    c.after(caret);
    const ch = c.textContent;
    // a little human rhythm: tiny pause after a word or an apostrophe
    const next = chars2[typed];
    const gap = T.TYPE + (next && next.parentElement !== c.parentElement ? T.TYPE * 1.4 : 0) + Math.random() * 25 - 10 + (ch === "'" ? 30 : 0);
    later(typeNext, gap);
  };
  const endTyping = () => {
    caret.classList.add("is-done");
    later(morph, 260);
  };

  // ---- 3. Letters fly into the middle, the orb grows there and bursts into Works ----
  const morph = () => {
    if (phase === "morph" || phase === "done") return;
    phase = "morph";
    clearAll();
    caret.remove();
    // make sure everything is showing (after a skip)
    words1.forEach((w) => { w.getAnimations().forEach((a) => a.finish()); });
    chars2.forEach((c) => c.classList.add("is-on"));
    const m = mainEl.getBoundingClientRect();
    const cx = m.left + m.width / 2, cy = m.top + m.height / 2;
    const all = chars1.concat(chars2);
    all.forEach((c) => {
      const r = c.getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      const swirl = (Math.random() - 0.5) * 0.35;   // slight curve so they spiral in
      c.animate([
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1, filter: "blur(0)" },
        { transform: `translate(${(dx * 0.45 - dy * swirl).toFixed(1)}px,${(dy * 0.45 + dx * swirl).toFixed(1)}px) scale(0.75) rotate(${(swirl * 120).toFixed(0)}deg)`, opacity: 1, filter: "blur(0)", offset: 0.5 },
        { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(0.1) rotate(${(swirl * 240).toFixed(0)}deg)`, opacity: 0, filter: "blur(2px)" },
      ], { duration: T.MORPH, delay: Math.min(220, d * 0.12) * Math.random(), easing: "cubic-bezier(.55,0,.75,.4)", fill: "both" });
    });
    // the orb (works.js) grows where the letters land
    later(() => {
      if (burstFn) burstFn();
      // when the orb blows apart, the black page fades away and Works shows
      later(() => {
        tag.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.FADE, easing: "ease-out", fill: "forwards" })
          .onfinish = finish;
        active = false;
        html.classList.remove("tagline-on");
      }, Math.max(0, burstDelay - 120));
    }, T.ORB_AT);
  };

  const finish = () => {
    phase = "done";
    active = false;
    html.classList.remove("tagline-on");
    removeSkip();
    tag.remove();
  };

  // ---- Skip ahead: a scroll down, swipe up or Down key while it plays ----
  // (the first 1.6s ignore the trackpad's leftover momentum from the glide)
  const skip = (e) => {
    if (phase !== "play") return;
    if (e && e.cancelable) e.preventDefault();
    if (performance.now() - t0 < 600) return;   // Dec 21: was 1600 (the fresh-gesture check already drops leftover momentum)
    clearAll();
    words1.forEach((w) => w.getAnimations().forEach((a) => a.finish()));
    chars2.forEach((c) => c.classList.add("is-on"));
    later(morph, 180);
  };
  // Dec 17 (Davis, smooth triggers): only a NEW scroll gesture skips. The tail of the flick
  // that brought you here (trackpad momentum can run 2s+) is swallowed and never skips the text.
  let wLastT = 0, wLastA = 0, wFalling = false;
  const onWheel = (e) => {
    if (e.deltaY <= 0 || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const now = performance.now(), a = Math.abs(e.deltaY);
    const fresh = now - wLastT > 300 || (wFalling && a >= 8 && a > wLastA * 1.6);
    wFalling = a < wLastA || (wFalling && a === wLastA);
    wLastT = now; wLastA = a;
    if (!fresh) { if (phase === "play" && e.cancelable) e.preventDefault(); return; }
    skip(e);
  };
  let ty = null;
  const onTouchStart = (e) => { ty = e.touches.length === 1 ? e.touches[0].clientY : null; };
  const onTouchMove = (e) => { if (ty !== null && ty - e.touches[0].clientY > 10) skip(e); };
  const onKey = (e) => { if (["ArrowDown", "PageDown", " ", "Spacebar"].includes(e.key) && !e.shiftKey) skip(e); };
  const removeSkip = () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKey);
  };

  window.CamovraTagline = {
    // works.js asks before its burst: play only if Works is really on screen
    wants(section) {
      if (phase !== "idle") return false;
      const r = section.getBoundingClientRect();
      if (r.bottom < (window.camovraVH ? window.camovraVH() : window.innerHeight) * 0.6) { finish(); return false; }   // landed further down the page: skip (Dec 25: CSS screen height, see index.html)
      return true;
    },
    play(section, main, startBurst, delay) {
      phase = "play";
      t0 = performance.now();
      mainEl = main;
      burstFn = startBurst;
      burstDelay = delay || burstDelay;
      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("keydown", onKey);
      playLine1();
      later(() => { line2.prepend(caret); }, T.CARET);
      later(typeNext, T.TYPE_START);
    },
  };
})();
