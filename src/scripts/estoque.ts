// Entry point of the page: one script, so every view shares the same company and API client.
// stocksentry starts empty, so the page first registers the Armazém Itinga through the API.
import '@trindade/ui/scripts/tabs';
import { $ } from '@trindade/api-console/dom';
import { setup } from '../lib/company';
import { connect } from '../lib/stream';
import { explain } from '../lib/words';
import { onStreamEvent } from './alerts';
import './backstage';
import { flash, showLive } from './live';
import { loadMoves } from './move';
import './other';
import { loadProducts } from './stock';

const who = $('[data-who]');

async function start(): Promise<void> {
	try {
		const company = await setup();
		who.textContent = `${company.person}, gerente`;
		await loadProducts();
		void loadMoves();
		await connect(company.token, (name) => {
			flash(name);
			onStreamEvent(name);
		});
		showLive(true);
	} catch (error) {
		who.textContent = explain(error);
	}
}

void start();
