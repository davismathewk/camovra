/* Slowly changing pastel backgrounds after the hero (Dec 26, Davis). Styles: pastel.css.
   Each colour layer is two stacked sheets: the bottom one holds the current colour, the top one
   fades in with the next. Only opacity is animated, which the graphics chip does on its own,
   so scrolling stays smooth, and nothing runs at all between changes. */
(() => {
  /* ===== Edit here ===== */
  const COLOURS = [
    "#fdf2f5",   // light pink
    "#f1f7fc",   // light blue
    "#f5f3fb",   // light lavender
    "#f1f9f5",   // light mint
    "#fdf6f0",   // light peach
  ];
  const EVERY_MS = 5000;    // a new colour starts this often
  const FADE_MS = 2500;     // how long each change takes

  const html = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const metaHero = meta && meta.content;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const addLayer = (parent, cls = "") => {
    if (!parent) return null;
    const el = document.createElement("div");
    el.className = `pastel-bg ${cls}`.trim();
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = "<i></i><i></i>";
    parent.prepend(el);
    return { base: el.firstChild, next: el.lastChild, anim: null };
  };
  const layers = [
    addLayer(document.body, "pastel-bg--page"),
    addLayer(document.querySelector(".works")),       // Works slides over the hero, so it needs its own
    addLayer(document.querySelector(".site-header")),
    addLayer(document.querySelector(".wst-shade")),
  ].filter(Boolean);

  let i = 0, timer = 0, covered = false;

  const settle = (layer, colour) => {
    layer.base.style.backgroundColor = colour;
    if (layer.anim) { layer.anim.cancel(); layer.anim = null; }
  };
  // the phone browser's own bar follows the page colour; off-white on the hero
  const paintBar = () => { if (meta) meta.content = covered ? COLOURS[i] : metaHero; };

  const change = () => {
    if (document.hidden) return;
    const from = COLOURS[i];
    i = (i + 1) % COLOURS.length;
    const to = COLOURS[i];
    layers.forEach((layer) => {
      settle(layer, from);
      layer.next.style.backgroundColor = to;
      layer.anim = layer.next.animate({ opacity: [0, 1] }, { duration: FADE_MS, easing: "ease-in-out", fill: "forwards" });
      layer.anim.onfinish = () => settle(layer, to);
    });
    paintBar();
  };

  // The clock only runs past the hero (works.js sets html.hero-covered there).
  const sync = () => {
    const now = html.classList.contains("hero-covered");
    if (now === covered) return;
    covered = now;
    paintBar();
    clearInterval(timer);
    if (covered && !reduce) timer = setInterval(change, EVERY_MS);   // reduced motion: stays on the first colour
  };

  layers.forEach((layer) => settle(layer, COLOURS[0]));
  html.classList.add("pastel");
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ["class"] });
  sync();
})();
