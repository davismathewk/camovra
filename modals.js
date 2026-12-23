/* Camovra: Services windows (Dec 7)
   Each Services card has a <button class="service-open" aria-controls="svc-…">.
   Pressing it opens that <dialog> with showModal(), which gives us for free:
   - focus moves into the window and Tab stays inside it (the page behind is inert)
   - Esc closes it
   We add: click on the dark backdrop closes, focus returns to the card, the page
   behind does not scroll, and "Start a project" closes the window and goes to the form. */
(function serviceWindows() {
  "use strict";

  const root = document.documentElement;
  const triggers = document.querySelectorAll(".service-open[aria-controls]");
  if (!triggers.length) return;

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let returnTo = null; // the card button to focus again after closing

  function open(dialog, trigger) {
    if (!dialog || dialog.open) return;
    returnTo = trigger;
    root.classList.add("svc-lock");
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      // Very old browsers: show it in place, still closable with the buttons.
      dialog.setAttribute("open", "");
    }
    const sheet = dialog.querySelector(".svc-sheet");
    if (sheet) sheet.scrollTop = 0;
    // Start on the close button so Enter/Space can't accidentally fire the CTA.
    const closeBtn = dialog.querySelector(".svc-close");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function close(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close();
    else { dialog.removeAttribute("open"); onClosed(dialog); }
  }

  function onClosed() {
    root.classList.remove("svc-lock");
    if (returnTo) returnTo.focus({ preventScroll: true });
    returnTo = null;
  }

  triggers.forEach((btn) => {
    const dialog = document.getElementById(btn.getAttribute("aria-controls"));
    if (!dialog) return;
    btn.addEventListener("click", () => open(dialog, btn));
  });

  document.querySelectorAll(".svc-modal").forEach((dialog) => {
    dialog.addEventListener("close", onClosed);

    // A click whose target is the <dialog> itself landed on the backdrop
    // (the content all sits inside .svc-sheet).
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) close(dialog);
    });

    dialog.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", () => close(dialog));
    });

    // "Start a project": close, then scroll to the contact form and focus its first field.
    dialog.querySelectorAll("[data-go-contact]").forEach((link) => {
      link.addEventListener("click", (e) => {
        const target = document.getElementById("contact");
        if (!target) return; // let the plain link work
        e.preventDefault();
        returnTo = null; // don't jump back to the card
        close(dialog);
        root.classList.remove("svc-lock");
        target.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
        const first = target.querySelector("input, textarea");
        if (first) setTimeout(() => first.focus({ preventScroll: true }), reduceMotion() ? 0 : 600);
      });
    });
  });
})();

/* Services big type (Dec 11, Davis): hovering or focusing a card puts its data-lead (light line),
   data-name (bold line) and data-desc (text on the right) into the .sv-detail block under the
   cards. Leaving the cards puts the default words (data-default) back. */
(function () {
  const panel = document.querySelector(".sv-detail");
  const fan = document.querySelector(".sv-fan");
  if (!panel || !fan) return;
  const stack = panel.querySelector(".sv-head-stack");
  const text = panel.querySelector(".sv-detail-text");
  const first = stack.querySelector(".sv-head");
  const defL = first.querySelector(".sv-head-light").dataset.default;
  const defB = first.querySelector(".sv-head-bold").dataset.default;
  let current = null;

  // Each word sits in a clipping box (.sv-w) so it can rise in from below and sink out above.
  function fill(el, str, k) {
    el.textContent = "";
    str.split(/\s+/).filter(Boolean).forEach((w) => {
      const box = document.createElement("span"); box.className = "sv-w";
      const inner = document.createElement("span"); inner.className = "sv-wi";
      inner.style.setProperty("--k", k++); inner.textContent = w;
      box.appendChild(inner); el.appendChild(box); el.appendChild(document.createTextNode(" "));
    });
    return k;
  }
  fill(first.querySelector(".sv-head-bold"), defB, fill(first.querySelector(".sv-head-light"), defL, 0));

  // The old words sink out first; only then do the new words rise in (staggered), in their card colour.
  function set(l, b, t, on, tone) {
    // Never two texts at once. Anything still leaving goes now. A text whose words have not risen
    // yet (switched again within 340ms) is dropped straight away instead of animated out.
    stack.querySelectorAll(".sv-head.is-out").forEach((h) => h.remove());
    let old = stack.querySelector(".sv-head");
    const head = old.cloneNode(true);
    head.classList.remove("is-in"); head.removeAttribute("aria-hidden");
    fill(head.querySelector(".sv-head-bold"), b, fill(head.querySelector(".sv-head-light"), l, 0));
    head.style.color = tone || "";
    if (old.dataset.t && performance.now() - old.dataset.t < 340) { old.remove(); }
    else {
      old.classList.remove("is-in"); old.classList.add("is-out"); old.setAttribute("aria-hidden", "true");
      setTimeout(() => old.remove(), 340);   // the old words are gone before the new ones start
    }
    head.dataset.t = performance.now();
    stack.appendChild(head);
    void head.offsetWidth; head.classList.add("is-in");
    text.textContent = t;
    text.style.setProperty("--tone", tone || "");
    panel.classList.remove("is-on");
    void panel.offsetWidth; panel.classList.add("is-on");
    panel.classList.toggle("is-default", !on);
  }
  // Slide the neighbours aside (desktop fan only). The overlap o (plus a little for the tilt)
  // is shared out: cards before the hovered one move left in steps (the first stays put),
  // cards after it move right in steps (the last stays put), so the edges never move.
  const items = [...fan.querySelectorAll(".sv-item")];
  const canSlide = () => !fan.classList.contains("is-wall") &&   // the wall has no overlap to open up
    matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1001px)").matches;
  // Wall layout, "physics": a card never passes through another. When a card is pointed at, every
  // card stacked IN FRONT of it that covers it glides out of the way (the shortest way that fits
  // inside the page; if there isn't room it also eases back a little, i.e. shrinks up to 20%).
  // Only when nothing covers it any more does the card move to the front of the stack and come
  // forward. It stays in front afterwards: the wall keeps that new stacking order.
  const wallMode = () => fan.classList.contains("is-wall") &&
    matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1001px)").matches;
  let order = null;                // stacking rank of each card, 1 = back
  let token = 0;
  function initOrder() {
    if (order) return;
    order = items.map((li) => parseInt(getComputedStyle(li).zIndex, 10) || 1);
    applyOrder();
  }
  function applyOrder() { items.forEach((li, i) => (li.style.zIndex = order[i])); }
  function clearMoves(li) {
    ["--wx", "--wy", "--ws"].forEach((v) => li.style.removeProperty(v));
    li.style.removeProperty("transform-origin");
  }
  function wallPush(h) {
    const my = ++token;
    initOrder();
    items.forEach((li, i) => { clearMoves(li); if (i !== h) li.classList.remove("is-raised"); });
    if (h < 0) return;
    const A = items[h];
    const fr = fan.getBoundingClientRect();
    const nav = (document.querySelector(".site-header") || A).getBoundingClientRect().bottom;
    const below = (document.querySelector(".sv-head-stack") || fan).getBoundingClientRect().top;
    let minX = Math.max(16, innerWidth * 0.048) + 12 - fr.left, maxX = innerWidth - Math.max(16, innerWidth * 0.051) - 12 - fr.left;
    let minY = nav + 40 - fr.top, maxY = below - 10 - fr.top;   // cards never rise closer than 40px to the nav (tilt included they keep >= 30px)
    // Dec 19: inside a [data-wall-bounds] panel (Services on the right of "What we offer") cards
    // are pushed only within that panel, never over the heading on the left.
    const bounds = fan.closest("[data-wall-bounds]");
    if (bounds) {
      const q = bounds.getBoundingClientRect();
      minX = Math.max(minX, q.left + 6 - fr.left);
      maxX = Math.min(maxX, q.right - 6 - fr.left);
      minY = Math.max(minY, q.top + 6 - fr.top);
    }
    const ex = A.offsetWidth * 0.03 + 8, ey = A.offsetHeight * 0.03 + 8, gap = 10;
    const a = { x1: A.offsetLeft - ex, x2: A.offsetLeft + A.offsetWidth + ex, y1: A.offsetTop - ey - 6, y2: A.offsetTop + A.offsetHeight + ey };
    const blockers = [];
    items.forEach((li, i) => {
      if (i === h || order[i] < order[h]) return;          // cards behind it never block it
      const r = { x1: li.offsetLeft, y1: li.offsetTop, x2: li.offsetLeft + li.offsetWidth, y2: li.offsetTop + li.offsetHeight };
      if (Math.min(r.x2, a.x2) - Math.max(r.x1, a.x1) <= 0 || Math.min(r.y2, a.y2) - Math.max(r.y1, a.y1) <= 0) return;
      const W = r.x2 - r.x1, H = r.y2 - r.y1;
      const dirs = [
        { need: r.x2 - (a.x1 - gap), room: r.x1 - minX, size: W, sx: -1, sy: 0, o: "0% 50%" },
        { need: (a.x2 + gap) - r.x1, room: maxX - r.x2, size: W, sx: 1, sy: 0, o: "100% 50%" },
        { need: r.y2 - (a.y1 - gap), room: r.y1 - minY, size: H, sx: 0, sy: -1, o: "50% 0%" },
        { need: (a.y2 + gap) - r.y1, room: maxY - r.y2, size: H, sx: 0, sy: 1, o: "50% 100%" },
      ];
      dirs.forEach((d) => {
        d.move = Math.max(0, Math.min(d.need, d.room));
        d.shrink = Math.max(0, d.need - d.move);
        d.ok = d.shrink <= d.size * 0.2;
        d.cost = d.move + d.shrink * 3;                       // prefer gliding over shrinking
      });
      const ok = dirs.filter((d) => d.ok).sort((p, q) => p.cost - q.cost);
      const d = ok[0] || dirs.sort((p, q) => (q.move + q.size * 0.2) / q.need - (p.move + p.size * 0.2) / p.need)[0];
      const shrink = Math.min(d.shrink, d.size * 0.2);
      li.style.setProperty("--wx", (d.sx * d.move).toFixed(1) + "px");
      li.style.setProperty("--wy", (d.sy * d.move).toFixed(1) + "px");
      li.style.setProperty("--ws", (1 - shrink / d.size).toFixed(3));
      li.style.transformOrigin = d.o;
      blockers.push(li.querySelector(".sv-card"));
    });
    // Bring it forward only once no card in front of it overlaps it any more.
    const card = A.querySelector(".sv-card");
    const start = performance.now();
    const hit = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3;
    (function wait() {
      if (my !== token) return;
      const r = card.getBoundingClientRect();
      const r2 = { left: r.left - ex + 8, right: r.right + ex - 8, top: r.top - ey + 2, bottom: r.bottom + ey - 8 };
      if (blockers.some((b) => hit(r2, b.getBoundingClientRect())) && performance.now() - start < 1300) { requestAnimationFrame(wait); return; }
      const top = Math.max(...order);
      if (order[h] !== top) { order = order.map((z, i) => (i === h ? top : z > order[h] ? z - 1 : z)); applyOrder(); }
      A.classList.add("is-raised");
    })();
  }
  function slide(h) {
    const n = items.length;
    items.forEach((li, i) => li.classList.toggle("is-active", i === h));
    if (wallMode()) { wallPush(h); return; }
    items.forEach((li) => { li.style.removeProperty("--wx"); li.style.removeProperty("--wy"); });
    if (h < 0 || !canSlide()) { items.forEach((li) => li.style.removeProperty("--dx")); return; }
    const a = items[0], b = items[1];
    const o = a.offsetLeft + a.offsetWidth - b.offsetLeft + a.offsetWidth * 0.06;
    const gaps = n - 2;                       // gaps that can absorb the opening
    if (h === n - 1) { items.forEach((li) => li.style.removeProperty("--dx")); return; } // last card is on top already
    const A = (o * h) / gaps;   // taken from the left side
    const B = o - A;            // taken from the right side
    items.forEach((li, i) => {
      let dx = 0;
      if (i <= h && h > 0) dx = -A * (i / h);
      else if (i > h && B > 0) dx = B * ((n - 1 - i) / (n - 2 - h));
      li.style.setProperty("--dx", dx.toFixed(1) + "px");
    });
  }
  function show(card) {
    if (card === current) return;
    if (fan.classList.contains("is-folded") || fan.classList.contains("is-folding")) return; // no hover while folding
    current = card;
    slide(items.indexOf(card.closest(".sv-item")));
    set(card.dataset.lead || "", card.dataset.name || "", card.dataset.desc || "", true,
        getComputedStyle(card).getPropertyValue("--sv-tone").trim());
  }
  function reset() {
    if (!current) return;
    current = null;
    slide(-1);
    set(defL, defB, text.dataset.default, false, "");
  }

  // Switch cards only when the pointer really moves onto another card (pointermove), never
  // because a card slid or straightened under a still pointer, so nothing flickers.
  fan.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const card = e.target.closest && e.target.closest(".sv-card");
    if (card && card !== current) show(card);
  });
  fan.querySelectorAll(".sv-card").forEach((card) => {
    card.addEventListener("focus", () => show(card));
  });
  fan.addEventListener("mouseleave", reset);
  fan.addEventListener("focusout", (e) => { if (!fan.contains(e.relatedTarget)) reset(); });
})();

/* Services fold / unfold on scroll (Dec 11, Davis): when the Services section comes into view the
   cards unfold from a stack in the middle into their row; when it scrolls away they come back
   together and fold. The stack offset of each card (--fx) is measured from the layout, and the
   cards nearest the middle move first (--fd delay). Reduced motion: no folding at all. */
(function () {
  const fan = document.querySelector(".sv-fan");
  const section = document.getElementById("services");
  if (!fan || !section || !("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const items = [...fan.querySelectorAll(".sv-item")];
  const mid = (items.length - 1) / 2;
  let animTimer = 0;

  function measure() {
    const cx = fan.clientWidth / 2;
    const base = items[0].offsetParent === fan ? 0 : fan.offsetLeft;   // offsets are from the section
    items.forEach((li, i) => {
      li.style.setProperty("--fx", (cx - (li.offsetLeft - base + li.offsetWidth / 2)).toFixed(1) + "px");
      // vertical offset to the middle too (used by the scattered wall layout, .is-wall)
      const baseY = li.offsetParent === fan ? 0 : fan.offsetTop;
      li.style.setProperty("--fy", (fan.clientHeight / 2 - (li.offsetTop - baseY + li.offsetHeight / 2)).toFixed(1) + "px");
      li.style.setProperty("--fd", (Math.abs(i - mid) * 35) + "ms");
    });
  }
  function setFolded(folded) {
    if (fan.classList.contains("is-folded") === folded) return;
    fan.classList.add("is-folding");
    fan.classList.toggle("is-folded", folded);
    if (folded) { fan.dispatchEvent(new Event("mouseleave")); }   // drop any hover state
    clearTimeout(animTimer);
    animTimer = setTimeout(() => fan.classList.remove("is-folding"), 700);
  }

  measure();
  fan.classList.add("is-folded");            // start folded; the observer unfolds it in view
  addEventListener("resize", measure);

  // Watch the card row itself, in the part of the screen below the sticky nav: unfold once
  // nearly all of it is visible, fold again as soon as a good part of it scrolls away.
  const navH = (document.querySelector(".site-header") || {}).offsetHeight || 0;
  new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.intersectionRatio >= 0.85) setFolded(false);
      else if (e.intersectionRatio < 0.6) setFolded(true);
    });
  }, { rootMargin: `-${navH}px 0px 0px 0px`, threshold: [0, 0.3, 0.5, 0.6, 0.7, 0.85, 0.95, 1] }).observe(fan);
})();

