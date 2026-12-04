import type { SidebarsConfig } from '@docusaurus/plugin-content-docs'

// Top-level categories render as uppercase section labels (`jt-sidebar-section`,
// from shared-docs' theme.css).
const sidebars: SidebarsConfig = {
	docs: [
		{
			type: 'category',
			label: 'Start here',
			className: 'jt-sidebar-section',
			collapsible: false,
			collapsed: false,
			items: ['intro', 'outputs', 'configuration'],
		},
		{
			type: 'category',
			label: 'Reference',
			className: 'jt-sidebar-section',
			collapsible: false,
			collapsed: false,
			items: ['cli', 'ai-artwork', 'examples'],
		},
		{
			type: 'category',
			label: 'Project',
			className: 'jt-sidebar-section',
			collapsible: false,
			collapsed: false,
			items: ['changelog'],
		},
	],
}

export default sidebars
