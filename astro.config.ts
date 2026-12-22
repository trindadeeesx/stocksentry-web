import { defineSite, googleFont } from '@trindade/astro-config';

// Front-end for stocksentry (github.com/trindadeeesx/stocksentry), served at /estoque/.
export default defineSite({
	slug: 'estoque',
	fonts: [
		googleFont({
			name: 'Barlow Condensed',
			cssVariable: '--font-barlow-condensed',
			weights: [600, 700],
			fallbacks: ['Arial Narrow', 'sans-serif'],
		}),
		googleFont({
			name: 'Barlow',
			cssVariable: '--font-barlow',
			weights: [400, 500, 600],
			fallbacks: ['system-ui', 'sans-serif'],
		}),
	],
});
