---
"@rtorcato/brand-kit": patch
---

`render` no longer rewrites an existing README banner alt unless `--tagline` or `--update` is passed. The tagline now falls back to the one already in `brand/banner.svg` before `package.json`'s description, so `doctor` stops flagging correct banners as drifted in repos whose root description describes the tooling (#159).
