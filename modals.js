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
