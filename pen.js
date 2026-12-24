/* Violet pen notes (Dec 19, Davis, from his hand-annotated portfolio references).
   Handwritten tips, circles and underlines that draw themselves in when they come into view.
   Styles: pen.css. Remove the pen.css/pen.js tags in index.html to drop all of it
   (backup without them: backups/before-pen-notes/).

   EDIT
   - MARKS circle or underline words that are already on the page. "find" is the exact text
     (one line of text, as written in index.html); leave it out to mark the whole element.
     "phone" (Dec 23): false hides the mark on phones, "under"/"circle" draws that shape there instead.
   - NOTES are the handwritten tips with an arrow. "at" is the element the note sits next to,
     "pt" the point on it (tl, t, tr, l, c, r, bl, b, br), "dx"/"dy" a nudge in design pixels
     (1440px wide screen on desktop, 390px on phones), "ax"/"ay" how the note hangs off that point
     (0 = starts there, -0.5 = centred on it, -1 = ends there). "mouse"/"touch" are the words for
     mouse and touch screens; "phone" holds phone overrides, or false to hide it on phones.
   - "gate" keeps a note hidden while its section is mid-animation. */
(function () {
  "use strict";
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none)");
  const phoneMq = matchMedia("(max-width: 700px)");
  const $ = (s) => document.querySelector(s);

  const MARKS = [
    // Dec 21 (Davis): no pen on the first page (hero): its underline, circle and "scroll" note were removed.
    { in: ".offer-blurb", find: "under one roof", shape: "under" },
    { in: ".why-vs thead th:last-child", find: "Us", shape: "circle" },
    { in: "#clients .services-intro", find: "trust us", shape: "under" },
    { in: ".about-lead", find: "CAMOVRA ADVERTISING", shape: "under" },   // Dec 21 (Davis): only this in the two opening lines
    { in: ".ct-info", find: "one working day", shape: "circle", phone: "under" },
    // Dec 20 (Davis: "bring more writings with the violet pen")
    // Dec 21: "tied to a goal" underline removed with its row (Davis kept 4 rows in Them vs Us)
    { in: ".about-copy p:last-of-type", find: "professional excellence", shape: "under", phone: false },
    // About Us, more (Dec 20, Davis: "underline and circle important words and points in the about us page")
    { in: ".about-copy p:nth-of-type(2)", find: "Branding", shape: "circle", phone: false },
    { in: ".about-copy p:nth-of-type(2)", find: "Social Media Promotions", shape: "under", phone: false },
    { in: ".about-copy p:nth-of-type(2)", find: "capture attention", shape: "under" },
    { in: ".about-copy p:nth-of-type(2)", find: "stand out", shape: "circle", phone: false },
    { in: ".about-copy p:last-of-type", find: "cinematic visuals", shape: "under" },
    { in: ".about-copy p:last-of-type", find: "creativity", shape: "circle", phone: false },
    { in: ".about-copy p:last-of-type", find: "innovation", shape: "circle", phone: false },
    { in: ".ct-title .ct-us", shape: "under" },
  ];

  const works = $(".works"), posters = $(".posters");
  const NOTES = [
    { id: "sound", at: ".ws-main", pt: "tr", dx: 22, dy: -10, ax: 0, ay: -1,   // Dec 21 Davis: right side (was tl, dx -22, ax -1)   // Dec 21 Davis: above, on the plain background (was bl, dy -150, ay 0)
      mouse: "click for sound", touch: "tap for sound", arrow: "divel",
      gate: () => worksReady(), phone: { pt: "tr", dx: 14, dy: -12, ax: -1, ay: -1 } },
    { id: "swipe", at: ".ws-nav", pt: "r", dx: 18, dy: 0, ax: 0, ay: -0.5,
      mouse: "swipe or use the arrows", touch: "swipe for more", arrow: "back",
      gate: () => worksReady(), phone: { pt: "t", dx: 0, dy: -10, ax: -0.5, ay: -1 } },
    { id: "drag", at: ".ps-word--bottom", pt: "l", dx: -34, dy: 4, ax: -1, ay: -0.5,
      mouse: "drag the wall", touch: "swipe, or tap one", arrow: "both",
      gate: () => posters && posters.classList.contains("is-ready") && !$(".ps-hint.is-used"),
      phone: { pt: "t", dx: 0, dy: -14, ax: -0.5, ay: -1 } },
    { id: "cards", at: ".offer-wall .sv-fan", pt: "tl", dx: -8, dy: 175, ax: -1, ay: 0,
      mouse: "hover a card", touch: "tap a card", arrow: "curve",
      phone: { pt: "tl", dx: 19, dy: 52, ax: 0, ay: -1, arrow: "down" } },
    { id: "founder", at: ".w-lead img", pt: "t", dx: -40, dy: -10, ax: -0.5, ay: -1,
      mouse: "our founder", arrow: "down",
      phone: false },   // phones show "Founder and CEO" right under his photo, and the title fills the row above it
    { id: "write", at: ".ct-form", pt: "l", dx: -22, dy: 0, ax: -1, ay: -0.5,   // Dec 20 (Davis): close to the form
      mouse: "or just write to us here", arrow: "right", phone: false },
    // Dec 20 (Davis: "bring more writings with the violet pen")
    { id: "made", at: ".ps-word--top", pt: "r", dx: 34, dy: -6, ax: 0, ay: -0.5,
      mouse: "all made in-house", arrow: "down",
      gate: () => posters && posters.classList.contains("is-ready"), phone: false },
    { id: "diff", at: ".why-vs", pt: "t", dx: 0, dy: -26, ax: -0.5, ay: -1,
      mouse: "spot the difference", arrow: "down", phone: false,   // no room under WHY US? on phones
      // Dec 21 (Davis): only while the Them/Us table is on screen; it fades out for the logo join (script.js sets its opacity)
      gate: () => { const t = $(".why-vs"); return !t || !t.style.opacity || parseFloat(t.style.opacity) > 0.6; } },
    { id: "pause", at: "#clients .services-intro", pt: "r", dx: 40, dy: 0, ax: 0, ay: -0.5,
      mouse: "hover a row to pause it", touch: false, arrow: "down", phone: false },
    { id: "send", at: ".ct-form button[type=submit]", pt: "r", dx: 22, dy: 0, ax: 0, ay: -0.5,
      mouse: "hit send!", arrow: "back", phone: { pt: "r", dx: 14, dy: 0, ax: 0, ay: -0.5 } },
  ];

  function worksReady() {
    return works && !works.classList.contains("is-waiting") && !works.classList.contains("is-bursting")
      && !html.classList.contains("tagline-on");
  }

  const NS = "http://www.w3.org/2000/svg";
  function svg(viewBox, paths, cls) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", viewBox);
    s.setAttribute("class", cls);
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    paths.forEach((d, i) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      p.setAttribute("pathLength", "1");
      p.style.setProperty("--d", i);
      s.appendChild(p);
    });
    return s;
  }

  // Hand-drawn shapes. Circles/underlines stretch to the words (non-scaling stroke keeps the line even).
  const SHAPES = {
    circle: ["M150 7C104 0 36 3 13 20C-6 35 36 55 104 54C168 53 199 38 191 21C184 8 138 2 74 9"],
    under: ["M2 6C60 2 140 1 198 5", "M24 13C70 10 120 9 168 11"],
  };
  const ARROWS = {
    squiggle: ["M18 4C32 13 6 22 19 32S6 50 19 60", "M10 51L19 62L27 51"],
    curve: ["M4 52C24 22 58 10 104 16", "M92 6L105 16L91 25"],
    back: ["M96 22C70 30 36 30 8 18", "M18 9L7 18L19 25"],
    right: ["M4 14C34 26 66 28 100 16", "M88 8L101 16L89 24"],
    down: ["M30 4C54 14 60 36 44 58", "M36 48L44 60L54 50"],
    both: ["M14 16C40 6 62 28 88 16S118 8 126 14", "M24 8L12 16L24 24", "M115 6L127 14L116 22"],
    dive: ["M4 16C40 2 82 10 100 52", "M87 44L100 53L102 38"],   // Dec 21: over and down into the video
    divel: ["M106 16C70 2 28 10 10 52", "M23 44L10 53L8 38"],     // the same, mirrored (note on the right)
  };
  const ARROW_BOX = { squiggle: "0 0 34 66", curve: "0 0 110 60", back: "0 0 104 40", right: "0 0 106 34", down: "0 0 70 64", both: "0 0 140 30", dive: "0 0 110 60", divel: "0 0 110 60" };

  /* ---- marks ---- */
  function wrapText(el, find) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walk.nextNode())) {
      const i = n.data.indexOf(find);
      if (i < 0) continue;
      const mid = n.splitText(i);
      mid.splitText(find.length);
      const span = document.createElement("span");
      mid.parentNode.insertBefore(span, mid);
      span.appendChild(mid);
      return span;
    }
    return null;
  }
  const items = [];
  MARKS.forEach((m) => {
    const el = $(m.in);
    if (!el) return;
    const host = m.find ? wrapText(el, m.find) : el;
    if (!host) return;
    const shape = m.phone && phoneMq.matches ? m.phone : m.shape;
    host.classList.add("pen-mark", "pen-mark--" + shape);
    if (m.phone === false) host.classList.add("pen-off-phone");   // styled in phone.css
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const s = svg(shape === "under" ? "0 0 200 16" : "0 0 200 60", SHAPES[shape], "pen-shape");
    s.setAttribute("preserveAspectRatio", "none");
    s.querySelectorAll("path").forEach((p) => p.setAttribute("vector-effect", "non-scaling-stroke"));
    host.appendChild(s);
    items.push({ el: host, box: host, gate: null, drawn: false });
  });

  /* ---- notes ---- */
  function place(n) {
    const phone = phoneMq.matches;
    const o = phone && n.phone ? Object.assign({}, n, n.phone) : n;
    const anchor = $(o.at);
    const hide = (phone && n.phone === false) || !anchor;
    n.el.hidden = hide;
    if (hide) return;
    if (n.el.parentNode !== anchor.offsetParent && anchor.offsetParent) anchor.offsetParent.appendChild(n.el);
    const host = n.el.parentNode;
    const a = anchor.getBoundingClientRect(), h = host.getBoundingClientRect();
    const fx = { l: 0, tl: 0, bl: 0, t: 0.5, c: 0.5, b: 0.5, r: 1, tr: 1, br: 1 }[o.pt];
    const fy = { t: 0, tl: 0, tr: 0, l: 0.5, c: 0.5, r: 0.5, b: 1, bl: 1, br: 1 }[o.pt];
    const u = phone ? innerWidth / 390 : Math.min(innerWidth / 1440, innerHeight / 760);
    const x = a.left - h.left + host.scrollLeft + a.width * fx + o.dx * u;
    const y = a.top - h.top + host.scrollTop + a.height * fy + o.dy * u;
    n.el.style.left = x.toFixed(1) + "px";
    n.el.style.top = y.toFixed(1) + "px";
    n.el.style.setProperty("--ax", o.ax * 100 + "%");
    n.el.style.setProperty("--ay", o.ay * 100 + "%");
    if (n.phone && n.phone.arrow) {
      n.el.classList.toggle("pen-arrow--" + n.arrow, !phone);
      n.el.classList.toggle("pen-arrow--" + n.phone.arrow, phone);
      n.el.querySelector(".pen-arrow--main").style.display = phone ? "none" : "";
      n.el.querySelector(".pen-arrow--alt").style.display = phone ? "" : "none";
    }
  }
  const notes = [];
  NOTES.forEach((cfg) => {
    if (!$(cfg.at)) return;
    const el = document.createElement("div");
    el.className = "pen-note pen-note--" + cfg.id + " pen-arrow--" + cfg.arrow;
    el.setAttribute("aria-hidden", "true");
    const t = document.createElement("span");
    t.className = "pen-text";
    t.innerHTML = '<span class="pen-mouse"></span><span class="pen-touch"></span>';
    t.firstChild.textContent = cfg.mouse;
    t.lastChild.textContent = cfg.touch || cfg.mouse;
    if (cfg.touch === false) el.classList.add("pen-mouse-only");   // a hover-only tip: hidden on touch screens
    el.appendChild(t);
    el.appendChild(svg(ARROW_BOX[cfg.arrow], ARROWS[cfg.arrow], "pen-arrow pen-arrow--main"));
    if (cfg.phone && cfg.phone.arrow) el.appendChild(svg(ARROW_BOX[cfg.phone.arrow], ARROWS[cfg.phone.arrow], "pen-arrow pen-arrow--alt"));
    const n = Object.assign({ el, drawn: false }, cfg);
    document.body.appendChild(el);
    notes.push(n);
    items.push({ el, box: el, gate: cfg.gate || null, drawn: false });
  });

  // A circle or underline only makes sense on one line: if the words wrap (narrow screens), leave them unmarked.
  function checkSplit() { items.forEach((it) => { if (it.el.classList.contains("pen-mark")) it.el.classList.toggle("pen-split", it.el.getClientRects().length > 1); }); }
  // The line keeps its thickness when a shape is stretched, but then the browser measures the drawn
  // length on screen, so a wide mark (the big "Us") stopped short. Lengthen its dash by the stretch.
  function fitMarks() {
    document.querySelectorAll(".pen-mark > .pen-shape").forEach((s) => {
      const r = s.getBoundingClientRect(), v = s.viewBox.baseVal;
      s.style.setProperty("--len", Math.max(1, r.width / v.width, r.height / v.height).toFixed(3));
    });
  }
  function placeAll() { checkSplit(); fitMarks(); notes.forEach(place); }

  /* ---- the page you are on: a pen circle round its nav link (Dec 20, Davis) ----
     script.js already marks that link .is-current; the circle draws in when it does. */
  document.querySelectorAll(".site-nav .nav-list a").forEach((a) => {
    const s = svg("0 0 200 60", SHAPES.circle, "pen-shape pen-navring");
    s.setAttribute("preserveAspectRatio", "none");
    s.querySelectorAll("path").forEach((p) => p.setAttribute("vector-effect", "non-scaling-stroke"));
    if (getComputedStyle(a).position === "static") a.style.position = "relative";
    a.appendChild(s);
  });
  // Dec 22 (Davis): the poster wall ("More from us", the page after Works) has no nav link of its
  // own, so "Works" stays circled there too. Same 40%-down line as script.js's scroll-spy.
  const wall = $(".posters"), hdr = $(".site-header");
  function wallSpy() {
    if (!wall) return;
    const headH = hdr ? hdr.offsetHeight : 0;
    const probe = headH + (innerHeight - headH) * 0.4;
    const r = wall.getBoundingClientRect();
    html.classList.toggle("pen-nav-works", r.top <= probe && r.bottom > probe);
  }
  let spyQ = false;   // Dec 24: one check per frame (it queued one per scroll event)
  addEventListener("scroll", () => { if (!spyQ) { spyQ = true; requestAnimationFrame(() => { spyQ = false; wallSpy(); }); } }, { passive: true });
  addEventListener("resize", wallSpy);
  wallSpy();

  /* ---- draw in when seen ---- */
  let raf = 0;
  function tick() {
    raf = 0;
    const vh = innerHeight;
    let anyLive = false;
    for (const it of items) {
      if (it.el.hidden) continue;
      const r = it.box.getBoundingClientRect();
      const inView = r.bottom > vh * 0.06 && r.top < vh * 0.94 && r.width > 0;
      const ok = !it.gate || it.gate();
      it.el.classList.toggle("is-gated", !ok);
      if (inView) anyLive = true;
      if (inView && ok && !it.drawn) { it.drawn = true; it.el.classList.add("is-drawn"); }
    }
    return anyLive;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(() => { placeLive(); tick(); }); }
  // Notes ride on sticky/pinned pages, so only the ones near the screen are re-placed while scrolling.
  function placeLive() {
    const vh = innerHeight;
    notes.forEach((n) => {
      const a = $(n.at);
      if (!a) return;
      const r = a.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) place(n);
    });
  }
  if (reduce) html.classList.add("pen-still");
  const setTouch = () => html.classList.toggle("pen-touch-ui", touch.matches);
  setTouch();
  touch.addEventListener?.("change", setTouch);
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", () => { placeAll(); kick(); });
  phoneMq.addEventListener?.("change", () => { placeAll(); kick(); });
  // Sections animate on their own (burst, intro), so check now and then even without scrolling.
  setInterval(() => { if (!document.hidden) { placeLive(); tick(); } }, 400);
  const start = () => { placeAll(); tick(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  addEventListener("load", start);
})();
