import type { AstroUserConfig } from 'astro';
import { fontProviders } from 'astro/config';

/** Every site is served from the same GitHub Pages account. */
export const SITE_ORIGIN = 'https://trindadeeesx.github.io';

export type SiteOptions = Omit<AstroUserConfig, 'site' | 'base' | 'fonts'> & {
	/** Fonts made with googleFont(). */
	fonts?: GoogleFont[];
	/**
	 * Folder name of the app, which is also its path on GitHub Pages
	 * (`cantina-mare-alta` → trindadeeesx.github.io/cantina-mare-alta/).
	 * Leave empty for the portfolio, which lives at the root.
	 */
	slug: string;
};

/**
 * Static Astro config with the right `site` and `base` for one app.
 * CSS is inlined in the HTML (one request less); scripts always stay in
 * separate .js files, so pages never carry inline JavaScript.
 */
export function defineSite({ slug, build, vite, fonts, ...rest }: SiteOptions): AstroUserConfig {
	return {
		output: 'static',
		trailingSlash: 'ignore',
		...rest,
		site: SITE_ORIGIN,
		base: slug ? `/${slug}/` : '/',
		build: { format: 'directory', inlineStylesheets: 'always', ...build },
		vite: { ...vite, build: { assetsInlineLimit: 0, ...vite?.build } },
		// AstroUserConfig's default generics drop provider-specific font options
		// (variableAxis), so the typed list from googleFont() is widened here.
		...(fonts && { fonts: fonts as unknown as NonNullable<AstroUserConfig['fonts']> }),
	};
}

export interface GoogleFontOptions {
	name: string;
	/** CSS variable the site's tokens point to, e.g. "--font-oswald". */
	cssVariable: `--${string}`;
	weights?: [number | string, ...(number | string)[]];
	styles?: ['normal' | 'italic' | 'oblique', ...('normal' | 'italic' | 'oblique')[]];
	/** Shown until the font loads; end with a generic family (serif, sans-serif...). */
	fallbacks: string[];
	/** Extra variable axes besides weight, e.g. { opsz: [[6, 72]] } for optical size. */
	variableAxis?: Record<string, ([number, number] | number)[]>;
	/** Only these characters, for a font used in a single word (a logo, a big title). */
	glyphs?: string;
}

/**
 * A Google Font downloaded at build time and served from the site itself,
 * so the page never waits on a request to fonts.googleapis.com.
 */
export type GoogleFont = ReturnType<typeof googleFont>;

export function googleFont({ weights, styles, variableAxis, glyphs, ...font }: GoogleFontOptions) {
	return {
		provider: fontProviders.google(),
		display: 'swap' as const,
		...font,
		...(weights && { weights }),
		...(styles && { styles }),
		...((variableAxis || glyphs) && {
			options: {
				experimental: {
					...(variableAxis && { variableAxis }),
					...(glyphs && { glyphs: [glyphs] }),
				},
			},
		}),
	};
}
