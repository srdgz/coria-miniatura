# Coria, the walled city, in miniature

**English** | [Español](README.es.md)

![The Coria model turning](docs/media/turn.gif)

An interactive 3D model of the walled town of Coria (Cáceres, Spain), drawn like an old engraved map and raised into volume from the real OpenStreetMap street plan and the terrain of Spain's National Geographic Institute (IGN).

**[Open the model](https://coria-miniatura.vercel.app/en)** · in English, [español](https://coria-miniatura.vercel.app) and [português](https://coria-miniatura.vercel.app/pt).

| By day                                             | By night                                      |
| -------------------------------------------------- | --------------------------------------------- |
| ![The model by day](docs/media/day.jpg)            | ![The model by night](docs/media/night.jpg)   |
| ![The Cathedral's sheet](docs/media/cathedral.jpg) | ![The model on a phone](docs/media/phone.jpg) |

## What you can do

- Turn, zoom and travel around the model with a mouse, your fingers or the keyboard.
- Open ten places (the Cathedral, the Castle, the walls, the Medieval Bridge…) in a sheet with their history, key facts, photos, location and sources.
- See the town by day or by night. It switches on its own with Coria's real sunrise and sunset, and the streetlights and monuments light up after dark.
- Watch the town's life: people walking, cars, storks and clouds, with a button to pause it.
- Listen to it: the Cathedral bells strike the hours from 8:00 to 22:00 and ring a full peal at noon, the river sounds along the southern edge and the storks clatter on their nests.
- Live the San Juan festival (23–29 June): red scarves across the streets, the stands and barriers of the Plaza de España with their crowd, and the bull run following its real route to the bullpen twice a day, at 3:30 and 13:30. It turns on by itself on those dates and can be switched on any other day.
- Use it in Spanish, English or Portuguese, on a phone or a computer, and with a screen reader (WCAG 2.2 AA).

## How it was made

- **Map and terrain**: streets, buildings and walls come from OpenStreetMap, and the terrain from the IGN's MDT05 elevation model. The pedestrian crossings were placed by hand on the IGN's PNOA orthophoto. The scripts in `scripts/data/` download and process them, so the site depends on no external service.
- **Places**: all ten are modelled by hand in code, from photographs and plans.
- **Style**: paper, sepia ink and hatching that follows the light, made with custom shaders on top of Three.js materials and no post-processing.
- **Sound**: short recordings from Wikimedia Commons, mixed in the browser with the Web Audio API. Their volume follows where you look: the river grows near the bridge and the San Juan crowd near the stands.
- **Layered architecture**: `domain` (pure TypeScript, 100 % covered), `scene` (React Three Fiber), `ui`, `content` and `routes`, with the dependencies between them enforced by ESLint.
- **Specification**: decisions, scope, architecture, style, tests and phases are documented (in Spanish) in [`docs/`](docs/00-decisiones.md).

## Stack

Vite, React 19, React Three Fiber and drei, React Router, Zustand, Zod and strict TypeScript. Tests with Vitest (Node and browser mode), @react-three/test-renderer, Playwright with axe, and Lighthouse CI.

## Running it locally

Requires Node 24.

```bash
npm install
npm run e2e:install
npm run dev
```

The site opens at http://localhost:5190.

## Scripts

| Script                    | What it does                                                          |
| ------------------------- | --------------------------------------------------------------------- |
| `npm run dev`             | Development server                                                    |
| `npm run build`           | Production build in `dist/`                                           |
| `npm run check`           | Types, ESLint, Prettier and the logic and scene tests                 |
| `npm test`                | Logic, data and 3D scene tests                                        |
| `npm run test:coverage`   | Coverage of `src/domain`, which must be 100 %                         |
| `npm run test:ui`         | Interface tests in real Chromium                                      |
| `npm run test:e2e`        | User journeys in Chromium, Firefox, WebKit, Pixel 7 and iPhone 15     |
| `npm run test:visual`     | Reference screenshots (the valid ones are those generated in CI)      |
| `npm run size`            | Gzipped build size against the 1.5 MB budget                          |
| `npm run test:lighthouse` | Lighthouse CI on `dist/`                                              |
| `npm run data:fetch`      | Downloads the OpenStreetMap plan and the IGN terrain into `data/raw/` |
| `npm run data:build`      | Builds `src/data/` from `data/raw/`, offline                          |
| `npm run media`           | Share images in `public/og/` and the screenshots in this README       |

Adding `?prueba` to the URL in a development or test build freezes the scene and exposes `window.__coria` for the tests. Adding `?sinwebgl` shows the version without WebGL.

### Reference screenshots

Screenshots are only compared on Linux, in CI. The first run creates them and uploads them as the `visual-references` artifact; to pin them, download them and save them in `e2e/__screenshots__/`. To regenerate all of them, run the workflow by hand with `update_snapshots`.

## Deployment

Vercel publishes `main` at https://coria-miniatura.vercel.app. After the build, `scripts/prerender.ts` writes one HTML file per route (three languages × the model, "About" and the ten places) with its own title, description, `hreflang` links and Open Graph tags, so links look right when shared. It also generates `sitemap.xml` and `robots.txt`.

Visits are counted with Vercel Web Analytics, without cookies and only on the published site (`VERCEL_ENV=production`).

The share images and the screenshots in this README are generated by hand with `npm run media` when the model changes, and are kept in the repository.

## Licences

- Code: [MIT](LICENSE).
- Map data: © OpenStreetMap contributors, under the ODbL (details in [src/data/LICENSE.md](src/data/LICENSE.md)).
- Terrain and crossings: MDT05 and PNOA © Instituto Geográfico Nacional, under CC BY 4.0.
- Photos: from Wikimedia Commons, with their author and licence in each sheet and in "About".
- Sounds: from Wikimedia Commons, under CC0, public domain or CC BY-SA 3.0, listed with their authors in [src/data/sounds/sounds.json](src/data/sounds/sounds.json).
- Fonts: Newsreader, Atkinson Hyperlegible Next and IBM Plex Mono, under the SIL Open Font License.
