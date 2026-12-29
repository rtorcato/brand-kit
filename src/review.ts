/**
 * `brand/review.html`: one self-contained page that shows every generated image on light
 * and dark, lets the user mark each one, and builds a single instruction to paste to an
 * agent. The page never changes files itself.
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { RENDERS, SOCIAL, staleRenders, type BrandMeta } from './brand.js'
import { exists } from './fs.js'
import { REVIEW_CSS, REVIEW_JS } from './review-page.js'

export const REVIEW_FILE = 'review.html'

export type CardKind = 'favicon' | 'app' | 'banner' | 'image' | 'avatar' | 'youtube'

export interface ReviewCard {
	/** Primary file name, e.g. `banner.png`. Verdicts are stored under it. */
	id: string
	name: string
	kind: CardKind
	/** Which suggestion chips to offer. */
	hint: 'icon' | 'banner' | 'preview'
	use: string
	/** File names shown as chips and linked with Open. */
	files: string[]
	/** SVG sources an agent edits, relative to `brand/`. */
	sources: string[]
	/** The image drawn in both panes (the dark variant for banners). */
	img: string | null
	/** The light-theme variant, when one exists. */
	light: string | null
	expected: [number, number]
	actual: [number, number] | null
	stale: boolean
	missing: boolean
	/** Short hash of the image bytes; a changed image resets its verdict. */
	rev: string
	/** favicon: PNG frames from favicon.ico as data URIs, by size. */
	frames?: Record<string, string>
	/** youtube: safe area `[x, y, w, h]` in image pixels. */
	safe?: [number, number, number, number]
}

export interface ReviewGroup {
	title: string
	cards: ReviewCard[]
	/** Shown instead of cards when the group isn't generated. */
	empty?: string
}

export interface ReviewModel {
	generated: string
	count: number
	stale: number
	groups: ReviewGroup[]
	set: {
		accent: string
		tagline: string
		light: boolean
		social: boolean
	}
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** Pixel size from a PNG's IHDR, or null when the bytes aren't a PNG. */
export function pngSize(buf: Buffer): [number, number] | null {
	if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) return null
	return [buf.readUInt32BE(16), buf.readUInt32BE(20)]
}

/** PNG frames of an ICO as `[size, png]`; frames that aren't PNG are skipped. */
export function icoFrames(buf: Buffer): Array<[number, Buffer]> {
	if (buf.length < 6 || buf.readUInt16LE(2) !== 1) return []
	const frames: Array<[number, Buffer]> = []
	for (let i = 0; i < buf.readUInt16LE(4); i++) {
		const e = 6 + 16 * i
		if (e + 16 > buf.length) break
		const size = buf.readUInt8(e) || 256
		const len = buf.readUInt32LE(e + 8)
		const at = buf.readUInt32LE(e + 12)
		const png = buf.subarray(at, at + len)
		if (pngSize(png)) frames.push([size, png])
	}
	return frames
}

const rev = (buf: Buffer | null): string =>
	buf ? createHash('sha256').update(buf).digest('hex').slice(0, 10) : ''

async function bytes(file: string): Promise<Buffer | null> {
	return (await exists(file)) ? readFile(file) : null
}

/** Group, card and chip data for the page. Reads `brand/`; writes nothing. */
export async function buildReviewModel(
	dir: string,
	meta: Pick<BrandMeta, 'accent' | 'tagline'>
): Promise<ReviewModel> {
	const brand = path.join(dir, 'brand')
	const at = (f: string): string => path.join(brand, f)
	const stale = new Set(
		(await staleRenders(brand)).map(([, out]) => out).filter((out) => out !== 'favicon.ico')
	)
	// favicon.ico shares its hash input with the 512 PNG; ask separately so a missing .ico isn't "stale".
	const sizeOf = (stem: string): [number, number] => {
		const job = RENDERS.find(([, out]) => out === stem)
		return job ? [job[2], job[3]] : [0, 0]
	}

	/** One card from its PNG; null when neither PNG nor SVG source exists. */
	async function card(
		file: string,
		src: string,
		o: Partial<ReviewCard> & { name: string; kind: CardKind; use: string; lightFile?: string }
	): Promise<ReviewCard | null> {
		const buf = await bytes(at(file))
		if (!buf && !(await exists(at(src)))) return null
		const lightBuf = o.lightFile ? await bytes(at(o.lightFile)) : null
		const sources = [src]
		if (lightBuf && o.lightFile) sources.push(o.lightFile.replace(/\.png$/, '.svg'))
		const actual = buf ? pngSize(buf) : null
		return {
			id: file,
			hint: 'preview',
			files: lightBuf && o.lightFile ? [file, o.lightFile] : [file],
			sources,
			img: buf ? file : null,
			light: lightBuf ? (o.lightFile ?? null) : null,
			expected: sizeOf(file),
			actual,
			stale: (stale.has(file) && !!buf) || (!!o.lightFile && !!lightBuf && stale.has(o.lightFile)),
			missing: !buf,
			rev: rev(buf) + rev(lightBuf),
			...o,
		}
	}

	const cards = async (list: Array<Promise<ReviewCard | null>>): Promise<ReviewCard[]> =>
		(await Promise.all(list)).filter((c): c is ReviewCard => c !== null)

	// Favicon: the .ico's real frames, for the tab mock at true size.
	const icoBuf = await bytes(at('favicon.ico'))
	const frames: Record<string, string> = {}
	let icoMax: [number, number] | null = null
	for (const [size, png] of icoFrames(icoBuf ?? Buffer.alloc(0))) {
		frames[String(size)] = `data:image/png;base64,${png.toString('base64')}`
		if (!icoMax || size > icoMax[0]) icoMax = [size, size]
	}
	const favSvg = (await exists(at('favicon.svg'))) ? 'favicon.svg' : null
	const favicon: ReviewCard | null =
		icoBuf || favSvg
			? {
					id: 'favicon.ico',
					name: 'Favicon',
					kind: 'favicon',
					hint: 'icon',
					use: 'Browser tab',
					files: ['favicon.ico'],
					sources: ['favicon.svg'],
					img: icoBuf ? 'favicon.ico' : null,
					light: null,
					expected: [32, 32],
					actual: icoMax,
					stale: false,
					missing: !icoBuf,
					rev: rev(icoBuf),
					frames,
				}
			: null

	const icons = [
		favicon,
		...(await cards([
			card('favicon-512.png', 'favicon.svg', {
				name: 'App icon',
				kind: 'app',
				hint: 'icon',
				use: 'Home screen and PWA icon',
			}),
		])),
	].filter((c): c is ReviewCard => c !== null)

	// A stale favicon.ico is stale for the same reason the 512 PNG is.
	if (favicon && stale.has('favicon-512.png') && icoBuf) favicon.stale = true

	const banners = await cards([
		card('banner.png', 'banner.svg', {
			name: 'Banner',
			kind: 'banner',
			hint: 'banner',
			use: 'README banner',
			lightFile: 'banner-light.png',
		}),
		card('banner-mobile.png', 'banner-mobile.svg', {
			name: 'Mobile banner',
			kind: 'banner',
			hint: 'banner',
			use: 'README banner under 640px',
			lightFile: 'banner-mobile-light.png',
		}),
	])

	const preview = await cards([
		card('social-card.png', 'social-card.svg', {
			name: 'Social card',
			kind: 'image',
			hint: 'preview',
			use: 'og:image · GitHub social preview',
		}),
	])

	const USES: Record<string, string> = {
		avatar: 'Profile picture; survives a circular crop',
		'instagram-post': 'Instagram feed post',
		story: 'Instagram, TikTok and Facebook stories',
		'x-header': 'X profile header',
		'linkedin-banner': 'LinkedIn background',
		'youtube-banner': 'YouTube channel art',
		'facebook-cover': 'Facebook cover',
	}
	const NAMES: Record<string, string> = {
		avatar: 'Avatar',
		'instagram-post': 'Instagram post',
		story: 'Story',
		'x-header': 'X header',
		'linkedin-banner': 'LinkedIn banner',
		'youtube-banner': 'YouTube banner',
		'facebook-cover': 'Facebook cover',
	}
	const youtube = SOCIAL.find(([stem]) => stem === 'youtube-banner')
	const socialCards = await cards(
		SOCIAL.map(([stem]) =>
			card(`${stem}.png`, `${stem}.svg`, {
				name: NAMES[stem] ?? stem,
				kind: stem === 'avatar' ? 'avatar' : stem === 'youtube-banner' ? 'youtube' : 'image',
				hint: 'preview',
				use: USES[stem] ?? stem,
				...(stem === 'youtube-banner' && youtube ? { safe: [507, 508, 1546, 423] } : {}),
			})
		)
	)

	const groups: ReviewGroup[] = [
		{ title: 'Icons', cards: icons },
		{ title: 'README banners', cards: banners },
		{ title: 'Link preview', cards: preview },
		{
			title: 'Social images',
			cards: socialCards,
			...(socialCards.length ? {} : { empty: 'Not generated · run with --social' }),
		},
	].filter((g) => g.cards.length > 0 || g.empty)

	const all = groups.flatMap((g) => g.cards)
	return {
		generated: new Date().toISOString(),
		count: all.filter((c) => !c.missing).length,
		stale: all.filter((c) => c.stale).length,
		groups,
		set: {
			accent: meta.accent,
			tagline: meta.tagline,
			light: banners.some((c) => c.light !== null),
			social: socialCards.length > 0,
		},
	}
}

export interface InstructionItem {
	name: string
	/** Files the user saw, e.g. `banner.png`. */
	files: string[]
	/** SVG sources to edit, relative to `brand/`. */
	sources: string[]
	note: string
	/** Notes the page added itself: a stale render, a wrong size. */
	auto: string[]
}

export interface InstructionInput {
	items: InstructionItem[]
	/** Set-wide CLI flags that changed, e.g. `--accent "#a3e635"`. */
	flags: string[]
	/** Every card is "Looks good" and no set-wide choice changed. */
	approved: boolean
	/** PNGs that are out of date with their source. */
	stale: string[]
}

/**
 * The instruction the page copies. It is stringified into the page, so it must stay
 * self-contained: no imports, no outer helpers.
 */
export function buildInstruction(s: InstructionInput): string {
	const cli = 'npx @rtorcato/brand-kit'
	if (s.approved) {
		const render = s.stale.length
			? ` These PNGs are out of date with their sources (${s.stale.join(', ')}), so run \`${cli} render\` first.`
			: ''
		return `I reviewed brand/review.html and every image looks good.${render} Then commit brand/ as is.`
	}
	if (s.items.length === 0 && s.flags.length === 0) return ''
	const steps: string[] = []
	if (s.flags.length) {
		const run = `${cli} ${s.flags.join(' ')} --update`
		// A tagline may hold backticks, so the code span needs a longer run of them.
		const fence = '`'.repeat(1 + Math.max(0, ...(run.match(/`+/g) ?? []).map((m) => m.length)))
		steps.push(
			`Run ${fence}${run}${fence} first. \`--update\` rewrites the generated SVGs, so it must run before any hand edit.`
		)
	}
	if (s.items.length) {
		const bySource = new Map<string, string[]>()
		for (const item of s.items) {
			const notes = [item.note.trim(), ...item.auto].filter((n) => n)
			const text = `${item.name} (${item.files.join(', ')}): ${notes.length ? notes.join('; ') : 'no note, use your judgement'}`
			for (const src of item.sources) bySource.set(src, [...(bySource.get(src) ?? []), text])
		}
		const lines = [...bySource].map(([src, notes]) => `   - brand/${src}: ${notes.join(' | ')}`)
		const favicon = bySource.has('favicon.svg')
			? `\n   \`--update\` never touches favicon.svg, so edit it by hand.`
			: ''
		steps.push(`Edit these SVGs in brand/. Never edit the PNGs.\n${lines.join('\n')}${favicon}`)
	}
	steps.push(
		`Run \`${cli} render\`, then \`${cli} doctor\`, then \`${cli} review\`. Report what doctor says, and wait for my next review before committing.`
	)
	return `Update the brand images in brand/ from my review of brand/review.html.\n\n${steps.map((t, i) => `${i + 1}. ${t}`).join('\n')}`
}

const json = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c')

/** The full page. Inline CSS and JS, no network, relative image paths. */
export function reviewHtml(model: ReviewModel, version = ''): string {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="brand-kit ${version}">
<title>brand-kit / review</title>
<style>
${REVIEW_CSS}
</style>
</head>
<body>
<div id="app"></div>
<script>
var REVIEW = ${json(model)};
var buildInstruction = ${buildInstruction.toString()};
${REVIEW_JS}
</script>
</body>
</html>
`
}

/** The page with its timestamp blanked, so a rebuild with nothing new compares equal. */
const normalise = (html: string): string => html.replace(/"generated":"[^"]*"/, '"generated":""')

/**
 * Write `brand/review.html` when it would differ from what's there (the timestamp alone
 * doesn't count) or `force` is set. Returns the path written, or null when nothing changed or `brand/` has
 * nothing to review yet.
 */
export async function writeReview(
	dir: string,
	meta: Pick<BrandMeta, 'accent' | 'tagline'>,
	version = '',
	force = false
): Promise<string | null> {
	const model = await buildReviewModel(dir, meta)
	if (model.groups.every((g) => g.cards.length === 0)) return null
	const html = reviewHtml(model, version)
	const file = path.join(dir, 'brand', REVIEW_FILE)
	if (!force && (await exists(file)) && normalise(await readFile(file, 'utf8')) === normalise(html))
		return null
	await writeFile(file, html)
	return `brand/${REVIEW_FILE}`
}
