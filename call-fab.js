/* Floating Call & WhatsApp button (Jan 2, 2027). Styles: call-fab.css.
   - Desktop (hover-capable fine pointer, > 700px): CSS handles hover opening; JS keeps
     aria-expanded in sync and clears focus on mouseleave so the menu closes cleanly.
   - Mobile / touch devices (or <= 700px): clicking/tapping the phone button toggles the
     Call / WhatsApp menu; tapping outside, choosing an option, pressing Escape, or
     scrolling back to the hero closes it. Also lifts above the Works NEXT button on phones. */
(() => {
  "use strict";

  const root = document.getElementById("call-fab");
  if (!root) return;

  const btn = root.querySelector(".call-fab-btn");
  const menu = root.querySelector(".call-fab-menu");
  if (!btn || !menu) return;

  const html = document.documentElement;
  const hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  const phoneMQ = window.matchMedia("(max-width: 700px)");
  const isHoverMode = () => hoverMQ.matches && !phoneMQ.matches;

  let open = false;
  let lastPointer = "";

  const setOpen = (next) => {
    open = !!next;
    root.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };

  btn.addEventListener("pointerdown", (e) => {
    lastPointer = e.pointerType || "";
  });

  // Mobile / touch / phone-width click toggles the menu; keyboard activation also toggles it.
  btn.addEventListener("click", (e) => {
    const isClickMode = !isHoverMode() || lastPointer === "touch" || lastPointer === "pen";
    const isKeyboard = e.detail === 0;
    if (isClickMode || isKeyboard) {
      e.stopPropagation();
      setOpen(!open);
    }
    lastPointer = "";
  });

  // Desktop hover syncs aria-expanded and ensures clean close on mouseleave
  root.addEventListener("mouseenter", () => {
    if (isHoverMode()) btn.setAttribute("aria-expanded", "true");
  });

  root.addEventListener("mouseleave", () => {
    if (isHoverMode()) {
      setOpen(false);
      if (document.activeElement && root.contains(document.activeElement)) {
        document.activeElement.blur();
      }
    }
  });

  // Close when tapping/clicking anywhere outside the widget
  document.addEventListener("pointerdown", (e) => {
    if (open && !root.contains(e.target)) setOpen(false);
  });

  // Close on Escape and return focus to the button if focus was inside the widget
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const wasInside = root.contains(document.activeElement);
    if (open || wasInside) {
      setOpen(false);
      if (wasInside) btn.focus();
    }
  });

  // Close after picking Call or WhatsApp
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  // Close automatically if the visitor scrolls back to the hero (or intro/tagline hides the button)
  const syncVisibility = () => {
    const visible = html.classList.contains("hero-covered")
      && !html.classList.contains("intro-play")
      && !html.classList.contains("tagline-on");
    if (!visible && open) setOpen(false);
  };
  new MutationObserver(syncVisibility).observe(html, { attributes: true, attributeFilter: ["class"] });

  // On phones, lift the button cleanly above Works' NEXT button whenever NEXT is in the lower-right corner
  let liftTick = false;
  let lastLift = -1;
  const syncLift = () => {
    liftTick = false;
    let lift = 0;
    if (phoneMQ.matches && html.classList.contains("hero-covered")) {
      const nextBtn = document.querySelector(".wst-step--next");
      if (nextBtn) {
        const r = nextBtn.getBoundingClientRect();
        const vh = window.innerHeight;
        // Default mobile FAB sits at bottom: 18px..70px on the right edge
        if (r.height > 0 && r.bottom > vh - 96 && r.top < vh) {
          lift = Math.max(0, Math.min(140, Math.ceil(vh - r.top - 18 + 12)));
        }
      }
    }
    if (lift !== lastLift) {
      lastLift = lift;
      root.style.setProperty("--fab-lift", lift ? `${lift}px` : "0px");
    }
  };
  const queueLift = () => {
    if (!liftTick) {
      liftTick = true;
      requestAnimationFrame(syncLift);
    }
  };
  window.addEventListener("scroll", queueLift, { passive: true });
  window.addEventListener("resize", queueLift);
  syncLift();
})();
