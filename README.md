# Karunya Muddana — portfolio

My personal site: [karunya.is-a.dev](https://karunya.is-a.dev). React + Vite, plain WebGL for the hall at the top.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

Every push to `main` builds the site and deploys it to GitHub Pages (`.github/workflows/deploy.yml`).

## What's in it

- **The hall** (`src/engine/hall.js`, `src/engine/shaders.js`): monoliths, fog and a light shaft, rendered offline and
  reprojected in WebGL, with a live particle swirl, bonds, bloom and reflections. Scrolling walks the camera into
  the hall; on load the camera enters it from the dark as the loader window opens.
- **Loader** (`src/components/Loader.jsx`): a counter and a window that tracks real loading progress, then grows to
  the edges of the screen.
- **About** (`src/components/About.jsx`, `src/swarm/swarm.js`): tiles built on screen by four agent cursors.
- **Projects** (`src/components/Projects.jsx`, `ProjectPage.jsx`): Spine, IC Manage and the protein model, each
  with a full write-up at `#/spine`, `#/ic-manage` and `#/protein`.
- **Open source** (`src/components/OpenSource.jsx`): fixes merged into other projects, grouped by project, with a screen that
  shows the program's output before and after each one, then the ones in review.
- **Spine in the browser** (`src/spine-js/`, `src/components/LiveSpine.jsx`): a JavaScript port of the Spine invoice
  agent. The model runs on your GPU through [WebLLM](https://github.com/mlc-ai/web-llm) (WebGPU), in a worker, and
  walks the same graph as the Python version: extractor → check_fields → check_order → review → writer → record.
  `check.js` is the Python check, ported, and the visitor answers the pause. The invoices are made up.
- **⌘K / Ctrl+K** (`src/components/CommandPalette.jsx`): jump to a section, open a write-up, copy the email, turn
  motion off.

## Configuration

- `SITE_URL` in `.env.production` sets the canonical link, `og:url`, `robots.txt` and `sitemap.xml`.
- `public/resume.pdf` (one page) and `public/resume-full.pdf` are linked in Contact. To update them, edit the text in
  `tools/resume/build.py` and run `python3 tools/resume/build.py`.
- In `hall.js`: `TIERS` (particle counts, resolution), `KN` (the two knots), `BAKE` (bake camera),
  `applyCamera` (scroll path and entrance). `window.__forceTier = 2` before load forces full quality.

## The hall background

The environment is a heavy raymarch, so it is never compiled in the visitor's browser: on Windows the shader
compiler alone can stall the GPU process. It is rendered offline at 2 samples per pixel:

```
node tools/render-hall.mjs wide /tmp/hall.html && python3 tools/render-hall.py wide    # desktop
node tools/render-hall.mjs plate /tmp/hall.html && python3 tools/render-hall.py plate  # phone
```

(needs `pip install playwright pillow` and `playwright install chromium`). Re-run after changing `envfs` in
`src/engine/shaders.js`.

## Credits

Some components in `src/components/bits/` come from [React Bits](https://reactbits.dev) (MIT + Commons Clause;
the licence is in each file's header). Fonts: Bodoni Moda and DM Sans, under the SIL Open Font License
(`public/fonts/`). Spine images come from the [Spine repo](https://github.com/Karunya-Py/spine).
