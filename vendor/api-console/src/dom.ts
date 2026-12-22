// Small DOM helpers shared by the panels of every console.

export function $<T extends Element = HTMLElement>(
	selector: string,
	root: ParentNode = document,
): T {
	const element = root.querySelector<T>(selector);
	if (!element) throw new Error(`Missing ${selector}`);
	return element;
}

export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	props: Partial<Record<string, string>> = {},
	...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag);
	for (const [key, value] of Object.entries(props)) {
		if (value === undefined) continue;
		if (key === 'class') element.className = value;
		else element.setAttribute(key, value);
	}
	element.append(...children);
	return element;
}

/** A radio styled as a chip, inside its label. */
export function chip(name: string, value: string, text: string, detail?: string): HTMLLabelElement {
	const input = el('input', { type: 'radio', name, value });
	const label = el('label', { class: 'chip' }, input, el('span', {}, text));
	if (detail) label.append(el('small', {}, detail));
	return label;
}

/** Shows a message in a status line; tone "ok" or "error". */
export function say(target: HTMLElement, text: string, tone: 'ok' | 'error' = 'error'): void {
	target.textContent = text;
	target.dataset.tone = tone;
}

/** Re-runs `load` whenever the tab with this id becomes the selected one. */
export function whenShown(tabId: string, load: () => void): void {
	const tab = $(`[data-tab="${tabId}"]`);
	new MutationObserver(() => {
		if (tab.getAttribute('aria-selected') === 'true') load();
	}).observe(tab, { attributes: true, attributeFilter: ['aria-selected'] });
}

export function isShown(tabId: string): boolean {
	return $(`[data-tab="${tabId}"]`).getAttribute('aria-selected') === 'true';
}
