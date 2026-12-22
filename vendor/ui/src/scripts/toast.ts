// Toast notices: a short message at the bottom of the screen that leaves on its own after a few
// seconds, stacked when several come at once. Screen readers hear it through a polite live region.
//   import { toast } from '@trindade/ui/scripts/toast';
//   toast('Recebido!');
import './toast.css';

const DURATION = 3200;
let region: HTMLElement | null = null;

function getRegion(): HTMLElement {
	if (region?.isConnected) return region;
	region = document.createElement('div');
	region.className = 'toasts';
	region.setAttribute('role', 'status');
	region.setAttribute('aria-live', 'polite');
	document.body.append(region);
	return region;
}

export function toast(message: string, duration = DURATION): void {
	const item = document.createElement('p');
	item.className = 'toast';
	item.textContent = message;
	getRegion().append(item);
	window.setTimeout(() => {
		item.classList.add('is-leaving');
		const remove = (): void => item.remove();
		item.addEventListener('transitionend', remove, { once: true });
		window.setTimeout(remove, 400);
	}, duration);
}
