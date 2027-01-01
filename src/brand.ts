/**
 * Brand assets: `brand/` holds the SVG sources (favicon tile, README banner,
 * mobile banner, social card) and `brand/render.sh` renders them to PNG, so a
 * banner can be recoloured, retitled or resized instead of being a committed
 * binary nobody can regenerate.
 *
 * Name comes from package.json, tagline and accent from flags, else the
 * @rtorcato family data in @rtorcato/shared-docs, else package.json / the docs
 * theme / neutral grey.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { exists, read, writeIfMissing } from './fs.js'

import { FAMILY, type FamilyMember } from '@rtorcato/shared-docs'

type Pkg = Record<string, unknown> | null

/** Grey, so an unbranded repo reads as unbranded rather than borrowing a colour. */
const NEUTRAL_ACCENT = '#8b95a7'

/** The cool counter-glow in the corner opposite the accent one. Fixed — it reads as depth, not brand. */
const COUNTER_GLOW = '#6e7bff'

const INK = '#0A0E16'
const TEXT = '#e6edf3'
const MUTED = '#9ba6b8'
/** Light-theme counterparts, for the `--light` banner variants. */
const LIGHT = {
	text: '#1f2328',
	muted: '#57606a',
	bg: ['#ffffff', '#f6f8fa'],
	pill: '#f6f8fa',
	stroke: '#d0d7de',
}
// Fallback stacks: Avenir Next and Menlo are macOS-only, so Linux falls back to these.
const SANS = "'Avenir Next', Inter, 'Helvetica Neue', Arial, sans-serif"
const MONO = "Menlo, 'DejaVu Sans Mono', monospace"

export interface BrandMeta {
	/** Bare project name, e.g. `shared-docs`. */
	name: string
	tagline: string
	accent: string
	/** Package name for the `npm i` pill, or null for a repo that publishes nothing. */
	install: string | null
	/** True when `brand/background.png` exists; the canvases then draw it under a dark wash. */
	background?: boolean
	/** Draw the light-theme palette (the `--light` banner variants). */
	light?: boolean
}

/** `"` matters because this output also lands in double-quoted attributes (the `aria-label` below). */
function esc(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}

/** Inverse of {@link esc}, for text read back out of an attribute it wrote. */
function unesc(s: string): string {
	return s
		.replace(/&quot;/g, '"')
		.replace(/&gt;/g, '>')
		.replace(/&lt;/g, '<')
		.replace(/&amp;/g, '&')
}

/**
 * Balanced word wrap to a character budget. Character-budgeted rather than
 * measured because there is no text metric available here — the templates are
 * meant to be nudged by hand once rendered.
 *
 * A greedy pass decides how many lines the text needs. When that fits in
 * `maxLines`, the words are re-split across the same number of lines as evenly
 * as possible, so the last line is never a lone word when a better split
 * exists. When it doesn't fit, the greedy lines are kept and the last one is
 * ellipsised.
 */
export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
	const words = text.split(/\s+/).filter(Boolean)
	const greedy: string[] = []
	let line = ''
	for (const word of words) {
		const next = line ? `${line} ${word}` : word
		if (next.length > maxChars && line) {
			greedy.push(line)
			line = word
		} else {
			line = next
		}
	}
	if (line) greedy.push(line)
	if (greedy.length > maxLines) {
		// Anything that didn't fit is dropped rather than overflowing the canvas.
		const lines = greedy.slice(0, maxLines)
		lines[maxLines - 1] = `${lines[maxLines - 1]}…`
		return lines
	}
	return balance(words, greedy.length, maxChars)
}

/**
 * Splits `words` into exactly `count` lines, minimising the sum of squared line
 * lengths (the most even split) while keeping each line within `maxChars`. A
 * single word longer than `maxChars` may sit on a line alone, as in the greedy
 * pass. ponytail: O(count × words²), fine for a tagline.
 */
function balance(words: string[], count: number, maxChars: number): string[] {
	const n = words.length
	const len = (i: number, j: number) =>
		words.slice(i, j).reduce((sum, w) => sum + w.length, 0) + (j - i - 1)
	// cost[k * (n + 1) + j]: best cost of putting the first j words on k lines;
	// from[...] is where line k starts.
	const at = (k: number, j: number) => k * (n + 1) + j
	const cost = Array<number>((count + 1) * (n + 1)).fill(Infinity)
	const from = Array<number>((count + 1) * (n + 1)).fill(0)
	cost[0] = 0
	for (let k = 1; k <= count; k++) {
		for (let j = k; j <= n; j++) {
			for (let i = k - 1; i < j; i++) {
				const l = len(i, j)
				if (l > maxChars && j - i > 1) continue
				const c = (cost[at(k - 1, i)] ?? Infinity) + l * l
				// `<=`: on a tie, the later break wins, so the last line is the shorter one.
				if (c <= (cost[at(k, j)] ?? Infinity)) {
					cost[at(k, j)] = c
					from[at(k, j)] = i
				}
			}
		}
	}
	const lines: string[] = []
	for (let k = count, j = n; k > 0; k--) {
		const i = from[at(k, j)] ?? 0
		lines.unshift(words.slice(i, j).join(' '))
		j = i
	}
	return lines
}

/** WCAG relative luminance of a `#rrggbb` colour. */
function relativeLuminance(hex: string): number {
	const n = Number.parseInt(hex.slice(1), 16)
	const lin = (c: number) => {
		const v = c / 255
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
	}
	return 0.2126 * lin((n >> 16) & 0xff) + 0.7152 * lin((n >> 8) & 0xff) + 0.0722 * lin(n & 0xff)
}

/** WCAG contrast ratio between two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
	const la = relativeLuminance(a)
	const lb = relativeLuminance(b)
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * The accent, darkened toward black (hue kept) until it reaches `min`:1 on `bg`.
 * Returned untouched when it already passes, so dark accents stay exactly as set.
 */
export function accentOn(accent: string, bg: string, min: number): string {
	if (!/^#[0-9a-f]{6}$/i.test(accent)) return accent
	const n = Number.parseInt(accent.slice(1), 16)
	const rgb = [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]
	for (let k = 0; k <= 100; k++) {
		const f = 1 - k / 100
		const hex = `#${rgb
			.map((c) =>
				Math.round(c * f)
					.toString(16)
					.padStart(2, '0')
			)
			.join('')}`
		if (contrastRatio(hex, bg) >= min) return hex
	}
	return '#000000'
}

/** Near-black and near-white are background, not brand — skip them when sniffing a favicon. */
function isBackgroundColour(hex: string): boolean {
	const n = Number.parseInt(hex.slice(1), 16)
	const r = (n >> 16) & 0xff
	const g = (n >> 8) & 0xff
	const b = n & 0xff
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
	return luminance < 60 || luminance > 225
}

/**
 * The docs site's own accent, which is the most deliberate colour choice a repo
 * makes. Prefers the dark-mode value: these banners sit on a dark canvas.
 */
async function accentFromDocsTheme(targetDir: string): Promise<string | null> {
	const file = path.join(targetDir, 'apps', 'docs', 'src', 'css', 'custom.css')
	if (!(await exists(file))) return null
	const css = await read(file)
	const dark = css.match(
		/\[data-theme=["']dark["']\][\s\S]*?--ifm-color-primary:\s*(#[0-9a-fA-F]{6})/
	)
	if (dark?.[1]) return dark[1]
	return css.match(/--ifm-color-primary:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? null
}

/** Where a repo already keeps a favicon — the docs site's first. */
const EXISTING_FAVICONS = [path.join('apps', 'docs', 'static', 'img', 'favicon.svg'), 'favicon.svg']

/** Failing that, the favicon's own ink — the other place a repo commits its colour. */
async function accentFromFavicon(targetDir: string): Promise<string | null> {
	for (const rel of EXISTING_FAVICONS) {
		const file = path.join(targetDir, rel)
		if (!(await exists(file))) continue
		const svg = await read(file)
		for (const [hex] of svg.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
			if (!isBackgroundColour(hex)) return hex
		}
	}
	return null
}

/**
 * The narrowest tagline budget any canvas uses (the mobile banner). A tagline
 * that needs more than two lines of it crowds the layout and gets cut off.
 */
const TAGLINE_MAX_CHARS = 42

/** True when `tagline` fits in two lines on every canvas, without an ellipsis. */
export function taglineFits(tagline: string): boolean {
	const words = tagline.split(/\s+/).filter(Boolean).join(' ')
	return wrapText(tagline, TAGLINE_MAX_CHARS, 2).join(' ') === words
}

export interface BrandOptions {
	/** Also write banner-light.svg and banner-mobile-light.svg for GitHub's light theme. */
	light?: boolean
	/** Short banner line; falls back to the family entry, the one in brand/banner.svg, then package.json's description. */
	tagline?: string
	/** Accent hex; falls back to the family entry, the docs theme, the favicon, then grey. */
	accent?: string
	/** Rewrite the generated sources that differ, e.g. after a tagline or accent change. Never favicon.svg. Also lets the README banner alt follow the resolved tagline. */
	update?: boolean
	/** Also write the {@link SOCIAL} canvases. Once written, `update` keeps them current without it. */
	social?: boolean
}

/** The @rtorcato family entry (from @rtorcato/shared-docs), matched on the package name. */
export const familyEntry = (pkgName: string | undefined): FamilyMember | undefined =>
	FAMILY.find((m) => m.name === pkgName)

/** Drawn on the banner when nothing names a tagline, so it must never become the README alt text. */
const TAGLINE_PLACEHOLDER = 'Add a short tagline with --tagline.'

/**
 * The tagline `brand/banner.svg` already carries, read back from the
 * `aria-label="<name> — <tagline>"` every canvas writes. Null when the banner
 * is missing, hand-edited past that shape, or still shows the placeholder.
 */
async function bannerTagline(targetDir: string, name: string): Promise<string | null> {
	const file = path.join(targetDir, 'brand', 'banner.svg')
	if (!(await exists(file))) return null
	const label = (await read(file)).match(/<svg\b[^>]*\baria-label="([^"]*)"/)?.[1]
	if (!label) return null
	const prefix = `${name} — `
	const text = unesc(label)
	if (!text.startsWith(prefix)) return null
	const tagline = text.slice(prefix.length).trim()
	return tagline && tagline !== TAGLINE_PLACEHOLDER ? tagline : null
}

export async function resolveBrandMeta(
	pkg: Pkg,
	targetDir: string,
	opts: BrandOptions = {}
): Promise<BrandMeta> {
	const pkgName = typeof pkg?.name === 'string' ? pkg.name : undefined
	const name = pkgName?.split('/').pop() ?? path.basename(path.resolve(targetDir))
	const description = typeof pkg?.description === 'string' ? pkg.description : ''
	const member = familyEntry(pkgName)
	const accent =
		opts.accent ??
		member?.accent ??
		(await accentFromDocsTheme(targetDir)) ??
		(await accentFromFavicon(targetDir)) ??
		NEUTRAL_ACCENT
	return {
		name,
		// The banner beats package.json's description: in a non-JS repo the root
		// description often describes the dev tooling, not the project (#159).
		tagline:
			opts.tagline ||
			member?.tagline ||
			(await bannerTagline(targetDir, name)) ||
			description ||
			TAGLINE_PLACEHOLDER,
		accent,
		install: pkgName && pkg?.private !== true ? pkgName : null,
		background: await exists(path.join(targetDir, 'brand', 'background.png')),
	}
}

/**
 * The logo tile: a rounded square in the accent carrying the project's
 * initial. It *is* `brand/favicon.svg`, and every canvas below draws that file
 * rather than a copy of it, so swapping in a real glyph is a one-file edit (#678).
 */
export function faviconSvg(meta: BrandMeta): string {
	const initial = esc((meta.name[0] ?? '?').toUpperCase())
	return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
	<title>${esc(meta.name)}</title>
	<rect width="32" height="32" rx="8" fill="${meta.accent}"/>
	<text x="16" y="23" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="19" fill="${INK}">${initial}</text>
</svg>
`
}

/**
 * Opaque app icon (`apple-touch-icon.png`, `icon-maskable-*.png`): the accent
 * fills the canvas, and `brand/favicon.svg` is drawn at `scale` of the width,
 * centred. iOS and Android apply their own mask, so there are no transparent
 * corners. Maskable icons keep the mark inside the 80% safe-zone circle.
 */
export function appIconSvg(meta: BrandMeta, scale: number): string {
	const size = Math.round(512 * scale)
	const off = (512 - size) / 2
	return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
	<title>${esc(meta.name)}</title>
	<rect width="512" height="512" fill="${meta.accent}"/>
	<!-- Logo mark: brand/favicon.svg — edit that file to change it on every canvas. -->
	<image href="favicon.svg" x="${off}" y="${off}" width="${size}" height="${size}"/>
</svg>
`
}

/** Mark width as a share of the canvas: full for apple-touch, inside the 80% safe circle for maskable. */
const APP_ICON_SCALE = 1
const MASKABLE_ICON_SCALE = 0.56

/** `brand/site.webmanifest`: the four app icons, with the accent as `theme_color`. */
export function webManifest(meta: BrandMeta): string {
	const icon = (src: string, size: number, purpose: string) => ({
		src,
		sizes: `${size}x${size}`,
		type: 'image/png',
		purpose,
	})
	return `${JSON.stringify(
		{
			name: meta.name,
			short_name: meta.name,
			icons: [
				icon('icon-192.png', 192, 'any'),
				icon('icon-512.png', 512, 'any'),
				icon('icon-maskable-192.png', 192, 'maskable'),
				icon('icon-maskable-512.png', 512, 'maskable'),
			],
			theme_color: meta.accent,
			background_color: meta.accent,
			display: 'standalone',
		},
		null,
		2
	)}\n`
}

/** The logo mark: `brand/favicon.svg`, drawn `size` px square. */
function mark(x: number, y: number, size: number): string {
	return `	<!-- Logo mark: brand/favicon.svg — edit that file to change it on every canvas. -->
	<image href="favicon.svg" x="${x}" y="${y}" width="${size}" height="${size}"/>`
}

/** `shared-docs` renders as a muted `repo-` and an accented `tooling`. */
function wordmark(meta: BrandMeta): string {
	const text = meta.light ? LIGHT.text : TEXT
	// The grey fallback accent marks an unbranded repo, but grey on the last
	// segment reads as disabled, so the whole name is drawn in text instead.
	// The wordmark is large display text (AA: 3:1); on the light canvas a bright
	// accent is darkened to reach it.
	const accent =
		meta.accent === NEUTRAL_ACCENT
			? text
			: meta.light
				? accentOn(meta.accent, LIGHT.bg[1] ?? '#f6f8fa', 3)
				: meta.accent
	const i = meta.name.lastIndexOf('-')
	if (i <= 0) return `<tspan fill="${accent}">${esc(meta.name)}</tspan>`
	return `<tspan fill="${text}">${esc(meta.name.slice(0, i + 1))}</tspan><tspan fill="${accent}">${esc(meta.name.slice(i + 1))}</tspan>`
}

function taglineBlock(
	meta: BrandMeta,
	opts: { x: number; y: number; step: number; size: number; centred: boolean; maxChars: number }
): string {
	// Three lines: every canvas has room for a third, and cutting a real tagline
	// short is worse than one extra line of copy.
	const lines = wrapText(meta.tagline, opts.maxChars, 3)
	// librsvg does not reset x on a y-only tspan, so every line repeats x.
	const tspans = lines
		.map((l, i) => `\t\t<tspan x="${opts.x}" y="${opts.y + i * opts.step}">${esc(l)}</tspan>`)
		.join('\n')
	const anchor = opts.centred ? ' text-anchor="middle"' : ''
	return `	<text${anchor} font-family="${SANS}" font-weight="500" font-size="${opts.size}" fill="${meta.light ? LIGHT.muted : MUTED}">
${tspans}
	</text>`
}

/** The install pill. Omitted entirely for a repo with nothing to `npm i`. */
function installPanel(
	meta: BrandMeta,
	opts: { x: number; y: number; w: number; h: number; size: number }
): string {
	if (!meta.install) return ''
	return `
	<rect x="${opts.x}" y="${opts.y}" width="${opts.w}" height="${opts.h}" rx="14" fill="${meta.light ? LIGHT.pill : '#11151d'}" stroke="${meta.light ? LIGHT.stroke : '#30363d'}" stroke-width="1"/>
	<text xml:space="preserve" x="${opts.x + opts.w / 2}" y="${opts.y + opts.h / 2 + opts.size / 3}" text-anchor="middle" font-family="${MONO}" font-size="${opts.size}"><tspan fill="${meta.light ? accentOn(meta.accent, LIGHT.pill, 4.5) : meta.accent}">npm i </tspan><tspan fill="${meta.light ? LIGHT.text : TEXT}">${esc(meta.install)}</tspan></text>`
}

/**
 * The wash over `brand/background.png`: dark where the text sits, lighter where
 * the art shows. The banner runs left to right; centred canvases run centre out.
 */
function washGradient(meta: BrandMeta, layout: 'banner' | 'centred'): string {
	const color = meta.light ? LIGHT.bg[0] : '#0d1117'
	if (layout === 'banner')
		return `<linearGradient id="wash" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="${color}" stop-opacity="0.85"/>
			<stop offset="0.42" stop-color="${color}" stop-opacity="0.85"/>
			<stop offset="0.55" stop-color="${color}" stop-opacity="0.45"/>
			<stop offset="1" stop-color="${color}" stop-opacity="0.2"/>
		</linearGradient>`
	return `<radialGradient id="wash" cx="0.5" cy="0.5" r="0.5">
			<stop offset="0" stop-color="${color}" stop-opacity="0.85"/>
			<stop offset="0.55" stop-color="${color}" stop-opacity="0.85"/>
			<stop offset="1" stop-color="${color}" stop-opacity="0.25"/>
		</radialGradient>`
}

function canvas(
	meta: BrandMeta,
	w: number,
	h: number,
	glow: { cx: number; cy: number },
	layout: 'banner' | 'centred'
): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(meta.name)} — ${esc(meta.tagline)}">
	<defs>
		<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="${meta.light ? LIGHT.bg[0] : '#0d1117'}"/>
			<stop offset="1" stop-color="${meta.light ? LIGHT.bg[1] : '#090c13'}"/>
		</linearGradient>${meta.background ? `\n\t\t${washGradient(meta, layout)}` : ''}
		<radialGradient id="glow" cx="${glow.cx}" cy="${glow.cy}" r="0.55">
			<stop offset="0" stop-color="${meta.accent}" stop-opacity="0.15"/>
			<stop offset="1" stop-color="${meta.accent}" stop-opacity="0"/>
		</radialGradient>
		<radialGradient id="glow2" cx="0.92" cy="1" r="0.5">
			<stop offset="0" stop-color="${COUNTER_GLOW}" stop-opacity="0.12"/>
			<stop offset="1" stop-color="${COUNTER_GLOW}" stop-opacity="0"/>
		</radialGradient>
	</defs>

	<rect width="${w}" height="${h}" fill="url(#bg)"/>${
		meta.background
			? `
	<!-- Artwork: brand/background.png, cropped to fill, washed dark so the text stays readable. -->
	<image href="background.png" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>
	<rect width="${w}" height="${h}" fill="url(#wash)"/>`
			: ''
	}
	<rect width="${w}" height="${h}" fill="url(#glow)"/>
	<rect width="${w}" height="${h}" fill="url(#glow2)"/>
`
}

/** 1280×320 README banner — left-aligned lockup, install pill on the right. */
export function bannerSvg(meta: BrandMeta): string {
	return `${canvas(meta, 1280, 320, { cx: 0.16, cy: 0 }, 'banner')}
${mark(60, 88, 72)}

	<text x="156" y="150" font-family="${SANS}" font-weight="800" font-size="62" letter-spacing="-1.5">${wordmark(meta)}</text>

${taglineBlock(meta, { x: 62, y: 198, step: 28, size: 20, centred: false, maxChars: 60 })}
${installPanel(meta, { x: 845, y: 118, w: 378, h: 84, size: 20 })}
</svg>
`
}

/**
 * Vertical positions for the centred stack (mark, wordmark, tagline, pill) on a
 * canvas `h` tall. The rhythm is fixed: tagline 72px under the wordmark baseline,
 * pill 48px under the last tagline baseline. Only the offset depends on the line
 * count and whether the pill shows, so the stack stays centred for any copy.
 */
function centredStack(
	meta: BrandMeta,
	h: number,
	o: { mark: number; gap: number; step: number; maxChars: number; pillH: number }
): { mark: number; word: number; tag: number; pill: number } {
	const lines = wrapText(meta.tagline, o.maxChars, 3).length
	const last = 72 + (lines - 1) * o.step
	const bottom = meta.install ? last + 48 + o.pillH : last
	const top = (h - (o.mark + o.gap + bottom)) / 2
	const word = top + o.mark + o.gap
	return { mark: top, word, tag: word + 72, pill: word + last + 48 }
}

/** 1280×786 mobile banner — the same content stacked so it stays legible on a phone. */
export function bannerMobileSvg(meta: BrandMeta): string {
	const s = centredStack(meta, 786, { mark: 150, gap: 106, step: 44, maxChars: 42, pillH: 78 })
	return `${canvas(meta, 1280, 786, { cx: 0.12, cy: 0.05 }, 'centred')}
${mark(565, s.mark, 150)}

	<text x="640" y="${s.word}" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="76" letter-spacing="-1.8">${wordmark(meta)}</text>

${taglineBlock(meta, { x: 640, y: s.tag, step: 44, size: 30, centred: true, maxChars: 42 })}
${installPanel(meta, { x: 427, y: s.pill, w: 426, h: 78, size: 24 })}
</svg>
`
}

/** The social card's centred stack — mark, wordmark, tagline, pill — laid out on 1280×640. */
function lockup(meta: BrandMeta): string {
	const s = centredStack(meta, 640, { mark: 100, gap: 80, step: 42, maxChars: 44, pillH: 78 })
	return `${mark(590, s.mark, 100)}

	<text x="640" y="${s.word}" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="76" letter-spacing="-1.8">${wordmark(meta)}</text>

${taglineBlock(meta, { x: 640, y: s.tag, step: 42, size: 28, centred: true, maxChars: 44 })}
${installPanel(meta, { x: 427, y: s.pill, w: 426, h: 78, size: 24 })}`
}

/** 1280×640 Open Graph / GitHub social card. Keep content inside an ~8% safe inset. */
export function socialCardSvg(meta: BrandMeta): string {
	return `${canvas(meta, 1280, 640, { cx: 0.1, cy: 0.05 }, 'centred')}
${lockup(meta)}
</svg>
`
}

type Box = { x: number; y: number; w: number; h: number }

/** Where {@link lockup} draws at its tallest (three-line tagline), centred on its 1280×640 canvas. */
const LOCKUP_BOX: Box = { x: 160, y: 89, w: 960, h: 462 }

/** Any other canvas: the social card's lockup scaled to fit, centred in `safe`. */
function socialSvg(meta: BrandMeta, w: number, h: number, safe: Box): string {
	const s = Math.min(safe.w / LOCKUP_BOX.w, safe.h / LOCKUP_BOX.h)
	const tx = safe.x + safe.w / 2 - s * (LOCKUP_BOX.x + LOCKUP_BOX.w / 2)
	const ty = safe.y + safe.h / 2 - s * (LOCKUP_BOX.y + LOCKUP_BOX.h / 2)
	const r = (n: number): number => Math.round(n * 1000) / 1000
	return `${canvas(meta, w, h, { cx: 0.1, cy: 0.05 }, 'centred')}
	<g transform="translate(${r(tx)} ${r(ty)}) scale(${r(s)})">
${lockup(meta)}
	</g>
</svg>
`
}

/** 400×400 profile picture. The tile sits at 60% so a circular crop never clips its corners. */
export function avatarSvg(meta: BrandMeta): string {
	return `${canvas(meta, 400, 400, { cx: 0.1, cy: 0.05 }, 'centred')}
${mark(80, 80, 240)}
</svg>
`
}

type SocialCanvas = [stem: string, w: number, h: number, svg: (meta: BrandMeta) => string]
const social = (stem: string, w: number, h: number, safe: Box): SocialCanvas => [
	stem,
	w,
	h,
	(meta) => socialSvg(meta, w, h, safe),
]

/**
 * `brand-kit --social`: profile and posting images, each written as `brand/<stem>.svg`.
 * ponytail: safe areas are each platform's published guidance, eyeballed — nudge a box if a
 * platform's chrome covers the lockup.
 */
export const SOCIAL: SocialCanvas[] = [
	['avatar', 400, 400, avatarSvg],
	social('instagram-post', 1080, 1080, { x: 86, y: 86, w: 908, h: 908 }),
	// Instagram / TikTok / Facebook stories: the top and bottom 250px sit under app chrome.
	social('story', 1080, 1920, { x: 86, y: 250, w: 908, h: 1420 }),
	// X and LinkedIn put the profile photo over the bottom-left.
	social('x-header', 1500, 500, { x: 360, y: 40, w: 1080, h: 340 }),
	social('linkedin-banner', 1584, 396, { x: 420, y: 36, w: 1110, h: 300 }),
	// The 1546×423 middle is the only part every device shows.
	social('youtube-banner', 2560, 1440, { x: 507, y: 508, w: 1546, h: 423 }),
	// Mobile crops the sides.
	social('facebook-cover', 1640, 624, { x: 270, y: 60, w: 1100, h: 504 }),
]

/**
 * The render script. Sizes come from the #318 spec. It self-skips outputs whose
 * source or destination doesn't exist, so the same script works in a repo with
 * no docs site.
 */
export const RENDER_SH = `#!/usr/bin/env bash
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

# Record each PNG's inputs in brand/.render.json, as \`brand-kit render\` does, so
# \`doctor\` doesn't call a PNG rendered here stale.
manifest=brand/.render.json
record() { # output source
	local hash rest
	hash=$(for f in "$2" favicon.svg background.png; do
		if [ -f "brand/$f" ]; then cat "brand/$f"; fi
	done | if command -v sha256sum >/dev/null 2>&1; then sha256sum; else shasum -a 256; fi)
	hash=$(echo "$hash" | cut -d' ' -f1)
	if grep -qF "\\"$1\\":" "$manifest" 2>/dev/null; then
		rest=$(sed -E "s/(\\"$1\\": *\\")[0-9a-f]*/\\1$hash/" "$manifest")
		printf '%s\\n' "$rest" >"$manifest"
	else
		rest=$(grep '^[[:space:]]*"' "$manifest" 2>/dev/null | sed 's/,*$/,/' || true)
		{
			echo '{'
			if [ -n "$rest" ]; then printf '%s\\n' "$rest"; fi
			printf '  "%s": "%s"\\n}\\n' "$1" "$hash"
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
	echo 'skipped brand/favicon.ico: needs ImageMagick (\`magick\`) or \`npx @rtorcato/brand-kit render\`' >&2
fi

# The docs site gets copies (never overwritten), like \`brand-kit\`'s docs sync.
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
${SOCIAL.map(([stem, w, h]) => `social ${stem} ${w} ${h}`).join('\n')}
`

/**
 * Repoint a README still using the pre-amendment root-level banner paths at
 * `brand/`. Only bare or `./` root-level banner paths move — `images/banner.png`,
 * `my-banner.png` and anything else in the README is left alone.
 */
export async function repointReadmeBanners(targetDir: string): Promise<string | null> {
	const file = path.join(targetDir, 'README.md')
	if (!(await exists(file))) return null
	const readme = await read(file)
	const next = readme.replace(/(?<![\w/.-])(?:\.\/)?(banner(?:-mobile)?\.png)/g, './brand/$1')
	if (next === readme) return null
	await writeFile(file, next)
	return 'README.md'
}

/** A favicon the repo already commits beats the generated initial tile. */
async function existingFavicon(targetDir: string): Promise<string | null> {
	for (const rel of EXISTING_FAVICONS) {
		const file = path.join(targetDir, rel)
		if (await exists(file)) return read(file)
	}
	return null
}

/**
 * Scaffold `brand/`: the favicon tile, three SVG sources that draw it, and the
 * render script, then repoint a README still on the old root-level paths.
 * Every file is written only when absent, so `brand-kit` is idempotent;
 * `update` rewrites the canvases and render.sh when they differ. favicon.svg is
 * never rewritten — it may be a hand-drawn or pre-existing glyph.
 */
export async function generateBrand(
	pkg: Pkg,
	targetDir: string,
	opts: BrandOptions = {}
): Promise<string[]> {
	const meta = await resolveBrandMeta(pkg, targetDir, opts)
	const written: string[] = []
	const files: Array<[string, string, number?]> = [
		['brand/favicon.svg', (await existingFavicon(targetDir)) ?? faviconSvg(meta)],
		['brand/banner.svg', bannerSvg(meta)],
		['brand/banner-mobile.svg', bannerMobileSvg(meta)],
		['brand/social-card.svg', socialCardSvg(meta)],
		['brand/app-icon.svg', appIconSvg(meta, APP_ICON_SCALE)],
		['brand/maskable-icon.svg', appIconSvg(meta, MASKABLE_ICON_SCALE)],
		['brand/site.webmanifest', webManifest(meta)],
		['brand/render.sh', RENDER_SH, 0o755],
	]
	const lightMeta = { ...meta, light: true }
	for (const [rel, svg] of [
		['brand/banner-light.svg', bannerSvg(lightMeta)],
		['brand/banner-mobile-light.svg', bannerMobileSvg(lightMeta)],
	] as const) {
		if (opts.light || (await exists(path.join(targetDir, rel)))) files.push([rel, svg])
	}
	for (const [stem, , , svg] of SOCIAL) {
		const rel = `brand/${stem}.svg`
		if (opts.social || (await exists(path.join(targetDir, rel)))) files.push([rel, svg(meta)])
	}
	for (const [rel, contents, mode] of files) {
		const file = path.join(targetDir, rel)
		// --social refreshes render.sh too, or an older script would skip the new canvases.
		const rewrite = opts.update || ((opts.social || opts.light) && rel === 'brand/render.sh')
		if (rewrite && rel !== 'brand/favicon.svg' && (await exists(file))) {
			if ((await read(file)) === contents) continue
			await writeFile(file, contents, mode ? { mode } : undefined)
			written.push(rel)
			continue
		}
		const w = await writeIfMissing(targetDir, rel, contents, mode)
		if (w) written.push(w)
	}
	// stderr, not stdout: --json owns stdout.
	if (written.some((f) => f.endsWith('.svg')) && !taglineFits(meta.tagline)) {
		console.error(
			'   warning: the tagline needs more than two lines and will be cut off on the mobile banner — pass a shorter one with --tagline'
		)
	}
	const readme = await repointReadmeBanners(targetDir)
	if (readme) written.push(readme)
	return written
}

/** Printed when `rsvg-convert` is not on PATH — the sources are still written. */
export const RSVG_HINT =
	'   next: install librsvg to render the brand PNGs (`brew install librsvg`, apt: `apt-get install librsvg2-bin`), then re-run `brand-kit` or `brand/render.sh`'

/**
 * `[source, output, width, height]` under `brand/` — the same set render.sh draws.
 * A job whose source doesn't exist is skipped, so the SOCIAL ones cost nothing without --social.
 */
export const RENDERS: Array<[string, string, number, number]> = [
	['banner.svg', 'banner.png', 1280, 320],
	['banner-mobile.svg', 'banner-mobile.png', 1280, 786],
	['banner-light.svg', 'banner-light.png', 1280, 320],
	['banner-mobile-light.svg', 'banner-mobile-light.png', 1280, 786],
	['social-card.svg', 'social-card.png', 1280, 640],
	['favicon.svg', 'favicon-512.png', 512, 512],
	['favicon.svg', 'favicon.ico', 32, 32],
	['app-icon.svg', 'apple-touch-icon.png', 180, 180],
	['favicon.svg', 'icon-192.png', 192, 192],
	['favicon.svg', 'icon-512.png', 512, 512],
	['maskable-icon.svg', 'icon-maskable-192.png', 192, 192],
	['maskable-icon.svg', 'icon-maskable-512.png', 512, 512],
	...SOCIAL.map(([stem, w, h]): [string, string, number, number] => [
		`${stem}.svg`,
		`${stem}.png`,
		w,
		h,
	]),
]

/** Classic favicon sizes packed into favicon.ico. */
const ICO_SIZES = [16, 32]

/**
 * An ICO container holding PNG frames — every browser since IE Vista reads
 * PNG-in-ICO, so no bitmap conversion is needed.
 */
export function packIco(frames: Array<[size: number, png: Buffer]>): Buffer {
	const header = Buffer.alloc(6 + 16 * frames.length)
	header.writeUInt16LE(1, 2) // type: icon
	header.writeUInt16LE(frames.length, 4)
	let offset = header.length
	frames.forEach(([size, png], i) => {
		const e = 6 + 16 * i
		header.writeUInt8(size % 256, e) // 0 means 256
		header.writeUInt8(size % 256, e + 1)
		header.writeUInt16LE(1, e + 4) // colour planes
		header.writeUInt16LE(32, e + 6) // bits per pixel
		header.writeUInt32LE(png.length, e + 8)
		header.writeUInt32LE(offset, e + 12)
		offset += png.length
	})
	return Buffer.concat([header, ...frames.map(([, png]) => png)])
}

const MANIFEST = '.render.json'

/** Hash of a render's inputs: its source plus favicon.svg and background.png, which canvases draw. */
async function inputHash(brand: string, src: string): Promise<string> {
	const h = createHash('sha256')
	for (const f of [src, 'favicon.svg', 'background.png']) {
		const file = path.join(brand, f)
		h.update((await exists(file)) ? await readFile(file) : '')
	}
	return h.digest('hex')
}

async function readManifest(brand: string): Promise<Record<string, string>> {
	try {
		return JSON.parse(await read(path.join(brand, MANIFEST)))
	} catch {
		return {}
	}
}

/**
 * Renders that are missing or whose inputs differ from the hash recorded in
 * `brand/.render.json` when they were last rendered. Hashes, not mtimes: git
 * checkout writes files in arbitrary order, so mtimes lie on a fresh clone.
 * A PNG with no recorded hash counts as stale (renders once, then is recorded).
 */
export async function staleRenders(
	brand: string
): Promise<Array<[...(typeof RENDERS)[number], string]>> {
	const manifest = await readManifest(brand)
	const stale: Array<[...(typeof RENDERS)[number], string]> = []
	for (const job of RENDERS) {
		const [src, out] = job
		if (!(await exists(path.join(brand, src)))) continue
		const hash = await inputHash(brand, src)
		if (!(await exists(path.join(brand, out))) || manifest[out] !== hash) stale.push([...job, hash])
	}
	return stale
}

/**
 * Render every `brand/` PNG (and favicon.ico) that is missing or whose source,
 * favicon.svg or background.png changed since it was last rendered. Returns the files
 * written, or null when `rsvg-convert` is not on PATH (after printing
 * {@link RSVG_HINT}). Nothing stale means nothing to do and no PATH lookup.
 */
export async function renderBrand(targetDir: string): Promise<string[] | null> {
	const brand = path.join(targetDir, 'brand')
	const stale = await staleRenders(brand)
	if (stale.length === 0) return []

	if (spawnSync('rsvg-convert', ['--version']).error) {
		// stderr, not stdout: --json owns stdout.
		console.error(RSVG_HINT)
		return null
	}
	// cwd = brand/ so each canvas's `href="favicon.svg"` resolves beside it.
	const rsvg = (src: string, w: number, h: number): Buffer =>
		execFileSync('rsvg-convert', ['-w', String(w), '-h', String(h), src], { cwd: brand })

	const written: string[] = []
	const manifest = await readManifest(brand)
	for (const [src, out, w, h, hash] of stale) {
		const png = out.endsWith('.ico')
			? packIco(ICO_SIZES.map((s) => [s, rsvg(src, s, s)]))
			: rsvg(src, w, h)
		await writeFile(path.join(brand, out), png)
		manifest[out] = hash
		written.push(`brand/${out}`)
	}
	await writeFile(path.join(brand, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`)
	return written
}

/**
 * brand/ file → docs-site static/img file. The card PNG exists only once rendered.
 * favicon.ico stays in brand/: browsers only request the SVG, so the site doesn't copy it.
 */
export const DOCS_ASSETS = ['favicon.svg', 'social-card.png']

/**
 * Copy the brand favicon and social card into the docs site's `static/img`
 * Copies when the destination is missing or its bytes differ from `brand/`, and is a
 * no-op without `apps/docs`, so `brand` and `init` reach the same tree in either order.
 */
export async function syncBrandToDocs(targetDir: string): Promise<string[]> {
	if (!(await exists(path.join(targetDir, 'apps', 'docs')))) return []
	const img = path.join('apps', 'docs', 'static', 'img')
	const written: string[] = []
	for (const name of DOCS_ASSETS) {
		const src = path.join(targetDir, 'brand', name)
		const dest = path.join(targetDir, img, name)
		if (!(await exists(src))) continue
		if ((await exists(dest)) && (await readFile(src)).equals(await readFile(dest))) continue
		await mkdir(path.dirname(dest), { recursive: true })
		await copyFile(src, dest)
		written.push(path.join(img, name))
	}
	return written
}

export const BANNER_START = '<!-- brand-kit:banner:start -->'
export const BANNER_END = '<!-- brand-kit:banner:end -->'
/** Markers written before the split from js-tooling; still recognised, rewritten to the new ones. */
const LEGACY_MARKERS = [
	'<!-- js-tooling:banner:start -->',
	'<!-- js-tooling:banner:end -->',
] as const

/** The README `<picture>` banner, mobile variant under 640px, as a delimited block. */
export function buildBannerBlock(
	name: string,
	light = false,
	tagline?: string,
	/** Where `brand/` lives. Default `.` (relative); npm resolves relative URLs against `repository.directory`, so monorepo packages pass an absolute raw URL. */
	base = '.'
): string {
	// First matching <source> wins, so the more specific light+mobile one comes first.
	const lightMobile = light
		? `  <source media="(max-width: 640px) and (prefers-color-scheme: light)" srcset="${base}/brand/banner-mobile-light.png">
`
		: ''
	const lightDesktop = light
		? `  <source media="(prefers-color-scheme: light)" srcset="${base}/brand/banner-light.png">
`
		: ''
	const alt = tagline ? esc(tagline) : `${esc(name)} banner`
	return `${BANNER_START}
<picture>
${lightMobile}  <source media="(max-width: 640px)" srcset="${base}/brand/banner-mobile.png">
${lightDesktop}  <img src="${base}/brand/banner.png" alt="${alt}" width="1600">
</picture>
${BANNER_END}`
}

/** True when the README carries the banner block (current or legacy markers). */
export function hasBanner(readme: string): boolean {
	return [[BANNER_START, BANNER_END], LEGACY_MARKERS].some(([open, close]) => {
		const start = readme.indexOf(open)
		return start !== -1 && readme.indexOf(close) > start
	})
}

/** The `<img alt>` inside the README's marked banner block, unescaped, or null. */
export function bannerAlt(readme: string): string | null {
	for (const [open, close] of [[BANNER_START, BANNER_END], LEGACY_MARKERS]) {
		const start = readme.indexOf(open)
		const end = readme.indexOf(close)
		if (start === -1 || end <= start) continue
		const alt = readme.slice(start, end).match(/<img\b[^>]*\balt="([^"]*)"/)?.[1]
		return alt ? unesc(alt) : null
	}
	return null
}

/**
 * Put the banner block at the top of a README. Refreshes an existing marked
 * block in place; otherwise prepends. A bare `banner.png` mention (an outputs
 * table) is not a banner. Idempotent.
 */
export function upsertBanner(readme: string, block: string): string {
	for (const [open, close] of [[BANNER_START, BANNER_END], LEGACY_MARKERS]) {
		const start = readme.indexOf(open)
		const end = readme.indexOf(close)
		if (start !== -1 && end > start) {
			return readme.slice(0, start) + block + readme.slice(end + close.length)
		}
	}
	return `${block}\n\n${readme}`
}

/** `owner/repo` from a package.json `repository` (string, shorthand or object), else null. */
function githubSlug(pkg: Pkg): string | null {
	const repo = pkg?.repository
	const url = typeof repo === 'string' ? repo : (repo as { url?: unknown } | undefined)?.url
	if (typeof url !== 'string') return null
	const m = url.match(/(?:github(?:\.com)?[:/])?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i)
	return m ? `${m[1]}/${m[2]}` : null
}

/** The repo's default branch from git, else `main`. */
function defaultBranch(dir: string): string {
	const r = spawnSync('git', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], {
		cwd: dir,
		encoding: 'utf8',
	})
	const ref = r.status === 0 ? r.stdout.trim().replace(/^origin\//, '') : ''
	return ref || 'main'
}

/** Absolute raw.githubusercontent.com URL of the repo root, for READMEs npm shows away from it. */
function rawBase(pkg: Pkg, dir: string): string | null {
	const slug = githubSlug(pkg)
	return slug ? `https://raw.githubusercontent.com/${slug}/${defaultBranch(dir)}` : null
}

/** package.json of each non-private workspace package under `packages/*`. */
async function workspacePackages(dir: string): Promise<string[]> {
	const root = path.join(dir, 'packages')
	if (!(await exists(root))) return []
	const out: string[] = []
	for (const entry of (await readdir(root, { withFileTypes: true })).filter((e) =>
		e.isDirectory()
	)) {
		try {
			const pkgDir = path.join(root, entry.name)
			const meta = JSON.parse(await read(path.join(pkgDir, 'package.json')))
			if (meta.private !== true && (await exists(path.join(pkgDir, 'README.md')))) out.push(pkgDir)
		} catch {
			// No package.json, or unreadable: not a package.
		}
	}
	return out.sort()
}

/** Add the banner block to README.md once `brand/banner.png` exists to show. */
export async function addReadmeBanner(
	targetDir: string,
	name: string,
	opts: BrandOptions = {}
): Promise<string[]> {
	const file = path.join(targetDir, 'README.md')
	if (!(await exists(file))) return []
	if (!(await exists(path.join(targetDir, 'brand', 'banner.png')))) return []
	let pkg: Pkg = null
	try {
		const pkgFile = path.join(targetDir, 'package.json')
		if (await exists(pkgFile)) {
			pkg = JSON.parse(await read(pkgFile))
		}
	} catch {
		// Ignore errors reading package.json; fall back to name-only alt.
	}
	const meta = await resolveBrandMeta(pkg, targetDir, opts)
	const light =
		(await exists(path.join(targetDir, 'brand', 'banner-light.png'))) &&
		(await exists(path.join(targetDir, 'brand', 'banner-mobile-light.png')))
	const resolved = meta.tagline === TAGLINE_PLACEHOLDER ? undefined : meta.tagline
	// An alt already in the README is kept unless --tagline or --update asks for a new one (#159).
	const keepAlt = !opts.tagline && !opts.update
	const written: string[] = []
	const put = async (rel: string, base?: string): Promise<void> => {
		const target = path.join(targetDir, rel)
		const current = await read(target)
		const existing = keepAlt ? bannerAlt(current) : null
		const tagline = existing ?? resolved
		const next = upsertBanner(current, buildBannerBlock(name, light, tagline, base))
		if (next === current) return
		await writeFile(target, next)
		written.push(rel)
	}
	const pkgRepo = (pkg?.repository ?? null) as { directory?: unknown } | string | null
	const inSubdir = typeof pkgRepo === 'object' && pkgRepo !== null && !!pkgRepo.directory
	const base = rawBase(pkg, targetDir)
	// A package with `repository.directory` is shown by npm from that subdirectory, where `./brand/` is missing.
	await put('README.md', inSubdir && base ? base : undefined)
	// Workspace packages publish their own README; the root one stays private.
	if (base) {
		for (const dir of await workspacePackages(targetDir)) {
			await put(path.join(path.relative(targetDir, dir), 'README.md'), base)
		}
	}
	return written
}
