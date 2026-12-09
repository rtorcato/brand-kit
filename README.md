<!-- brand-kit:banner:start -->
<picture>
  <source media="(max-width: 640px)" srcset="./brand/banner-mobile.png">
  <img src="./brand/banner.png" alt="Banner, social card and favicon for any repo." width="1600">
</picture>
<!-- brand-kit:banner:end -->

# @rtorcato/brand-kit

Banner, mobile banner, social card and favicon for a repo, generated as SVG
sources under `brand/` and rendered to PNG, so a banner can be recoloured or
retitled instead of being a binary nobody can regenerate.

[<img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="40">](https://buymeacoffee.com/rtorcato)

Works in any repo, with or without a docs site. No install needed:

```sh
npx @rtorcato/brand-kit                                   # init: brand/ + render + README banner
npx @rtorcato/brand-kit --tagline "Short line" --accent "#e879f9"
npx @rtorcato/brand-kit --tagline "New line" --update     # rewrite changed sources
npx @rtorcato/brand-kit --social                          # add Instagram, X, LinkedIn, … images
npx @rtorcato/brand-kit --light                           # add light-theme banners for GitHub's light mode
npx @rtorcato/brand-kit render                            # re-render stale PNGs
npx @rtorcato/brand-kit review                            # open brand/review.html: check every image, copy an instruction for your agent
npx @rtorcato/brand-kit doctor                            # report drift
npx @rtorcato/brand-kit doctor --strict                   # CI: exit 1 on warnings too
```

`init` and `render` also write `brand/review.html`: one self-contained page that shows
every image on light and dark, lets you mark each one Looks good, Change or Skip, and
builds a single instruction to paste to your agent. `brand-kit review` rebuilds it and
opens it. It works from disk and the page never changes files itself.

Full docs: [docs.torcato.dev/brand-kit](https://docs.torcato.dev/brand-kit/). See [`examples/`](examples) for real output from each mode.

Rendering needs `rsvg-convert` (`brew install librsvg`, apt:
`apt-get install librsvg2-bin`). Without it the SVG sources are still written.
Renders are only pixel-stable on the machine that produced them: the templates
prefer Avenir Next and Menlo (macOS) and fall back to Inter, Helvetica Neue,
Arial or DejaVu Sans Mono, whichever fontconfig finds.

## Claude Code

```
/plugin marketplace add rtorcato/brand-kit
/plugin install brand-kit@brand-kit
```

Adds a `brand-kit` skill that runs the CLI for you. It is unversioned and
follows `main`.

Any agent with the [`skills`](https://www.npmjs.com/package/skills) CLI can install
the skill straight from GitHub, no clone and no package install:

```bash
npx skills add https://github.com/rtorcato/brand-kit --skill brand-kit
```

## What you get

| File | Size |
|---|---|
| `brand/banner.png` | 1280×320, the README banner |
| `brand/banner-mobile.png` | 1280×786, shown under 640px |
| `brand/social-card.png` | 1280×640, the GitHub/OG card |
| `brand/favicon-512.png`, `brand/favicon.ico` | 512×512 icon, 16+32px ico |

`brand/render.sh` re-renders them without Node.

The social card is the `og:image` link preview on X, LinkedIn, Facebook, Slack
and Discord. For images you post or upload to a profile, add `--social`:

| File | Size | For |
|---|---|---|
| `brand/avatar.png` | 400×400 | Profile picture; survives a circular crop |
| `brand/instagram-post.png` | 1080×1080 | Instagram feed post |
| `brand/story.png` | 1080×1920 | Instagram, TikTok and Facebook stories |
| `brand/x-header.png` | 1500×500 | X profile header |
| `brand/linkedin-banner.png` | 1584×396 | LinkedIn background |
| `brand/youtube-banner.png` | 2560×1440 | YouTube channel art (content in the 1546×423 safe area) |
| `brand/facebook-cover.png` | 1640×624 | Facebook cover |

Once a social source exists, `render`, `render.sh`, `doctor` and `--update`
keep it current without the flag.

## AI artwork

The default logo is the project's initial on an accent tile. With an image API
key, `--ai` replaces it with a generated logo and adds a generated background
behind every canvas:

```sh
npx @rtorcato/brand-kit --ai                                  # first key found
npx @rtorcato/brand-kit --ai --ai-provider gemini --ai-prompt "neon line art"
```

| Provider | Env vars | Default model |
|---|---|---|
| `higgsfield` | `HF_API_KEY_ID` + `HF_API_KEY_SECRET` (or `HF_KEY=id:secret`) | `higgsfield-ai/soul/v2/standard` |
| `openai` | `OPENAI_API_KEY` | `gpt-image-1` |
| `gemini` | `GEMINI_API_KEY` | `gemini-2.5-flash-image` |
| `leonardo` | `LEONARDO_API_KEY` | Phoenix 1.0 (`de7d3faf-762f-48e0-b3b7-9d0ac3a3fcf3`) |
| `recraft` | `RECRAFT_API_TOKEN` | `recraftv3` (vector logo) |
| `cloudflare` | `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` | `@cf/black-forest-labs/flux-1-schnell` |

Keys come from the shell or a `.env` in the target repo; the shell wins, and
brand-kit warns if that `.env` is not gitignored. `--ai-model` overrides the
model.

`cloudflare` (Workers AI) is the cheapest: FLUX.1 schnell fits a run inside
the free daily allowance. It is checked last, since `CLOUDFLARE_API_TOKEN` is
often a deploy token; its token needs the **Workers AI** permission (create one
at [dash.cloudflare.com → API Tokens](https://dash.cloudflare.com/profile/api-tokens)
from the "Workers AI" template).

The art is saved as sources: `brand/logo.png`, `brand/background.png`, and a
self-contained `brand/favicon.svg` that embeds the logo (with `recraft`, the
vector logo is `favicon.svg` itself, and no `logo.png`). Renders after that
are deterministic and need no key; run `--ai` again only for new art. Your own
`brand/background.png` works too: drop it in and run `--update`.

## Where the name, tagline and accent come from

- **Name:** `package.json` `name`, without the scope.
- **Tagline:** `--tagline`, else the repo's entry in the
  [`@rtorcato/shared-docs`](https://github.com/rtorcato/shared-docs) sibling
  list, else the tagline already in `brand/banner.svg`, else the `package.json`
  description. `render` keeps an existing README banner alt; only `--tagline`
  or `--update` rewrites it.
- **Accent:** `--accent`, else the shared-docs entry, else the docs site's theme
  colour, else the favicon's colour, else neutral grey.

An existing `favicon.svg` (repo root or `apps/docs/static/img/`) is kept as the
logo tile. `--update` never rewrites `brand/favicon.svg`.

In a repo with a Docusaurus site at `apps/docs`, the favicon and social card
are also copied into `apps/docs/static/img/`.
