Client logos for the "Our Clients" section
==========================================

1. Put each logo here, e.g. assets/clients/acme.svg
   - Best: SVG. Otherwise PNG or WebP with a transparent background.
   - PNG/WebP size: about 400 px wide (or 160 px tall for square/tall marks).
     Trim the empty space around the logo before saving.
   - Use a version that reads on WHITE (the page is white at this point).

2. In index.html, find a placeholder in the CLIENTS section:
     <span class="client-placeholder">...</span>
   and replace it with:
     <img src="assets/clients/acme.svg" alt="Acme" loading="lazy">

3. Need more than 8? Copy a whole <li class="client">...</li>. The grid wraps
   by itself: 4 across on desktop, 3 on tablets, 2 on phones.

Only use logos of real clients, with their permission.
