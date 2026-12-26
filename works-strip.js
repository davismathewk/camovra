/* Camovra: Works page as two rows of playing videos (Dec 20, Davis's reference:
   "make the second page like this, here instead of photos we use videos").
   - Top row hangs from under the nav, bottom row stands on the bottom edge; each tile has a
     different height, with the client name and kind of video as a small caption.
   - The rows drift slowly in opposite directions (they pause while you hover them).
   - A small title sits in the middle.
   - Click a video = it opens in the middle player with sound (works.js), with prev/next.
     Close with the x, Esc, or a click outside.
   The tiles are canvases that copy frames from works.js's hidden video players, so 9 videos
   play however many tiles there are. Turn the whole thing off with STRIP = false in works.js.
   Styles: works-strip.css. Backup of the page before: backups/works-before-strips/ */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains("works-strip")) return;
  const section = document.getElementById("works");
  if (!section) return;

  // tile heights, as a share of the tallest tile in the row (the up-and-down rhythm of the reference)
  const TOP_H = [0.62, 0.45, 0.82, 0.98, 1.0, 0.45, 1.0, 0.52, 0.72, 0.9, 0.58];
  const BOT_H = [0.88, 0.5, 0.92, 0.52, 1.0, 0.45, 0.52, 0.66, 0.62, 0.84, 0.7];
  // Dec 20 (Davis "big tiles were right, but you placed the video wrong"): where each video sits in its
  // wide tile. The number is the height (0 = top, 1 = bottom) that stays in the middle of the tile,
  // picked so the person / logo is in view instead of the middle of the frame (their chest/feet).
  const FOCUS = {
    "work-01.mp4": 0.5,  "work-02.mp4": 0.4,  "work-03.mp4": 0.4,  "work-04.mp4": 0.42, "work-05.mp4": 0.4,
    "work-06.mp4": 0.44, "work-07.mp4": 0.38, "work-08.mp4": 0.44, "work-09.mp4": 0.45,
  };
  const DEFAULT_FOCUS = 0.4;
  const DRIFT = 90;   // seconds for a row to drift one full set; bigger = slower
  // Dec 20 (Davis "make the size larger in the sides and narrow it in the middle"): LENS = true
  // lays the rows out like a lens: tiles near the screen edges are wide and tall, tiles near the
  // middle are narrow and short, and they grow / shrink as the rows drift past.
  // LENS = false = the even rows from before (backup backups/works-before-edge-big).
  const LENS = true;
  // Dec 21 (Davis "instead of videos in the top and bottom, paint those shapes with contrasting
  // colours and place client logos inside it"): LOGOS = true fills the arc tiles with flat colours,
  // each holding a client logo on a white label. LOGOS = false = the playing videos again
  // (backup backups/works-before-logo-tiles). Colours / logos are listed here.
  const LOGOS = true;
  // Dec 21 (Davis "very plain, use some luxurious colours"): emerald, burgundy, champagne gold, midnight
  // navy, aubergine, deep teal, cognac, onyx, rose gold. Was the bright set below.
  // ["#f7d247", "#2f5bff", "#ff6b2c", "#1c1d20", "#e2345c", "#12a37a", "#7b4dff", "#00a3c4", "#ff8fb8"]
  // Dec 21 (Davis "a different set of good colours that matches with off-white and with each other"):
  // one muted earthy family, all about the same depth so none shouts: olive, terracotta, slate blue,
  // plum, ochre, sage teal, espresso, dusty rose, ink navy. The jewel set before:
  // ["#0f4d3c", "#6b1e2e", "#c9a96a", "#14213d", "#4a1f3d", "#0e4f5c", "#8a4b23", "#1a1a1d", "#b76e79"]
  const COLOURS = ["#55603f", "#a4583d", "#405a70", "#64405a", "#b08a46", "#4c7468", "#3e302b", "#a87474", "#2b3a52"];
  const CLIENTS = [
    ["01-gokulam-grand", "Sree Gokulam Grand Resort"], ["02-hnc-hospitals", "HNC Hospitals"], ["03-deepika", "Deepika"],
    ["04-gth", "GTH Green Trait Holidays"], ["05-cp-ayurveda", "CP Ayurveda Hospital"], ["06-cj-buildware", "CJ Buildware"],
    ["07-milano-ceramica", "Milano Ceramica"], ["08-clairveda", "Clairveda Ayur Clinic"], ["09-atmantan", "Atmantan Wellness"],
    ["10-shihab-thangal", "Shihab Thangal Hospital"], ["11-royal-weddings", "Royal Weddings"],
    ["12-wellness-by-ayushi", "Wellness by Ayushi"], ["13-able-village", "Able Village"],
  ];
  // Dec 21 (Davis "use these images instead"): POSTERS = true puts his 9 posters in the row
  // (assets/works-posters/), whole and uncut: tile height grows with tile width, so every poster keeps
  // its 4:5 shape, small in the middle and big at the edges. POSTERS = false = the logo shapes.
  const POSTERS = true;
  const POSTER_AR = 0.8;   // poster width / height
  const FAN = false;   // Dec 21 (Davis "remove this completely"): poster stack off; true brings it back.         // desktop: posters as a big fanned stack on the left edge (see the end of init)
  const LENS_MID = POSTERS ? 0.6 : 0.4;    // tile width in the middle, as a share of the normal width (edges get 3 - 2 x this = 2.2x); Davis "more arc": was 0.6
  const LENS_HMID = POSTERS ? LENS_MID / (3 - 2 * LENS_MID) : 0.35;   // posters: height follows width  // tile height in the middle, as a share of the row (edges = the full row); was 0.55

  const init = (api) => {
    const items = api.items, sources = api.sources, N = items.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const wrap = document.createElement("div");
    wrap.className = "wst";
    wrap.innerHTML =
      '<div class="wst-row wst-row--top"><div class="wst-track"></div></div>' +
      '<div class="wst-mid" aria-hidden="true"><span class="wst-side">Tap a video to play</span>' +
      '<span class="wst-title">Our Works</span><span class="wst-side">' + String(N).padStart(2, "0") + " films</span></div>" +
      '<div class="wst-row wst-row--bot"><div class="wst-track"></div></div>';
    section.insertBefore(wrap, section.firstChild);
    const back = document.createElement("button");
    back.type = "button"; back.className = "wst-close"; back.setAttribute("aria-label", "Close video");
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const shade = document.createElement("div");
    shade.className = "wst-shade";
    section.appendChild(shade);
    section.appendChild(back);

    const rows = [...wrap.querySelectorAll(".wst-row")];
    let tiles = [];

    const build = () => {
      const w = section.clientWidth;
      const headH = parseFloat(getComputedStyle(section).getPropertyValue("--header-h")) || 0;   // 0: no nav over this page (Dec 20)
      const H = section.clientHeight - headH;
      const phone = w < 700;
      const tw = Math.round(phone ? w / 2.4 : w / 6);   // Dec 20 (Davis "fewer, bigger videos"): about 6 across (phone 2.4); was 12 / 3.6
      // Dec 20 (Davis "keep a lot of space in the center, space to play one video"): short rows,
      // the middle band holds the playing video
      const rowH = Math.max(130, Math.floor(H * (phone ? 0.2 : 0.27)));   // rows a bit taller for the bigger tiles (was 0.24)
      const cap = 0;   // Dec 20 (Davis "remove this from top and bottom"): no captions, the videos get that height (was 34)
      const maxH = rowH - cap - 6;
      section.style.setProperty("--wst-tw", tw + "px");
      section.style.setProperty("--wst-row", rowH + "px");
      const perSet = Math.max(N, Math.ceil(w / tw) + 1);
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      tiles = [];
      if (LENS) { buildLens(w, tw, rowH, maxH, dpr); return; }
      rows.forEach((row, r) => {
        const track = row.firstChild;
        track.innerHTML = "";
        const hs = r ? BOT_H : TOP_H;
        for (let k = 0; k < perSet * 2; k++) {
          const i = (k + (r ? 4 : 0)) % N;   // bottom row starts at a different video
          const it = items[i];
          // heights 70-100% of the row (shorter tiles cut too much of the frame)
          const h = Math.round(maxH * (0.7 + 0.3 * Math.min(1, Math.max(0, (hs[k % perSet % hs.length] - 0.45) / 0.55))));
          const b = document.createElement("button");
          b.type = "button";
          b.className = "wst-tile";
          if (k >= perSet) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }   // the repeat set is only for the loop
          b.setAttribute("aria-label", "Play " + it.title + (it.company ? ", " + it.company : ""));
          b.dataset.i = i;
          const cv = document.createElement("canvas");
          cv.width = Math.round(tw * dpr); cv.height = Math.round(h * dpr);
          cv.style.height = h + "px";
          const capEl = document.createElement("span");
          capEl.className = "wst-cap";
          capEl.innerHTML = "<b></b><i></i>";
          capEl.firstChild.textContent = it.company || it.title;
          capEl.lastChild.textContent = "\u2014 " + (it.category || "Video");
          if (r) { b.append(cv, capEl); } else { b.append(capEl, cv); }
          track.appendChild(b);
          tiles.push({ cv, ctx: cv.getContext("2d"), i, fy: FOCUS[(it.video || "").split("/").pop()] ?? DEFAULT_FOCUS });
        }
        track.style.animationDuration = DRIFT * (perSet / 10) + "s";
      });
      tiles.forEach(draw);
    };

    // LENS layout: every tile has a place u along a straight "virtual" row (u = 0 is the screen middle,
    // every tile is tv wide there). g() bends that row onto the screen: flat (narrow tiles) in the
    // middle, steep (wide tiles) at the edges, so the same tiles look bigger the further out they are.
    const EDGE = 3 - 2 * LENS_MID;   // slope at the screen edge
    const g = (p) => {
      const a = Math.abs(p), sg = Math.sign(p);
      return sg * (a <= 1 ? LENS_MID * a + (1 - LENS_MID) * a * a * a : 1 + EDGE * (a - 1));
    };
    let lens = null;   // { w, tv, L, rowH, maxH, rows: [{ el, dir, off, tiles: [{ b, cv, u0 }] }] }
    const buildLens = (w, tv, rowH, maxH, dpr) => {
      if (POSTERS) tv = Math.round(maxH * POSTER_AR / EDGE);   // the widest (edge) poster is exactly the row height tall
      const count = Math.max(POSTERS ? 9 : LOGOS ? CLIENTS.length : N, Math.ceil(w / tv) + 3);
      const L = count * tv;
      lens = { w, tv, L, rowH, maxH, rows: [] };
      wrap.classList.add("wst-lens");
      rows.forEach((row, r) => {
        const track = row.firstChild;
        track.innerHTML = "";
        const lr = { el: row, dir: r ? 1 : -1, off: 0, tiles: [] };
        for (let k = 0; k < count; k++) {
          if (POSTERS) {   // a whole poster image
            const d = document.createElement("div");
            d.className = "wst-tile wst-tile--poster";
            d.innerHTML = '<img alt="" decoding="async">';
            const ROW_SET = [10, 2, 11, 4, 5, 1];   // Dec 21: the same 4 posters as the desktop pile (phone row)
            d.firstChild.src = "assets/works-posters/poster-" + String(ROW_SET[k % ROW_SET.length]).padStart(2, "0") + ".webp";
            if (k >= 9) d.setAttribute("aria-hidden", "true");
            track.appendChild(d);
            lr.tiles.push({ b: d, u0: k * tv, dw: tv, dh: maxH });
            continue;
          }
          if (LOGOS) {   // a flat colour tile with a client logo on a white label
            const c = CLIENTS[(k + (r ? 6 : 0)) % CLIENTS.length];
            const d = document.createElement("div");
            d.className = "wst-tile wst-tile--logo";
            d.style.setProperty("--c", COLOURS[(k * 2 + (r ? 5 : 0)) % COLOURS.length]);   // neighbours never share a colour
            d.innerHTML = '<span class="wst-logo"><img alt="" decoding="async"></span>';
            const img = d.querySelector("img");
            img.src = "assets/clients/web/" + c[0] + ".webp";   // Dec 21 (Davis "keep the logos as they are"): original colour logos; white versions in assets/clients/mono
            img.alt = c[1];
            track.appendChild(d);
            lr.tiles.push({ b: d, u0: k * tv, dw: tv, dh: maxH });
            continue;
          }
          const i = (k + (r ? 4 : 0)) % N;   // bottom row starts at a different video
          const it = items[i];
          const b = document.createElement("button");
          b.type = "button";
          b.className = "wst-tile";
          if (k >= N) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
          b.setAttribute("aria-label", "Play " + it.title + (it.company ? ", " + it.company : ""));
          b.dataset.i = i;
          const cv = document.createElement("canvas");
          cv.width = Math.round(tv * EDGE * dpr); cv.height = Math.round(maxH * dpr);   // big enough for the widest place
          b.appendChild(cv);
          track.appendChild(b);
          const t = { cv, ctx: cv.getContext("2d"), i, fy: FOCUS[(it.video || "").split("/").pop()] ?? DEFAULT_FOCUS, b, u0: k * tv, dw: tv, dh: maxH };
          lr.tiles.push(t);
          tiles.push(t);
        }
        lens.rows.push(lr);
      });
      layoutLens();
      tiles.forEach(draw);
    };
    const layoutLens = () => {
      const { w, tv, L, maxH } = lens, half = w / 2;
      lens.rows.forEach((lr) => {
        lr.tiles.forEach((t) => {
          let u = ((t.u0 + lr.off) % L + L) % L - L / 2;   // wrap around the row
          const x0 = half + half * g(u / half), x1 = half + half * g((u + tv) / half);
          const dw = x1 - x0;
          const k = Math.min(1, Math.max(0, (dw / tv - LENS_MID) / (EDGE - LENS_MID)));
          const dh = Math.round(maxH * (LENS_HMID + (1 - LENS_HMID) * k));
          t.dw = dw; t.dh = dh;
          t.b.style.transform = "translate3d(" + x0.toFixed(1) + "px,0,0)";
          t.b.style.width = dw.toFixed(1) + "px";
          (t.cv || t.b).style.height = dh + "px";
        });
      });
    };

    // copy the current frame (or the poster until the video is ready), cropped to fill the tile
    const draw = (t) => {
      const s = sources[t.i];
      const src = s.v.readyState >= 2 ? s.v : (s.img.complete && s.img.naturalWidth ? s.img : null);
      if (!src) return;
      const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
      if (!sw || !sh) return;
      const cw = t.cv.width, ch = t.cv.height;
      // in LENS mode the canvas is stretched to the tile's current size, so crop to that shape
      const ar = lens ? t.dw / t.dh : cw / ch;
      const k = Math.max(ar / sw, 1 / sh);
      const w = ar / k, h = 1 / k;
      const y = Math.min(sh - h, Math.max(0, sh * t.fy - h / 2));   // keep the subject in view (FOCUS)
      t.ctx.drawImage(src, (sw - w) / 2, y, w, h, 0, 0, cw, ch);
    };
    sources.forEach((s, i) => s.img.addEventListener("load", () => tiles.forEach((t) => { if (t.i === i) draw(t); })));

    let inView = false, raf = null, lastT = 0, scrolling = 0, lastL = 0, lastSync = 0;
    const held = new Set();   // Dec 24: videos paused here because their arc copy is off screen
    const loop = (now) => {
      // Dec 24: rows hidden (display: none, as now on every screen) = no per-frame size writes (they forced a style pass every frame)
      if (lens && lens.shown === undefined) lens.shown = lens.rows.length > 0 && lens.rows[0].el.getClientRects().length > 0;
      if (lens && lens.shown) {   // drift the rows (paused on hover, while waiting for the burst, and with reduced motion)
        const dt = Math.min(0.05, lastL ? (now - lastL) / 1000 : 0);
        lastL = now;
        const v = 10 * lens.tv / DRIFT;   // same speed as the old CSS drift
        if (!reduce && !section.classList.contains("is-waiting"))
          lens.rows.forEach((lr) => { if (!lr.el.matches(":hover")) lr.off += lr.dir * v * dt; });
        layoutLens();
      }
      // Dec 24 (Davis "phone scrolling stutters"): only the videos of arc copies that are on screen keep
      // playing (phones showed 2 of the 9, yet all 9 decoded). Checked while scrolling too. Skipped when
      // video row tiles exist (POSTERS/LOGOS false), since those copy from every video.
      // Only videos this loop paused are restarted (works.js still starts and stops them all with the page).
      if (now - lastSync > 100 && !tiles.length) {
        lastSync = now;
        (section._arc || []).forEach((t) => {
          const v = sources[t.i] && sources[t.i].v;
          if (!v) return;
          if (t.vis === false) { if (!v.paused) { v.pause(); held.add(v); } }
          else if (held.has(v)) { held.delete(v); if (v.paused && inView && !reduce) v.play().catch(() => {}); }
        });
      }
      if (now - lastT > 40 && now > scrolling) {   // ~24 fps, skipped mid-scroll
        lastT = now;
        tiles.forEach(draw);
        (section._arc || []).forEach((t) => { if (t.vis !== false) draw(t); });   // Dec 24: off-screen copies are not redrawn
      }
      raf = inView ? requestAnimationFrame(loop) : null;
    };
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      section.classList.toggle("wst-live", inView);
      if (inView && !raf) { lastL = 0; raf = requestAnimationFrame(loop); }
      if (!inView) api.soundOff();
    }, { threshold: 0.05 }).observe(section);
    window.addEventListener("scroll", () => { scrolling = performance.now() + 120; }, { passive: true });
    if (reduce) tiles.forEach(draw);

    // open / close the middle player
    let lastTile = null;
    const open = (i, from) => {
      // Dec 20: the middle video is always there now, so a tile just switches it (with sound)
      lastTile = from || null;
      api.open(i);
      api.soundOn();
    };
    const close = () => {
      if (!section.classList.contains("is-open")) return;
      section.classList.remove("is-open");
      api.soundOff();
      if (lastTile) lastTile.focus({ preventScroll: true });
    };
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest(".wst-tile");
      if (b && b.dataset.i != null) open(+b.dataset.i, b);   // logo tiles have no video
    });
    back.addEventListener("click", close);
    shade.addEventListener("click", close);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

    // Dec 21 (Davis "place these cards on the left side rather than bottom, then you have space to make
    // it bigger, like in the reference but attached to the left end, this big"): FAN = true shows the 9
    // posters as a big overlapping, tilted stack coming out of the left edge (desktop; phones keep the
    // bottom row). Hover lifts a poster out. Positions: FAN_CARDS (y = centre, share of the space
    // below the nav, the lowest ones run off the bottom edge; x = share of the poster width that sticks out past the left edge; r = tilt in degrees).
    if (POSTERS && FAN) {
      // Dec 21 (Davis "more like this, in a disoriented random order", ref: a messy pile of tilted
      // cards): irregular heights, tilts and how far each sticks out; z = which lies on top.
      // Dec 21 (Davis "instead of these many images which makes it un-understandable, use just 4"):
      // 4 posters, bigger, each clearly visible, still a loose tilted pile. Was 9 cards.
      const FAN_CARDS = [
        // Then (Davis "the bottom of the posters must touch the left side, make it horizontal like that"):
        // each poster lies on its side, bottom edge cut by the screen's left edge, fanned like his ref.
        // x = share of the poster's length that shows; r = small tilt on top of the 90 degree turn.
        // Then (Davis "and form it in a good semicircle"): a fan like a hand of cards, all bottoms meeting at
        // one point just past the left edge (screen middle); r = each poster's angle from pointing straight
        // right, spread evenly over a half circle. y / x are not used by the fan (CSS block "semicircle").
        // Then (Davis: "make it like this but sideways, 6 cards, forget the semicircle", ref = cards rising
        // loosely out of the bottom edge): 6 posters lying sideways, bottoms cut by the LEFT edge, stacked
        // top to bottom with uneven overlap. y = centre (share of the screen), x = share of the poster
        // length that shows, r = small tilt, z = stacking.
        { y: 0.235, x: 0.72, r: -11, s: 1, z: 1 }, { y: 0.341, x: 0.9,  r: -6, s: 1, z: 3 },
        { y: 0.447, x: 0.66, r: 4,   s: 1, z: 2 }, { y: 0.553, x: 0.94, r: -3, s: 1, z: 4 },
        { y: 0.659, x: 0.78, r: 7,   s: 1, z: 6 }, { y: 0.765, x: 0.6,  r: 13, s: 1, z: 5 },
      ];
      // Dec 21 (Davis "remove the cards with the white backgrounds, repeat cards if need be"): posters 01
      // (behind the scene) and 03 (Timeless marketing) left out; the others fill the 9 places, two repeated.
      // Then (Davis "use these images", 6 posters): the two new Camovra posters (10 "Built to get talked
      // about", 11 "Always in motion") + behind the scene (01), WeDo (02), We don't just post (04),
      // Creative work (05). The new ones lie on top. Was [2, 4, 5, 6, 7, 8, 9, 4, 6].
      const FAN_POSTERS = [2, 10, 4, 1, 11, 5];   // all 6 of Davis's latest posters;   // + Creative work (05) for the 5th card;   // WeDo, We don't just post, Always in motion, Built to get talked about
      const fan = document.createElement("div");
      fan.className = "wsp";
      fan.setAttribute("aria-hidden", "true");
      FAN_CARDS.forEach((c, k) => {
        const d = document.createElement("div");
        d.className = "wsp-card";
        d.style.setProperty("--y", c.y);
        d.style.setProperty("--x", c.x);
        d.style.setProperty("--r", c.r + "deg");
        d.style.setProperty("--s", c.s || 1);
        d.style.setProperty("--d", k * 70 + "ms");
        d.style.zIndex = c.z || 0;
        d.innerHTML = '<img alt="" decoding="async">';
        d.firstChild.src = "assets/works-posters/poster-" + String(FAN_POSTERS[k % FAN_POSTERS.length]).padStart(2, "0") + ".webp";
        fan.appendChild(d);
      });
      section.appendChild(fan);
      // the stack starts under the nav (Davis brought the nav back on this page, Dec 21)
      const navTop = () => { const hd = document.querySelector(".site-header"); fan.style.setProperty("--fan-top", "0px"); hd; };   // Dec 21 (Davis "keep it in the centre vertically"): whole stack centred on the screen, nothing runs off the bottom (was the nav height, y 0.3-0.94)
      navTop();
      window.addEventListener("resize", navTop);
      section.classList.add("has-fan");
    }

    // Dec 21 (Davis "let's do a semicircle with the videos: 2 faded videos on the left and 2 on the
    // right forming a semicircle; when swiped / next is clicked it rotates anticlockwise"): ARC.
    // Every work has a faded playing copy placed on a big circle whose top is the middle video; the
    // ones 1 and 2 steps away show, the rest wait hidden below. When the middle video changes, every
    // copy moves round one place, so the arc turns (anticlockwise for next). Click a faded one to play it.
    const ARC = true;
    if (ARC) {
      // Then (Davis "I didn't literally mean all videos: use more videos so it's a continuous semicircle,
      // keep the semicircle at the bottom, don't change the shape"): back to the dome (middle video on
      // top, sides curving down and off the bottom), with the videos closer together so the curve
      // reads as one unbroken semicircle (3 or so a side on screen). The bowl version: backup
      // works-before-dome-more.
      const onPhone = document.documentElement.clientWidth <= 700;   // Dec 23: phones get a flatter arc, the side videos lean less (Dec 25: layout width, not innerWidth, which zoom can change)
      const ARC_STEP = onPhone ? 11 : 22;          // degrees between neighbours
      const ARC_R = onPhone ? 4.8 : 2.2;            // circle radius, in middle-video widths
      const ARC_SCALE = [1, 0.8, 0.66, 0.56, 0.48];
      const ARC_FADE = [0, 0.55, 0.4, 0.28, 0.18];
      const arc = document.createElement("div");
      arc.className = "wsa";
      section.appendChild(arc);
      let cur = 0;
      const arcTiles = items.map((it, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "wsa-tile";
        b.setAttribute("aria-label", "Play " + it.title + (it.company ? ", " + it.company : ""));
        const cv = document.createElement("canvas");
        b.appendChild(cv);
        arc.appendChild(b);
        b.addEventListener("click", () => api.open(i));
        return { cv, ctx: cv.getContext("2d"), i, fy: 0.5, dw: 9, dh: 16, b, d: null };
      });
      section._arc = arcTiles;   // drawn by the frame loop (build() resets the row tiles list)
      const mainEl = section.querySelector(".ws-main");
      const placeArc = () => {
        const mw = mainEl.offsetWidth || 240, mh = mainEl.offsetHeight || 420;
        const RX = mw * ARC_R, RY = RX;
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        const mainTop = mainEl.getBoundingClientRect().top - section.getBoundingClientRect().top, secH = section.clientHeight || window.innerHeight;
        section.style.setProperty("--mw", mw + "px");
        section.style.setProperty("--mh", mh + "px");
        arcTiles.forEach((t) => {
          if (t.cv.width !== Math.round(mw * 0.8 * dpr)) {
            t.cv.width = Math.round(mw * 0.8 * dpr); t.cv.height = Math.round(mh * 0.8 * dpr);
            t.dw = t.cv.width; t.dh = t.cv.height;
          }
          let d = ((t.i - cur) % N + N) % N;
          if (d > N / 2) d -= N;                 // -4..4
          const jump = t.d !== null && Math.abs(d - t.d) > 1;   // went off one end: reappear at the other
          t.d = d;
          const k = Math.min(4, Math.abs(d));
          const th = d * ARC_STEP * Math.PI / 180;
          const tf = "translate(" + (RX * Math.sin(th)).toFixed(1) + "px," + (RY * (1 - Math.cos(th))).toFixed(1) + "px) rotate(" + (d * ARC_STEP).toFixed(1) + "deg) scale(" + ARC_SCALE[k] + ")";
          if (jump) {
            t.b.style.transition = "none";
            t.b.style.transform = tf;
            t.b.style.opacity = 0;
            void t.b.offsetWidth;
            t.b.style.transition = "";
          } else t.b.style.transform = tf;
          // Dec 21 (Davis "fade out, arc rotates, next video fades in"): the video turning into the
          // middle stays fully visible as it arrives, so the arc hands it to the player, which then
          // fades in on top of it; hidden again once the player is back (arriveT).
          const op = (k === 0 && t.i === arriving) ? 1 : ARC_FADE[k];
          t.b.style.opacity = op;
          // Dec 24: on screen where it is heading? (else the frame loop skips it and pauses its video)
          const half = mw * ARC_SCALE[k] * 0.6;
          t.vis = op > 0 && Math.abs(RX * Math.sin(th)) - half < document.documentElement.clientWidth / 2 && mainTop + RY * (1 - Math.cos(th)) < secH;
          t.b.style.pointerEvents = k ? "auto" : "none";
          t.b.tabIndex = k ? 0 : -1;
        });
      };
      let arriving = -1, arriveT = 0;
      document.addEventListener("camovra-works-show", (e) => {
        cur = e.detail.i; arriving = cur; placeArc();
        clearTimeout(arriveT);
        arriveT = setTimeout(() => { arriving = -1; placeArc(); }, 1100);   // player has faded back in by then
      });
      placeArc();
      window.addEventListener("resize", () => setTimeout(placeArc, 200));
      new ResizeObserver(() => placeArc()).observe(mainEl);

      // Dec 21 (Davis "make the video border with this violet drawing", ref: pen lines a little
      // outside the photo that run past the corners, small arrows at the corners): violet pen frame
      // round the middle video. Lines are drawn in px so they stay crisp at any size.
      const frame = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      frame.setAttribute("class", "wsf");
      frame.setAttribute("aria-hidden", "true");
      section.appendChild(frame);
      const drawFrame = () => {
        const mw = mainEl.offsetWidth, mh = mainEl.offsetHeight;
        if (!mw) return;
        const P = 26, g = 9, W = mw + P * 2, H = mh + P * 2;      // P = room round the video, g = gap to it
        const L = P - g, R = W - P + g, T = P - g, B = H - P + g;  // where the pen lines run
        const o = 18;                                              // how far lines run past the corners
        const ln = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}"/>`;
        // little arrows: a short stroke + head, pointing at the corner / edge of the video
        const arw = (x, y, dx, dy) => {
          const ex = x + dx * 13, ey = y + dy * 13, n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
          const hx = ex - ux * 6, hy = ey - uy * 6, px = -uy * 4.5, py = ux * 4.5;
          return `<path d="M${x} ${y}L${ex} ${ey}M${hx + px} ${hy + py}L${ex} ${ey}L${hx - px} ${hy - py}"/>`;
        };
        frame.setAttribute("viewBox", `0 0 ${W} ${H}`);
        frame.style.width = W + "px"; frame.style.height = H + "px";
        frame.innerHTML =
          ln(L - o, T + 1, R + o, T - 1) + ln(L - o + 3, B - 1, R + o, B + 1) +   // top, bottom (a hair off level)
          ln(L + 1, T - o, L - 1, B + o) + ln(R - 1, T - o + 2, R + 1, B + o) +   // left, right
          // (top-left is left to the "click for sound" note's arrow, bottom-right to the "swipe" note's)
          arw(R + 20, T - 22, -1, 1.1) + arw(L - 18, B + 22, 1.1, -1).replace('<path', '<path class="wsf-bl"') +          // top-right, bottom-left corners
          arw(R + 24, H * 0.74, -1.6, -0.5);                                       // one on the right edge, below NEXT
      };
      drawFrame();
      new ResizeObserver(drawFrame).observe(mainEl);
    }

    // Dec 21 (Davis "remove this [the client name block] and write 'Works.' in big font size, dark
    // pink full stop"): big heading on the right of the middle video; .ws-info is hidden (CSS).
    const word = document.createElement("p");
    word.className = "wst-word";
    word.setAttribute("aria-hidden", "true");   // the section already has its own heading for screen readers
    word.innerHTML = 'Works<span class="wst-word-dot">.</span>';
    section.appendChild(word);

    // Dec 21 (Davis "bring NEXT and PREVIOUS buttons to the left and right"): text buttons on the
    // page edges that press the existing arrows, so the arc turns exactly as before.
    [["prev", "Previous"], ["next", "Next"]].forEach(([k, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "wst-step wst-step--" + k;
      b.textContent = label;
      b.addEventListener("click", () => section.querySelector(".ws-" + k)?.click());
      section.appendChild(b);
    });

    build();
    let rs;
    // Dec 25: rebuild only when the width changes (the browser bar sliding in/out only changes the height)
    let builtW = document.documentElement.clientWidth;
    window.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { const w = document.documentElement.clientWidth; if (w === builtW) return; builtW = w; build(); }, 150); });
  };

  if (window.camovraWorks) init(window.camovraWorks);
  else document.addEventListener("camovra-works-ready", () => init(window.camovraWorks), { once: true });
})();

// Dec 21 (Davis "make the menu bar same for the third page as well, top centre, no logo and branding"):
// while the poster wall (the page after Works) sits under the nav, html.nav-centred gives the nav the
// Works look (links centred, no logo, black "Get in touch"; works-strip.css).
(() => {
  const pages = [document.querySelector(".posters")].filter(Boolean);
  if (!pages.length) return;
  const html = document.documentElement, header = document.querySelector(".site-header");
  let on = null;
  const check = () => {
    const h = header ? header.offsetHeight : 80;
    const now = pages.some((p) => { const r = p.getBoundingClientRect(); return r.top <= h && r.bottom > h; });
    if (now !== on) { on = now; html.classList.toggle("nav-centred", now); }
  };
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check);
  check();
})();
