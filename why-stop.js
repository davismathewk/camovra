/* Stop at "Why Us" (Dec 16, Davis: "when scrolled down, stop at why us. don't go continuously").
   Scrolling DOWN past the start of Why Us stops exactly where Why Us fills the screen under the nav
   (the poster with the chips, before the chips fly off). The rest of that flick, the trackpad's
   coasting "momentum", is swallowed; a fresh scroll carries on into the puzzle scrub as usual.
   - A fresh scroll is spotted at once: its deltas grow again (a coasting tail only shrinks), and
     the hold ends by itself after 3s. It never waits for a pause, so it never needs a tap.
   - Scrolling UP is never stopped.
   - Phone: when a finger flick's coasting crosses the stop going down, it stops there.
   - Reduced motion: off.
   To remove: delete this file and its <script> tag in index.html. */
(function whyStop() {
  "use strict";
  const why = document.getElementById("why");
  if (!why || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const header = document.querySelector(".site-header");
  const HOLD_MS = 3000;
  // page Y where Why Us's top sits right under the nav
  const stopY = () => Math.round(why.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0));

  let hold = false, holdEnd = 0, prev = 0, holdT = null;
  const endHold = () => { hold = false; clearTimeout(holdT); };
  const startHold = (a) => {
    hold = true; prev = a; holdEnd = performance.now() + HOLD_MS;
    clearTimeout(holdT); holdT = setTimeout(endHold, 220);   // a real pause also ends it
  };

  window.addEventListener("wheel", (e) => {
    if (e.ctrlKey) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const a = Math.abs(dy);
    if (hold) {
      if (dy < 0 || (performance.now() > holdEnd && a >= 4) || (a > prev * 1.5 && a >= 6)) endHold();   // scrolling up, or a fresh scroll
      else { prev = a; e.preventDefault(); clearTimeout(holdT); holdT = setTimeout(endHold, 220); return; }
    }
    if (dy <= 0 || Math.abs(e.deltaX) > a) return;
    const y = window.scrollY, s = stopY();
    if (y < s - 1 && y + dy >= s - 1) {   // this step would carry the page past the stop
      e.preventDefault();
      window.scrollTo({ top: s, behavior: "instant" });
      startHold(a);
    }
  }, { passive: false });

  // Phone: stop a coasting flick at the same place (only after the finger has lifted).
  // Only right after a finger lifts, so nav-link jumps (e.g. to About) still glide straight past.
  let coastUntil = 0, lastY = window.scrollY;
  window.addEventListener("touchstart", () => { coastUntil = 0; }, { passive: true });
  const up = () => { coastUntil = performance.now() + 2500; lastY = window.scrollY; };
  window.addEventListener("touchend", up, { passive: true });
  window.addEventListener("touchcancel", up, { passive: true });
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    if (performance.now() < coastUntil && y > lastY) {
      const s = stopY();
      if (lastY < s - 1 && y >= s - 1 && y - s < window.innerHeight) window.scrollTo({ top: s, behavior: "instant" });
    }
    lastY = window.scrollY;
  }, { passive: true });
})();
