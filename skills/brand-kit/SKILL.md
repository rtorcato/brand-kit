---
name: brand-kit
description: |
  Create or refresh a repo's banner, mobile banner, social card and favicon
  with the @rtorcato/brand-kit CLI. Use when the user says "add a banner",
  "make a social card", "brand this repo", "update the tagline or accent
  colour", "generate a logo", "add social images", or invokes `/brand-kit`.
---

# brand-kit

Drives `npx @rtorcato/brand-kit`, which writes SVG sources under `brand/`
(plus `render.sh`), renders them to PNG and adds the README banner. Always
change the look through flags, never by hand-editing the generated SVGs.

## Steps

1. Check the renderer: `command -v rsvg-convert`. If missing, tell the user to
   `brew install librsvg` (apt: `apt-get install librsvg2-bin`). Without it
   the SVGs are still written but no PNGs.
2. Run non-interactively from the target repo (or pass `--dir <path>`):

   ```sh
   npx @rtorcato/brand-kit --json --yes
   ```

   Add `--tagline "Short line"` and/or `--accent "#rrggbb"` when the user
   gives them; otherwise defaults come from the shared-docs entry, then
   `brand/banner.svg`'s existing tagline, then `package.json`.
3. Verify: `npx @rtorcato/brand-kit doctor --json` (`--strict` exits 1 on
   warnings too, useful for CI). Report any fail/warn.

## Changing an existing kit

- Retitle or recolour: rerun with `--tagline` / `--accent` plus `--update`
  (rewrites changed sources and the README banner alt, never
  `brand/favicon.svg`). Plain `render` keeps an existing README alt.
- Re-render stale PNGs only: `npx @rtorcato/brand-kit render`.
- `--light` adds light-theme banners for the README `<picture>`.

## Review page (`review`)

`init` and `render` write `brand/review.html`; `npx @rtorcato/brand-kit review`
rebuilds it and opens it (`--no-open` just writes it). The user marks each image
Looks good, Change or Skip there and pastes you one instruction. Follow it in
order: set-wide flags with `--update` first (it rewrites generated SVGs), then
hand edits to the SVGs in `brand/` (never the PNGs; `--update` never touches
`favicon.svg`), then `render`, `doctor` and `review`. Report what `doctor` says
and wait for the next review before committing. If it says every image looks
good, commit `brand/` as is, running `render` first if a PNG is stale.

## Social images (`--social`)

`npx @rtorcato/brand-kit --social --json --yes` adds avatar, Instagram post,
story, and X, LinkedIn, YouTube and Facebook headers. After the first run,
`render`, `doctor` and `--update` keep them current without the flag.

## AI artwork (`--ai`)

Replaces the initial-on-a-tile logo with a generated logo and background.
Needs one provider key:

| Provider | Env vars |
|---|---|
| `higgsfield` | `HF_API_KEY_ID` + `HF_API_KEY_SECRET` |
| `openai` | `OPENAI_API_KEY` |
| `gemini` | `GEMINI_API_KEY` |
| `leonardo` | `LEONARDO_API_KEY` |
| `recraft` | `RECRAFT_API_TOKEN` |
| `cloudflare` | `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (token needs the Workers AI permission; checked last) |

- Keys go in the shell or a **gitignored** `.env` in the target repo. Never
  ask the user to paste a key into chat, never write one to a tracked file,
  and never echo it. brand-kit warns if `.env` is not gitignored; fix that
  before continuing.
- `npx @rtorcato/brand-kit --ai [--ai-provider <p>] [--ai-model <id>] [--ai-prompt "style hint"] --json --yes`
- It costs an API call per run and saves `brand/logo.png` and
  `brand/background.png`; later renders need no key. Rerun `--ai` only for
  new art.
