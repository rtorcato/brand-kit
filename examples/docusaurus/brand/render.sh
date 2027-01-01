#!/usr/bin/env bash
# Render the committed brand PNGs from their SVG sources.
# Sizes come from the brand-asset spec: 1280x320 banner, 1280x786 mobile,
# 1280x640 social card, 512x512 PWA icon, favicon.ico.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v rsvg-convert >/dev/null 2>&1; then
	echo "brand/render.sh needs librsvg — install it with: brew install librsvg" >&2
	echo "(apt: apt-get install librsvg2-bin)" >&2
	exit 1
fi

# Record each PNG's inputs in brand/.render.json, as `brand-kit render` does, so
# `doctor` doesn't call a PNG rendered here stale.
manifest=brand/.render.json
record() { # output source
	local hash rest
	hash=$(for f in "$2" favicon.svg background.png; do
		if [ -f "brand/$f" ]; then cat "brand/$f"; fi
	done | if command -v sha256sum >/dev/null 2>&1; then sha256sum; else shasum -a 256; fi)
	hash=$(echo "$hash" | cut -d' ' -f1)
	if grep -qF "\"$1\":" "$manifest" 2>/dev/null; then
		rest=$(sed -E "s/(\"$1\": *\")[0-9a-f]*/\1$hash/" "$manifest")
		printf '%s\n' "$rest" >"$manifest"
	else
		rest=$(grep '^[[:space:]]*"' "$manifest" 2>/dev/null | sed 's/,*$/,/' || true)
		{
			echo '{'
			if [ -n "$rest" ]; then printf '%s\n' "$rest"; fi
			printf '  "%s": "%s"\n}\n' "$1" "$hash"
		} >"$manifest"
	fi
}

rsvg-convert -w 1280 -h 320 brand/banner.svg        -o brand/banner.png
rsvg-convert -w 1280 -h 786 brand/banner-mobile.svg -o brand/banner-mobile.png
rsvg-convert -w 1280 -h 640 brand/social-card.svg   -o brand/social-card.png
rsvg-convert -w 512  -h 512 brand/favicon.svg       -o brand/favicon-512.png
record banner.png banner.svg
record banner-mobile.png banner-mobile.svg
record social-card.png social-card.svg
record favicon-512.png favicon.svg
echo "rendered: brand/banner.png brand/banner-mobile.png brand/social-card.png brand/favicon-512.png"

# App and PWA icons, each rendered only when its source exists.
icon() {
	if [ -f "brand/$1" ]; then
		rsvg-convert -w "$3" -h "$3" "brand/$1" -o "brand/$2"
		record "$2" "$1"
		echo "rendered: brand/$2"
	fi
}
icon app-icon.svg apple-touch-icon.png 180
icon favicon.svg icon-192.png 192
icon favicon.svg icon-512.png 512
icon maskable-icon.svg icon-maskable-192.png 192
icon maskable-icon.svg icon-maskable-512.png 512

# favicon.ico: the 16 and 32 sizes, packed with ImageMagick when present.
if command -v magick >/dev/null 2>&1; then
	# From the PNG: ImageMagick's own SVG reader fails on <text> when it has no fonts (#196).
	magick brand/favicon-512.png -define icon:auto-resize=16,32 brand/favicon.ico
	record favicon.ico favicon.svg
	echo "rendered: brand/favicon.ico"
else
	# Single quotes: in double quotes the backticks would run npx (#72).
	echo 'skipped brand/favicon.ico: needs ImageMagick (`magick`) or `npx @rtorcato/brand-kit render`' >&2
fi

# The docs site gets copies (never overwritten), like `brand-kit`'s docs sync.
img=apps/docs/static/img
if [ -d apps/docs ]; then
	mkdir -p "$img"
	for f in favicon.svg social-card.png; do
		if [ -f "brand/$f" ] && [ ! -e "$img/$f" ]; then
			cp "brand/$f" "$img/$f"
			echo "copied: $img/$f"
		fi
	done
fi

# The --social canvases, each rendered only when its source exists.
social() {
	if [ -f "brand/$1.svg" ]; then
		rsvg-convert -w "$2" -h "$3" "brand/$1.svg" -o "brand/$1.png"
		record "$1.png" "$1.svg"
		echo "rendered: brand/$1.png"
	fi
}
social banner-light 1280 320
social banner-mobile-light 1280 786
social avatar 400 400
social instagram-post 1080 1080
social story 1080 1920
social x-header 1500 500
social linkedin-banner 1584 396
social youtube-banner 2560 1440
social facebook-cover 1640 624
