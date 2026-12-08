---
title: Review page
sidebar_position: 5
---

# Review page

`init` and `render` write `brand/review.html`, one self-contained page that shows every
generated image on light and dark. `brand-kit review` rebuilds it and opens it
(`--no-open` only writes it). It has inline CSS and JS, system fonts and relative image
paths, makes no network calls and works opened from disk. The page never changes files itself.

## Try the demo

[Try the demo](pathname:///brand-kit/review-demo/brand/review.html) opens the real review
page, built by `brand-kit review` from the [social example](https://github.com/rtorcato/brand-kit/tree/main/examples/social)
(`@acme/social-lib`). It is static and makes no network calls.

![Review page, light theme](../static/img/review-page-light.png)

![Review page, dark theme](../static/img/review-page-dark.png)

To refresh the demo after a page change, copy `examples/social` to a temp directory, run
`node dist/cli.js review --dir <temp> --no-open`, and copy its `brand/` (without `render.sh`)
to `apps/docs/static/review-demo/brand/`.

## What it shows

Groups follow [Outputs](./outputs.md): Icons, README banners, Link preview and Social
images. An empty group is skipped. Without `--social` the last one reads "Not generated ·
run with --social".

Each card has the name, file chips, the real pixel size, an ok or stale chip, the use,
and Open and Source links. Two panes show the image on `#fff` and `#0d1117`, each labelled
with its draw scale.

- **Banners:** the light pane shows `banner-light.png`, the dark pane `banner.png`.
  Without `--light` both show the dark file.
- **Favicon:** a browser-tab mock with the 16 and 32px frames at real size, and the 16px one zoomed ×8.
- **App icon:** 180px with home-screen corners, then 64 and 32.
- **Avatar:** square, circle crop and 40px feed size.
- **YouTube banner:** a dashed outline of the 1546×423 safe area.

The size chip turns amber and shows both sizes when the file isn't the expected size.
Stale means the SVG source changed since the PNG was rendered, the same check as `doctor`.

The top bar sets Surface (Both, Light, Dark), Scale (Fit, 1:1) and the page theme. Each
also reads a query parameter: `?theme=light|dark`, `&scale=1:1`, `&surface=light|dark`.

## Marking and copying

Mark each card **Looks good**, **Change** or **Skip**. **Change** opens a note box with
suggestions for that kind of image, and adds a stale or wrong-size file to the note for you.
The right rail also sets whole-set choices (accent, tagline, `--light`, `--social`), shows
a tally and the list of changes, and builds the instruction. Press **Copy the instruction**
or `C`, then paste it to your agent.

The instruction runs set-wide flags with `--update` first, then edits each listed SVG in
`brand/` (never the PNGs), then runs `render`, `doctor` and `review`. If every card is
**Looks good**, it tells the agent to commit `brand/` as is.
