import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openCommand } from '../dist/open.js'

test('the Windows opener never puts the path on a command line', () => {
	const file = 'C:\\R&D %PATH% ^ | $(calc) `n [1]\\brand\\review.html'
	const { cmd, args, env } = openCommand(file, 'win32')
	assert.equal(cmd, 'powershell')
	assert.equal(args.at(-1), 'Invoke-Item -LiteralPath $env:BRAND_KIT_OPEN')
	assert.ok(!args.some((a) => a.includes(file)))
	assert.deepEqual(env, { BRAND_KIT_OPEN: file })
})

test('macOS and Linux pass the path as one argument', () => {
	assert.deepEqual(openCommand('/a b/review.html', 'darwin'), {
		cmd: 'open',
		args: ['/a b/review.html'],
	})
	assert.deepEqual(openCommand('/a b/review.html', 'linux'), {
		cmd: 'xdg-open',
		args: ['/a b/review.html'],
	})
})
