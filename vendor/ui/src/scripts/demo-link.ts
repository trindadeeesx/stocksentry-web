// Links that would leave the demo (WhatsApp of a made-up business, for instance) show a toast
// instead of going nowhere. The message is the value of data-demo-link.
import { toast } from './toast';

const fallback =
	'Projeto demonstrativo: num site de verdade, esse botão levaria pro destino certo.';

document.addEventListener('click', (event) => {
	const link = (event.target as Element | null)?.closest<HTMLElement>('[data-demo-link]');
	if (!link) return;
	event.preventDefault();
	toast(link.dataset['demoLink'] || fallback);
});
