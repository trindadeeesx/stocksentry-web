// Accessible tabs (WAI-ARIA pattern): click or arrow keys switch panels.
// Works on every [role="tablist"] on the page. Import it from a component:
//   <script>import '@trindade/ui/scripts/tabs';</script>
function setupTabs(list: HTMLElement): void {
	const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

	const select = (selected: HTMLButtonElement): void => {
		for (const tab of tabs) {
			const active = tab === selected;
			tab.setAttribute('aria-selected', String(active));
			tab.tabIndex = active ? 0 : -1;
			const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
			if (panel) panel.hidden = !active;
		}
	};

	tabs.forEach((tab, index) => {
		tab.addEventListener('click', () => select(tab));
		tab.addEventListener('keydown', (event) => {
			const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
			if (!step) return;
			const next = tabs[(index + step + tabs.length) % tabs.length];
			if (!next) return;
			select(next);
			next.focus();
		});
	});
}

for (const list of document.querySelectorAll<HTMLElement>('[role="tablist"]')) {
	setupTabs(list);
}
