// Shared Stylelint config. Presets are resolved from this package so pnpm's
// strict node_modules layout does not hide them from the consuming repo.
import { fileURLToPath } from 'node:url';

const resolve = (id) => fileURLToPath(import.meta.resolve(id));

/** @type {import('stylelint').Config} */
export default {
	extends: [resolve('stylelint-config-standard'), resolve('stylelint-config-html/astro')],
	rules: {
		// Design tokens and class names are kebab-case English: --color-sea, .menu-item.
		'custom-property-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$',
		'selector-class-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$',
		// Scoped component styles make this rule flag unrelated selectors.
		'no-descending-specificity': null,
		// Astro scoped styles reach into child components with :global().
		'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
		// Google Fonts names keep their capitals ("Lora", "Oswald").
		'value-keyword-case': [
			'lower',
			{ camelCaseSvgKeywords: true, ignoreProperties: ['font-family', '/^--font/'] },
		],
	},
};
