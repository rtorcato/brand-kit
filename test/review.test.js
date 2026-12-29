// brand/review.html: group detection, chips, and the instruction the page builds.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildInstruction, buildReviewModel, icoFrames, pngSize } from '../dist/review.js'
import { REVIEW_JS } from '../dist/review-page.js'

const cli = new URL('../dist/cli.js', import.meta.url).pathname
const run = (dir, ...args) => spawnSync('node', [cli, ...args, '--dir', dir], { encoding: 'utf8' })
const META = { accent: '#a3e635', tagline: 'Tagline' }

/** A PNG header with the right IHDR size, enough for pngSize. */
function png(w, h) {
	const b = Buffer.alloc(33)
	Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b)
	b.writeUInt32BE(13, 8)
	b.write('IHDR', 12)
	b.writeUInt32BE(w, 16)
	b.writeUInt32BE(h, 20)
	return b
}
function brandDir(files) {
	const dir = mkdtempSync(join(tmpdir(), 'brand-kit-review-'))
	mkdirSync(join(dir, 'brand'))
	for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, 'brand', name), body)
	return dir
}
const titles = (m) => m.groups.map((g) => g.title)
const cardNamed = (m, name) => m.groups.flatMap((g) => g.cards).find((c) => c.name === name)

test('pngSize reads the IHDR and rejects other bytes', () => {
	assert.deepEqual(pngSize(png(1280, 320)), [1280, 320])
	assert.equal(pngSize(Buffer.from('nope')), null)
})

test('icoFrames returns the PNG frames of an ICO', () => {
	const frame = png(16, 16)
	const head = Buffer.alloc(22)
	head.writeUInt16LE(1, 2)
	head.writeUInt16LE(1, 4)
	head.writeUInt8(16, 6)
	head.writeUInt8(16, 7)
	head.writeUInt32LE(frame.length, 14)
	head.writeUInt32LE(22, 18)
	const frames = icoFrames(Buffer.concat([head, frame]))
	assert.equal(frames.length, 1)
	assert.equal(frames[0][0], 16)
})

test('groups follow outputs.md order and skip empty ones', async () => {
	const dir = brandDir({
		'favicon.svg': '<svg/>',
		'banner.svg': '<svg/>',
		'banner.png': png(1280, 320),
		'social-card.png': png(1280, 640),
		'favicon-512.png': png(512, 512),
	})
	const m = await buildReviewModel(dir, META)
	assert.deepEqual(titles(m), ['Icons', 'README banners', 'Link preview', 'Social images'])
	assert.deepEqual(
		m.groups[1].cards.map((c) => c.name),
		['Banner']
	)
})

test('without --social the group shows one dashed line, not cards', async () => {
	const dir = brandDir({ 'favicon.svg': '<svg/>', 'banner.png': png(1280, 320) })
	const m = await buildReviewModel(dir, META)
	const social = m.groups.find((g) => g.title === 'Social images')
	assert.equal(social.cards.length, 0)
	assert.equal(social.empty, 'Not generated · run with --social')
	assert.equal(m.set.social, false)
})

test('a banner with a light file shows it in the light pane; without one it stays null', async () => {
	const dir = brandDir({ 'banner.png': png(1280, 320), 'banner-light.png': png(1280, 320) })
	const m = await buildReviewModel(dir, META)
	const banner = cardNamed(m, 'Banner')
	assert.equal(banner.light, 'banner-light.png')
	assert.deepEqual(banner.sources, ['banner.svg', 'banner-light.svg'])
	assert.equal(m.set.light, true)
	assert.equal(
		cardNamed(await buildReviewModel(brandDir({ 'banner.png': png(1280, 320) }), META), 'Banner')
			.light,
		null
	)
})

test('a wrong-size PNG is flagged with both sizes', async () => {
	const dir = brandDir({ 'banner.png': png(1000, 300) })
	const banner = cardNamed(await buildReviewModel(dir, META), 'Banner')
	assert.deepEqual(banner.actual, [1000, 300])
	assert.deepEqual(banner.expected, [1280, 320])
})

test('a PNG whose source changed is stale; a fresh render is not', async () => {
	const dir = brandDir({ 'banner.svg': '<svg>a</svg>', 'banner.png': png(1280, 320) })
	// No manifest entry means stale (see staleRenders).
	assert.equal(cardNamed(await buildReviewModel(dir, META), 'Banner').stale, true)
})

test('init and render write brand/review.html, and a second run leaves it alone', () => {
	const dir = mkdtempSync(join(tmpdir(), 'brand-kit-review-'))
	writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: '@rtorcato/some-lib' }))
	const first = JSON.parse(run(dir, 'init', '--json').stdout)
	const html = join(dir, 'brand/review.html')
	assert.ok(first.written.includes('brand/review.html'))
	const text = readFileSync(html, 'utf8')
	assert.match(text, /<title>brand-kit \/ review<\/title>/)
	// No network: nothing in the page loads a remote resource.
	assert.doesNotMatch(text, /(?:src|href)="https?:/)
	const again = JSON.parse(run(dir, 'render', '--json').stdout)
	assert.ok(!again.written.includes('brand/review.html'))
})

test('review rebuilds the page and --no-open does not open it', () => {
	const dir = mkdtempSync(join(tmpdir(), 'brand-kit-review-'))
	writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: '@rtorcato/some-lib' }))
	run(dir)
	const r = JSON.parse(run(dir, 'review', '--no-open', '--json').stdout)
	assert.equal(r.ok, true)
	assert.deepEqual(r.written, ['brand/review.html'])
	const empty = mkdtempSync(join(tmpdir(), 'brand-kit-review-'))
	assert.equal(run(empty, 'review', '--no-open', '--json').status, 1)
})

const item = (over = {}) => ({
	name: 'Banner',
	files: ['banner.png'],
	sources: ['banner.svg'],
	note: 'logo bigger',
	auto: [],
	...over,
})

test('the instruction lists each change, then render, doctor and review', () => {
	const text = buildInstruction({ items: [item()], flags: [], approved: false, stale: [] })
	assert.match(text, /brand\/banner\.svg: Banner \(banner\.png\): logo bigger/)
	assert.match(text, /Never edit the PNGs/)
	assert.match(text.split('\n').at(-1), /render.*doctor.*review.*wait for my next review/)
	assert.doesNotMatch(text, /--update/)
})

test('set-wide flags run first, with --update', () => {
	const text = buildInstruction({
		items: [item()],
		flags: ['--accent "#e879f9"', '--light'],
		approved: false,
		stale: [],
	})
	assert.match(text, /1\. Run `npx @rtorcato\/brand-kit --accent "#e879f9" --light --update` first/)
	assert.match(text, /2\. Edit these SVGs/)
	assert.match(text, /3\. Run `npx @rtorcato\/brand-kit render`/)
})

test('a favicon change reminds that --update never touches favicon.svg', () => {
	const text = buildInstruction({
		items: [item({ name: 'Favicon', files: ['favicon.ico'], sources: ['favicon.svg'] })],
		flags: [],
		approved: false,
		stale: [],
	})
	assert.match(text, /never touches favicon\.svg/)
})

test('stale and wrong-size notes are carried into the instruction', () => {
	const text = buildInstruction({
		items: [item({ note: '', auto: ['the PNG is out of date with its SVG source'] })],
		flags: [],
		approved: false,
		stale: [],
	})
	assert.match(text, /out of date with its SVG source/)
})

test('when every card is Looks good the instruction is an approval', () => {
	const ok = buildInstruction({ items: [], flags: [], approved: true, stale: [] })
	assert.match(ok, /every image looks good.*commit brand\/ as is/)
	assert.doesNotMatch(ok, /render/)
	const stale = buildInstruction({ items: [], flags: [], approved: true, stale: ['banner.png'] })
	assert.match(stale, /banner\.png.*run `npx @rtorcato\/brand-kit render` first/)
	assert.equal(buildInstruction({ items: [], flags: [], approved: false, stale: [] }), '')
})

/** The page's own `flags()`, run with a typed tagline. */
function taglineFlag(tagline) {
	const src = REVIEW_JS.slice(
		REVIEW_JS.indexOf('function shq('),
		REVIEW_JS.indexOf('function instruction(')
	)
	const set = { accentMode: 'keep', taglineMode: 'new', tagline }
	return new Function('SET', 'D', `${src}return flags()`)(set, {
		set: { light: true, social: true },
	})[0]
}

test('the copied --tagline reaches the shell literally', {
	skip: process.platform === 'win32',
}, () => {
	for (const tagline of [
		"it's here",
		'$(echo no) `echo no` $HOME \\ "q" ! ; & | > x',
		"'; echo no; '",
	]) {
		const flag = taglineFlag(tagline)
		const r = spawnSync('sh', ['-c', `printf '%s\\n' ${flag}`], { encoding: 'utf8' })
		assert.equal(r.stdout, `--tagline\n${tagline}\n`)
	}
})

test('a backtick in a flag does not end the code span early', () => {
	const flag = "--tagline 'The `npx` CLI'"
	const text = buildInstruction({ items: [], flags: [flag], approved: false, stale: [] })
	assert.ok(text.includes(`Run \`\`npx @rtorcato/brand-kit ${flag} --update\`\` first.`))
})
