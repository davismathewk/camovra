/* "Let's talk" window (Dec 21, Davis).
   Every Services card is a button with aria-controls="svc-talk", so modals.js opens and closes
   the window (Esc, backdrop click, focus back to the card). This file only:
   - puts the clicked card's service name in the title and a ready-made message in the box
   - on Send, opens WhatsApp (wa.me) with the typed message filled in, addressed to the business.
   A web page can't send a WhatsApp message by itself: WhatsApp opens on the visitor's phone or
   computer with the message ready, and they tap Send, so it goes from their own number. */
(function letsTalk() {
  "use strict";

  const BUSINESS = "918547596907";   // +91 85475 96907, digits only as wa.me needs
  const MAX = 1000;

  const dialog = document.getElementById("svc-talk");
  if (!dialog) return;
  const form = dialog.querySelector(".talk-form");
  const box = dialog.querySelector(".talk-msg");
  const title = dialog.querySelector(".svc-title");
  const error = dialog.querySelector(".talk-error");

  const defaultMessage = (service) =>
    "Hi Camovra! I'm interested in your " + service + " service. Could you tell me more about it?";

  function showError(on) {
    error.hidden = !on;
    box.setAttribute("aria-invalid", on ? "true" : "false");
  }

  document.querySelectorAll('.service-open[aria-controls="svc-talk"]').forEach((card) => {
    // Runs after modals.js has opened the window (it was added first).
    card.addEventListener("click", () => {
      const service = card.dataset.name || "advertising";
      title.textContent = service;
      box.value = defaultMessage(service);
      showError(false);
      requestAnimationFrame(() => {
        box.focus({ preventScroll: true });
        box.setSelectionRange(box.value.length, box.value.length);
      });
    });
  });

  box.addEventListener("input", () => { if (box.value.trim()) showError(false); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = box.value.trim().slice(0, MAX);
    if (!text) { showError(true); box.focus(); return; }
    const url = "https://wa.me/" + BUSINESS + "?text=" + encodeURIComponent(text);
    const win = window.open(url, "_blank");
    if (win) win.opener = null;              // the WhatsApp tab can't reach back into this page
    else window.location.href = url;         // pop-up blocked: open it in this tab
    if (typeof dialog.close === "function") dialog.close();
  });
})();
