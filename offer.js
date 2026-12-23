/* Services "What we offer" (Dec 18-19, Davis).
   1. Entrance: when the page comes into view the photo fades up and "what we offer" rises in word
      by word. Plays again each time you come back. Reduced motion: nothing moves.
   2. Places the card wall on the right: --deck-left = just after the heading's widest word
      (at least half the page). The wall's hover, push-aside and fold are in modals.js. */
(function () {
  "use strict";
  const page = document.querySelector(".offer-page");
  if (!page) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!still && "IntersectionObserver" in window) {
    page.classList.add("is-ready");
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.intersectionRatio >= 0.35) page.classList.add("is-in");
        else if (!e.isIntersecting) page.classList.remove("is-in");
      });
    }, { threshold: [0, 0.35] }).observe(page);
  }

  const title = page.querySelector(".offer-title");
  function place() {
    const pb = page.getBoundingClientRect();
    let right = 0;
    title.querySelectorAll(".ow > span").forEach((s) => { right = Math.max(right, s.getBoundingClientRect().right); });
    const left = Math.max(pb.width * 0.5, right - pb.left + Math.max(40, pb.width * 0.035));
    page.style.setProperty("--deck-left", Math.round(left) + "px");
  }
  place();
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(place, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
})();
