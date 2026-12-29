/**
 * The command that opens `file` in the default app. No shell parses the path: on Windows it
 * reaches PowerShell through an environment variable, never as part of the command text.
 */
export function openCommand(
	file: string,
	platform: NodeJS.Platform = process.platform
): { cmd: string; args: string[]; env?: Record<string, string> } {
	if (platform === 'darwin') return { cmd: 'open', args: [file] }
	if (platform !== 'win32') return { cmd: 'xdg-open', args: [file] }
	return {
		cmd: 'powershell',
		args: [
			'-NoProfile',
			'-NonInteractive',
			'-Command',
			'Invoke-Item -LiteralPath $env:BRAND_KIT_OPEN',
		],
		env: { BRAND_KIT_OPEN: file },
	}
}
