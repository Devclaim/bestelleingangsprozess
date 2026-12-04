const timeFormat = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
const dateTimeFormat = new Intl.DateTimeFormat('de-DE', {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit'
});
const dateFormat = new Intl.DateTimeFormat('de-DE', {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric'
});
const percentFormat = new Intl.NumberFormat('de-DE', {
	style: 'percent',
	maximumFractionDigits: 1
});

export function formatDateTime(iso: string): string {
	return dateTimeFormat.format(new Date(iso));
}

export function formatDate(iso: string): string {
	return dateFormat.format(new Date(iso));
}

/** Time only for today, otherwise date and time. */
export function formatReceived(iso: string, now = new Date()): string {
	const date = new Date(iso);
	const sameDay = date.toDateString() === now.toDateString();
	return sameDay ? `Heute, ${timeFormat.format(date)}` : dateTimeFormat.format(date);
}

export function formatPercent(value: number): string {
	return percentFormat.format(value);
}

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}
