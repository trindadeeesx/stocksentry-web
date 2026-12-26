/**
 * The visitor's cookie choice, shared by every site on this domain. Anything non-essential
 * (metrics, ads, third-party embeds) must only be loaded from inside onAccept().
 */
export type Choice = 'accepted' | 'refused';

const key = 'trindade-consent';
const changed = 'consent-change';

export function getChoice(): Choice | null {
	try {
		const value = localStorage.getItem(key);
		return value === 'accepted' || value === 'refused' ? value : null;
	} catch {
		return null;
	}
}

export function setChoice(choice: Choice) {
	try {
		localStorage.setItem(key, choice);
	} catch {
		// Storage blocked: the choice only lasts for this page.
	}
	window.dispatchEvent(new CustomEvent<Choice>(changed, { detail: choice }));
}

/** Runs once, now or as soon as the visitor accepts. */
export function onAccept(load: () => void) {
	if (getChoice() === 'accepted') {
		load();
		return;
	}
	const listen = (event: Event) => {
		if ((event as CustomEvent<Choice>).detail !== 'accepted') return;
		window.removeEventListener(changed, listen);
		load();
	};
	window.addEventListener(changed, listen);
}
