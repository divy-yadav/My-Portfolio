# Divy Yadav — Portfolio

A personal portfolio for Divy Yadav, built around a scroll-driven Three.js helix, an animated signature intro, and dedicated About and Contact sections.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

To create and preview a production build:

```sh
npm run build
npm run preview
```

## Project structure

- `index.html` — page markup, styling, signature animation, scroll choreography, and Three.js helix.
- `assets/` — portfolio images and fonts used by the page.
- `components/` and `src/` — supporting UI components and project source.
- `public/` — static files served from the site root.

Vite bundles Three.js and GSAP. External fonts and Google Drive videos still need internet access.

## Notes

- The repository is private and currently has no license file.
- Keep project image paths in `index.html` aligned with the files in `assets/img/spiral/` when updating the helix gallery.
## Production hosting

Use a Node host with outbound HTTPS access to Google Drive. Run `npm ci --include=dev` and `npm run build` during deployment, then `npm start`. Set `PORT` to the assigned port and `SITE_URL` to the public HTTPS origin for absolute social-preview URLs. Enable the TLS certificate and HTTP-to-HTTPS redirects at the host. If the app runs behind an HTTPS proxy, set `TRUST_PROXY` to the provider's trusted proxy IP addresses or CIDR ranges so Express can identify HTTPS and apply per-client rate limits. Restrict origin access to that proxy.

The TV route allows 120 requests per client per minute in production and up to 24 simultaneous Drive requests per process. Configure a spending cap, bandwidth budget, or usage alerts in the hosting account if supported. The app has no API key requirement. Store any future server secrets in the host's environment and keep them out of `VITE_` variables, which are included in client bundles.
