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

The page loads Three.js and fonts from CDNs, so an internet connection is needed for those external assets.

## Notes

- The repository is private and currently has no license file.
- Keep project image paths in `index.html` aligned with the files in `assets/img/spiral/` when updating the helix gallery.
## Production hosting

Use a Node host with outbound HTTPS access to Google Drive. Run `npm ci --include=dev` and `npm run build` during deployment, then `npm start`. Set `PORT` to the assigned port and `SITE_URL` to the public HTTPS origin for absolute social-preview URLs. The server serves the built pages and range streams for the editing TV. Build and development scripts generate gallery thumbnails and sharing images from the original artwork.
