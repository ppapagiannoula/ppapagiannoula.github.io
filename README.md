# Paraskevi Papagiannoula — Personal website

A personal portfolio combining front-end engineering, mathematics and creative coding.

## Features

- **Portfolio:** About, work experience, downloadable CV and project previews with repository and website links.
- **Mathematical graphics:** Interactive SVG visualizations of a torus, torus knot, Möbius strip and Lorenz attractor, with rotation, tilt and zoom controls.
- **Contact circuit:** Interactive SVG circuit with three contact channels. A Python solver runs through Pyodide (WebAssembly) in a Web Worker and calculates branch currents and power.
- **Drawing:** Freehand SVG drawing, pen controls, undo, local persistence and SVG export.
- **Themes:** Mono, Candy and Acid skins, six customizable colors, pixel color picker, contrast checks and JSON import/export. Screen color sampling is available in supported browsers.
- **Character:** Interactive pixel-art character with animations, outfit preferences and optional sound effects.
- **Status:** Runtime diagnostics including FPS, frame timing, resource waterfall, DOM size, storage and WebSocket metrics.
- **Traces:** Shared archive of drawings, themes and geometry. Canvas 2D rendering with 3D projection, orbit controls, hit testing and minimum spanning tree connections. Real-time updates via WebSockets and persistent storage in PostgreSQL.

## Tech stack

- Frontend: Angular 21, TypeScript, RxJS, SCSS, SVG and Canvas 2D.
- Architecture: standalone components, signals, OnPush change detection, separate services and rendering logic.
- Computation: Python, Pyodide, WebAssembly and Web Workers.
- Backend: NestJS, Node.js, PostgreSQL and WebSockets.
- Tooling: Docker Compose, ESLint, Prettier, Vitest and GitHub Actions.

## Local development

Requirements: Node.js 22.12+ (or a compatible newer LTS), npm, Docker with Compose for Traces, and Python 3 for solver tests.

```sh
npm ci
npm start
```

Open http://localhost:4200. To enable the shared Traces archive, start the API and database in another terminal:

```sh
docker compose up --build -d --wait
curl -fsS http://localhost:3000/health
```

The development proxy connects the frontend to the local API. Pyodide is loaded from a CDN, so the Python circuit solver requires network access on initial load.

```sh
docker compose logs -f api db
docker compose down
```

Compose preserves the database in a named volume. Do not use `docker compose down -v` unless you intend to delete that data. To reuse an existing compatible database volume, back it up, stop the old database and set `TRACES_VOLUME=<existing-volume-name>` in a local `.env` file.

## Commands

```sh
npm run lint                 # ESLint
npm run lint:fix             # Fix lint issues where possible
npm run format               # Format source files
npm run format:check         # Check formatting
npm run typecheck            # Angular and TypeScript checks
npm test -- --watch=false    # Frontend tests
npm run build                # Production build
npm run build:pages          # Prepare GitHub Pages build
```

Additional tests:

```sh
node --test backend/validation.test.cjs
python3 -m unittest discover -s tests -v
npm run test:integration
```

Integration tests require Docker and use a separate temporary database, not the development volume.

## Project structure

```text
src/app/           Angular components, services and Traces renderer
src/assets/styles/ Shared SCSS partials
public/            CV, icons, sounds, SEO files and Python circuit solver
backend/           NestJS API, database logic and backend tests
tests/             Python solver tests
scripts/           Integration tests and Pages build preparation
```

## Persistence and publishing

Drawings, theme preferences and trace deletion keys are stored in the browser. Published traces are stored in PostgreSQL. Only the holder of a trace's deletion key can delete it through the public API; clearing browser storage can remove that access. Legacy traces without keys require administrator management.

GitHub Pages serves the frontend only. Traces requires a separately hosted API and database. For GitHub Pages, set the repository Actions variable `TRACES_API_URL` to the deployed HTTPS API base URL and rerun the deployment workflow. Without that variable the Pages build leaves the archive unconfigured. Local development continues to use `public/traces-config.json`. Configure HTTPS and allowed origins before enabling public submissions. Keep database credentials and local environment files out of version control.

SEO metadata, `robots.txt` and a homepage sitemap are included.

## Notes

- Sound effects are optional and disabled by default. Assets originate from [Lots of Sounds](https://www.lotsofsounds.com/); confirm redistribution rights before publishing.
- Dependency audits, backend lockfile generation, production build and browser/Docker integration verification remain release checks. Public Traces submissions also require moderation and backups.
