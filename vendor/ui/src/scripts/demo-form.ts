// Demo forms send nothing: on submit they clear the fields and show a toast saying so. The
// message is the value of data-demo-form, or a default one. Import this from a component:
//   <form data-demo-form="Recebido! ...">  <script>import '@trindade/ui/scripts/demo-form';</script>
import { toast } from './toast';

const fallback = 'Recebido! Este site é demonstrativo, então nada foi enviado de verdade.';

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-demo-form]')) {
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		form.reset();
		toast(form.dataset['demoForm'] || fallback);
	});
}
