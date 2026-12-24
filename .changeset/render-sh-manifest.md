---
"@rtorcato/brand-kit": patch
---

`brand/render.sh` now records what it renders in `brand/.render.json`, so `doctor` and the review page no longer report those PNGs as out of date. Run `brand-kit --update` to pick up the new script.
