// Shared Prettier config. Indentation comes from .editorconfig (tabs).
import * as astroPlugin from 'prettier-plugin-astro';

/** @type {import('prettier').Config} */
export default {
	plugins: [astroPlugin],
	printWidth: 100,
	singleQuote: true,
	overrides: [
		{ files: '*.astro', options: { parser: 'astro' } },
		{ files: ['*.yml', '*.yaml', '*.md'], options: { useTabs: false, tabWidth: 2 } },
	],
};
