/* Clients: looping logo rows (Dec 11).
   Copies the client list (.clients-grid) into rows that slide sideways forever, like Davis's
   reference: 3 rows (phones too), each row starting at a different client, every
   other row moving the other way. Each row holds its clients twice; the CSS animation moves
   the row by exactly one copy (-50%) and starts over, so the restart can't be seen.
   The speed is set in pixels per second, so long and short rows move at the same pace.
   "Reduce motion" on: nothing is built and the still grid shows instead. */
(() => {
  const section = document.querySelector('.clients');
  const list = section && section.querySelector('.clients-grid');
  if (!list || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const clients = [...list.querySelectorAll('.client')].map((li) => ({
    logo: li.querySelector('.client-logo'),
    name: li.querySelector('.client-name').firstChild.textContent.trim(),
  }));
  if (!clients.length) return;

  const SPEEDS = [42, 34, 48];          // px per second for row 1, 2, 3
  const wrap = document.createElement('div');
  wrap.className = 'clients-marquee';
  wrap.setAttribute('aria-hidden', 'true');   // screen readers use the list instead
  section.appendChild(wrap);
  section.classList.add('has-marquee');

  function pill(c) {
    const el = document.createElement('span');
    el.className = 'client-pill';
    const logo = c.logo.cloneNode(true);
    const img = logo.querySelector('img');
    if (img) img.loading = 'eager';
    const name = document.createElement('span');
    name.className = 'client-pill-name';
    name.textContent = c.name;
    el.append(logo, name);
    return el;
  }

  function build() {
    const rows = 3;
    if (wrap.dataset.rows === String(rows)) return;
    wrap.dataset.rows = rows;
    wrap.textContent = '';
    for (let r = 0; r < rows; r++) {
      const start = Math.round((r * clients.length) / rows);
      const order = clients.slice(start).concat(clients.slice(0, start));
      const row = document.createElement('div');
      row.className = 'marquee-row' + (r % 2 ? ' is-reverse' : '');
      const track = document.createElement('div');
      track.className = 'marquee-track';
      for (let copy = 0; copy < 2; copy++) {
        const group = document.createElement('div');
        group.className = 'marquee-group';
        order.forEach((c) => group.appendChild(pill(c)));
        track.appendChild(group);
      }
      row.appendChild(track);
      wrap.appendChild(row);
    }
    timing();
  }

  function timing() {
    wrap.querySelectorAll('.marquee-row').forEach((row, r) => {
      const w = row.querySelector('.marquee-group').offsetWidth;
      row.style.setProperty('--dur', (w / SPEEDS[r % SPEEDS.length]).toFixed(1) + 's');
    });
  }

  build();
  window.addEventListener('load', timing);
  let t, lastW = document.documentElement.clientWidth;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    // Dec 25: only when the width changes (a phone's browser bar sliding in/out restarted the rows mid-scroll)
    t = setTimeout(() => { const w = document.documentElement.clientWidth; if (w === lastW) return; lastW = w; build(); timing(); }, 150);
  });
})();
