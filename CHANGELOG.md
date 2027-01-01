# @rtorcato/brand-kit

## 1.4.4

### Patch Changes

- 7074a71: The review page single-quotes a typed tagline in the command it copies, and `brand-kit review` on Windows opens the page without a shell parsing its path.
- 21494f8: `brand/render.sh` no longer exits 1 at `favicon.ico` when ImageMagick has no fonts (as Homebrew installs it). Run `brand-kit --update` to refresh an existing script.

## 1.4.3

### Patch Changes

- c977dda: `brand/render.sh` now records what it renders in `brand/.render.json`, so `doctor` and the review page no longer report those PNGs as out of date. Run `brand-kit --update` to pick up the new script.

## 1.4.2

### Patch Changes

- d7beb38: Add the `claude-code`, `claude-code-plugin`, `claude-skills` and `agent-skills` npm keywords so the package shows up in agent-skill directories.

## 1.4.1

### Patch Changes

- 07f517a: Light banners (`--light`) darken a bright accent until the wordmark reaches 3:1 and the `npm i` pill text 4.5:1 on the light canvas. Accents that already pass are unchanged, and the dark banners and favicon tile keep the raw accent.

## 1.4.0

### Minor Changes

- ada3e39: Generate app and PWA icons by default: `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, maskable 192/512 variants and a `site.webmanifest` using the accent as `theme_color`. The iOS splash set is out of scope.

## 1.3.0

### Minor Changes

- f1c0efb: Add `brand/review.html`, a self-contained review page that shows every generated image on light and dark, lets you mark each one Looks good, Change or Skip, and builds a single instruction to paste to your agent. `init` and `render` write it, and the new `brand-kit review` command rebuilds and opens it.

## 1.2.2

### Patch Changes

- 18de894: Raise the `@rtorcato/shared-docs` dependency floor to `^1.20.0`.

## 1.2.1

### Patch Changes

- 884e360: `render` no longer rewrites an existing README banner alt unless `--tagline` or `--update` is passed. The tagline now falls back to the one already in `brand/banner.svg` before `package.json`'s description, so `doctor` stops flagging correct banners as drifted in repos whose root description describes the tooling (#159).

## 1.2.0

### Minor Changes

- 75d3324: Brand art and layout changes that shipped after 1.1.3 without a release:
  
  - The background wash over `brand/background.png` is now a gradient instead of a flat 55% overlay, so `--ai` background art shows. It stays dark where the text sits and lightens toward the edges.
  - The mobile banner and social lockup now centre their stack on the canvas, with tighter spacing under the wordmark and before the install pill.
  - When the accent falls back to the neutral grey, the wordmark is drawn in the text colour so it no longer reads as disabled. The install pill border is lighter so it reads as a box on dark backgrounds.

### Patch Changes

- 3d470cb: Fix the README banner on npm for monorepo packages. Workspace package READMEs (`packages/*`, non-private) now get the banner block with absolute `raw.githubusercontent.com` URLs, as does any README whose package sets `repository.directory`, because npm resolves relative `./brand/` URLs against that directory and they 404.
