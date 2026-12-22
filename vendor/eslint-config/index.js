// Shared ESLint config. Each repo's eslint.config.js only re-exports this.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{
		ignores: ['**/dist/**', '**/.astro/**', '**/_site/**', '**/node_modules/**'],
	},
	js.configs.recommended,
	...tseslint.configs.strict,
	...tseslint.configs.stylistic,
	...astro.configs.recommended,
	...astro.configs['jsx-a11y-strict'],
	{
		languageOptions: {
			globals: { ...globals.browser },
		},
		rules: {
			// "No JS inside the HTML": behaviour lives in .ts files, never in attributes.
			'no-restricted-syntax': [
				'error',
				{
					selector: 'JSXAttribute[name.name=/^on[a-z]+$/]',
					message: 'Inline event handlers are not allowed. Put the code in a .ts file.',
				},
				{
					// Plain <script> tags are bundled by Astro into external .js files
					// (see astro-config); is:inline would leave the code in the HTML.
					selector: 'JSXAttribute[name.namespace.name="is"][name.name.name="inline"]',
					message: 'is:inline keeps JS in the HTML. Use a bundled <script> or a .ts file.',
				},
			],
			'astro/no-set-html-directive': 'error',
		},
	},
	{
		files: ['**/*.{js,mjs,cjs}'],
		languageOptions: {
			globals: { ...globals.node },
		},
	},
	prettier,
);
