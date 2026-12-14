# Dots and Boxes

**Get it on Google Play:** https://play.google.com/store/apps/details?id=app.dotsandboxes

«Крапки й квадрати». The classic two-player Dots and Boxes game in the browser, with one house rule: every line after the first starts from an existing one. Players take turns connecting neighboring dots on an N×N board. Whoever closes a square owns it, and whoever owns more squares wins.

## How to play

1. **Setup**: enter both players' names and colors, and choose the board size N (2–10). Each player's color is used for their lines and squares.
2. **First line**: a randomly chosen player picks any dot, then one of its neighbors to the left, right, top or bottom.
3. **Next lines**: a new line must start at a dot where an existing line starts or ends, from either player. Valid starting dots are highlighted. After you pick one, its free neighbors are highlighted too, and picking the selected dot again cancels.
4. **Squares**: drawing the fourth side of a square makes it yours. One line can close two squares. Close a square and you draw again; otherwise the turn passes to the other player.
5. **End**: the game ends when every square has an owner, or when a player presses **Stop** and confirms. More squares wins, and equal scores are a draw. **Rematch** keeps the players and size; **New game** returns to setup.

The game is saved in the browser's localStorage, so reloading the page continues where you left off. It works on desktop and on phones: on narrow screens the board sits above the panel and its squares shrink to fit. Each launch without a saved game opens on **Welcome**, a short how-to-play demo with a **Play** button, and the info button in the header opens the full rules at any time. The game speaks English, Ukrainian, German, French, Italian and Spanish. On first launch it uses the first of your device's languages on that list, otherwise English; the language button at the top right opens a menu of the six, and the app keeps your choice over the device's language.

## Getting started

Requires Node `^22.18.0` or `>=24.12.0`.

```sh
npm install
npm run dev
```

Then open http://localhost:4200.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload on port 4200 |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run type-check` | Type-check only (`vue-tsc`) |
| `npm run lint` | oxlint, then ESLint (both apply auto-fixes) |
| `npm run lint-check` | oxlint, then ESLint, without fixing (what CI runs) |
| `npm test` | Run the test suite once (Vitest, Vue Test Utils, jsdom) |
| `npm run test:watch` | Run the tests in watch mode |
| `npm run format` | Prettier on `src/` |
| `npm run store:screenshots` | Regenerate the Play Store images for all six languages in `docs/store/<lang>/` |

Tests live in `__tests__/` folders next to the code they cover, and shared test helpers are in `src/test/`. Every pull request runs type-check, lint and tests through [`.github/workflows/ci.yml`](.github/workflows/ci.yml), and the deploy runs the tests before building.

Recommended editor: [VS Code](https://code.visualstudio.com/) with the [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) extension.

## Deployment

Every push to `master` runs the tests, builds the app and publishes it to GitHub Pages through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). You can also run the workflow manually from the Actions tab. The site is served at https://denysslobodianyk1996.github.io/dots-and-boxes/.

- The workflow builds with `BASE_PATH=/<repo name>/` (`/dots-and-boxes/`), which `vite.config.ts` uses as Vite's `base`. Local development keeps `/`.
- It copies `index.html` to `404.html`, so reloading a route such as `/dots-and-boxes/game` still loads the app.
- One-time setup: in the repository's **Settings → Pages**, set the source to **GitHub Actions**. GitHub Pages requires a public repository unless the account is on a paid plan.

To check a Pages build locally:

```sh
BASE_PATH=/dots-and-boxes/ npm run build
npm run preview
```

Then open http://localhost:4173/dots-and-boxes/.

## Tech stack

Vue 3 (`<script setup>` with TypeScript), Vite, Tailwind CSS v4, vee-validate for the setup form, vue-i18n for six languages, and vue-router.

## Project structure

```
src/
  models/                          game state and rules (DotsAndBoxesGame, Dot, Line, Square)
  pages/dots-and-boxes/            setup screen, game screen, board and rules components
  services/                        localStorage wrapper
  shared/components/               base UI components (button, input, label)
docs/                              specs, ADRs and agent-skill config (terms in GLOSSARY.md)
docs/store/<lang>/                 one Play listing per language: listing.md, feature graphic, screenshots
```

## Specs and design

Features are built spec-first. The requirements (with IDs and acceptance criteria) and the design are in [`docs/`](docs/README.md). The desktop and mobile screen designs (setup, gameplay, rules, stop confirmation and results) are in the [Claude Design canvas](https://claude.ai/artifact/H54pzHj9XtpJ6A4CVc3pnA). It opens on claude.ai, and the "Mobile" and "Desktop" pages are in its toolbar.
