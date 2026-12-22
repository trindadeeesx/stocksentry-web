/**
 * Builds a WhatsApp click-to-chat URL.
 * Demo sites have no number, so the link stays on the page ("#").
 */
export function whatsappUrl(phone?: string, message?: string): string {
	if (!phone) return '#';
	const digits = phone.replace(/\D/g, '');
	const query = message ? `?text=${encodeURIComponent(message)}` : '';
	return `https://wa.me/${digits}${query}`;
}
