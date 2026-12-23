/* Black from "Why Us" to the last page (Dec 16, Davis).
   v3 (Davis: "dont need like this. transition into black when that page starts"): no more
   scroll-scrubbed fade with a grey band on screen. Instead the WHOLE screen changes colour
   together, as a short timed fade (FADE_MS), at the moment the page starts:
   - going down, when Why Us reaches the nav (where why-stop.js lands): off-white -> black;
   - going down, when Contact (the last page) reaches the nav: black -> off-white.
   Scrolling back up reverses each at the same points. Text flips dark/light at the middle of
   the fade so it is never grey on grey. The nav follows the same colours.
   Older versions: backups/before-contact-light, backups/before-whole-screen-fade.
   To remove: delete tail-dark.css + tail-dark.js and their two tags in index.html. */
(() => {
  const why = document.getElementById("why");
  const contact = document.getElementById("contact");
  // Dec 17 (Davis: order is now Why Us, Clients, Our Team, About): black for Why Us, off-white
  // again when Clients reaches the nav (its logos are dark marks), black again from About.
  const clients = document.getElementById("clients");
  const about = document.getElementById("about");
  if (!why) return;
  const FADE_MS = 650;     // length of the colour change
  const EARLY = 40;        // px: the change starts when the page's top is this close to the nav
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const html = document.documentElement;
  const header = document.querySelector(".site-header");
  let headH = header ? header.offsetHeight : 0;
  window.addEventListener("resize", () => { headH = header ? header.offsetHeight : 0; update(); });
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgb = (c) => `rgb(${c[0]} ${c[1]} ${c[2]})`;

  let t = 0, target = 0, raf = 0, prevNow = 0, lastT = -1, lastOn = null, lastNav = null;

  function paint() {
    const tq = Math.round(t * 200) / 200;
    if (tq !== lastT) {
      lastT = tq;
      const e = tq * tq * (3 - 2 * tq);                                // smooth start and end
      const f = Math.min(1, Math.max(0, (tq - 0.42) / 0.16));          // text flips at the middle
      const fs = f * f * (3 - 2 * f);
      html.style.setProperty("--tail-bg", rgb(mix([244, 244, 244], [0, 0, 0], e)));
      html.style.setProperty("--tail-fg", rgb(mix([28, 29, 32], [244, 244, 244], fs)));
      html.style.setProperty("--tail-ink", rgb(mix([20, 20, 20], [244, 244, 244], fs)));
      html.style.setProperty("--tail-muted", rgb(mix([76, 76, 79], [190, 190, 190], fs)));
      html.style.setProperty("--tail-dark", fs.toFixed(3));
    }
    const on = tq > 0;
    if (on !== lastOn) { lastOn = on; html.classList.toggle("tail-on", on); }
    // the nav takes the same colours whenever they are not plain off-white
    if (on !== lastNav) { lastNav = on; html.classList.toggle("tail-nav", on); }
  }

  function tick(now) {
    const dt = Math.min(64, now - prevNow);
    prevNow = now;
    const step = dt / FADE_MS;
    t = target > t ? Math.min(target, t + step) : Math.max(target, t - step);
    paint();
    raf = t !== target ? requestAnimationFrame(tick) : 0;
  }

  // black while the page under the nav is Why Us, or About / the statement (not Clients, Team, Contact)
  const topOf = (el) => (el ? el.getBoundingClientRect().top : Infinity);
  // Dec 17 (Davis: "dont bring black. make the whole site white itself"): set to false to bring the black back.
  const BLACK = false;
  function isDark(line) {
    if (!BLACK) return false;
    const wt = topOf(why), lt = topOf(clients), at = topOf(about), ct = topOf(contact);
    return (wt <= line && lt > line) || (at <= line && ct > line);
  }

  function update() {
    target = isDark(headH + EARLY) ? 1 : 0;
    if (reduce) { t = target; paint(); return; }
    if (t !== target && !raf) { prevNow = performance.now(); raf = requestAnimationFrame(tick); }
  }
  window.addEventListener("scroll", update, { passive: true });
  // first paint: no fade if the page opens already inside the black part
  t = isDark(headH + EARLY) ? 1 : 0;
  paint();
  update();
})();
