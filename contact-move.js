/* Contact: the big email and phone start small in the empty space left of the form, then travel
   (and grow) to their own places in the row under the form as you scroll to the end (Dec 22, Davis).
   Scrolling back up plays it backwards.

   How it works: the two links never leave the row in index.html (.ct-big). This script only
   shifts them with transform, so the layout does not change. Each frame it measures
   "left space minus real place" and applies the part of that distance still left to travel.
   Phones have no space beside the form, and reduced-motion visitors skip it: both simply see
   the links in the row.
   Remove: delete this file and its tag in index.html. Backup: backups/before-contact-move. */
(function () {
  "use strict";
  const row = document.querySelector("#contact .ct-big");
  const form = document.querySelector("#contact .ct-form");
  if (!row || !form) return;
  const mail = row.querySelector('a[href^="mailto:"]');
  const tel = row.querySelector('a[href^="tel:"]');
  if (!mail || !tel) return;

  // EDIT
  const SMALL = 0.6;      // their size in the left space, against full size in their own row
  const MIN_PX = 18;      // but never smaller than this text size
  const GAP = 8;          // px between the email and the phone while they sit in the left space
  const FOLLOW = 0.16;    // how quickly they catch up with the scroll (1 = instantly)

  const twoColumns = matchMedia("(min-width: 701px)");   // same breakpoint as .ct-grid in styles.css
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const section = document.getElementById("contact"), header = document.querySelector(".site-header");
  const root = document.documentElement;
  let now = null, raf = 0;   // now: 0 = left space, 1 = own place

  const part = (t, a, b) => {   // t from a..b as an eased 0..1
    const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const shift = (el, x, y, size) => {
    el.style.transformOrigin = "0 0";
    el.style.transform = x || y || size !== 1 ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${size.toFixed(4)})` : "";
  };

  function frame() {
    raf = 0;
    if (!twoColumns.matches || calm.matches) { shift(mail, 0, 0, 1); shift(tel, 0, 0, 1); now = null; return; }

    // offsets inside the row are not affected by transforms, so these are the links' real places
    const r = row.getBoundingClientRect(), f = form.getBoundingClientRect();
    const ox = row.offsetLeft, oy = row.offsetTop;
    const own = (el) => ({ x: r.left + el.offsetLeft - ox, y: r.top + el.offsetTop - oy });
    const mailAt = own(mail), telAt = own(tel);

    // Travel starts when the row comes on screen (never before the section has reached the nav)
    // and ends just before the bottom of the page.
    const end = root.scrollHeight - innerHeight - 8;
    const arrive = section.getBoundingClientRect().top - (header ? header.offsetHeight : 0);
    const start = Math.min(scrollY + Math.max(r.bottom - innerHeight, arrive), end - 120);
    const goal = Math.min(1, Math.max(0, (scrollY - start) / (end - start)));
    if (now === null || r.top > innerHeight * 2) now = goal; else now += (goal - now) * FOLLOW;
    if (Math.abs(goal - now) < 0.001) now = goal;

    // Left space: the two lines sit together, just under the pen note at the middle of the form.
    const small = Math.min(1, Math.max(SMALL, MIN_PX / parseFloat(getComputedStyle(mail).fontSize)));
    const line = mail.offsetHeight * small + GAP;
    const top = f.top + f.height / 2 + 50;
    // The phone drops below the Submit button first, then slides right; the email follows it down.
    // Both grow to full size on the way.
    const telX = part(now, 0.15, 1), mailY = part(now, 0.25, 1);
    shift(tel, (r.left - telAt.x) * (1 - telX), (top + line - telAt.y) * (1 - part(now, 0, 0.6)), small + (1 - small) * telX);
    shift(mail, (r.left - mailAt.x) * (1 - mailY), (top - mailAt.y) * (1 - mailY), small + (1 - small) * mailY);

    if (now !== goal) queue();
  }
  function queue() { if (!raf) raf = requestAnimationFrame(frame); }

  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  if ("ResizeObserver" in window) new ResizeObserver(queue).observe(form);   // the description box grows as you type
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  queue();
})();
