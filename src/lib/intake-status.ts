import type { IntakeStatus } from '#lib/types/intake.js';

export type StatusTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success';

export const intakeStatusMeta: Record<
	IntakeStatus,
	{ label: string; tone: StatusTone; description: string }
> = {
	new: { label: 'Neu', tone: 'neutral', description: 'E-Mail gespeichert, Verarbeitung startet.' },
	extracting: { label: 'In Extraktion', tone: 'info', description: 'KI liest die Bestelldaten aus.' },
	transferring: { label: 'Wird übertragen', tone: 'info', description: 'Bestellung wird an das ERP gesendet.' },
	clarification: { label: 'In Klärung', tone: 'warning', description: 'Pflichtangaben fehlen, manuelle Klärung nötig.' },
	extraction_failed: { label: 'Extraktionsfehler', tone: 'danger', description: 'Keine Bestellung erkannt oder Format nicht unterstützt.' },
	transfer_failed: { label: 'Übertragungsfehler', tone: 'danger', description: 'ERP hat die Bestellung nicht angenommen.' },
	transferred: { label: 'Übermittelt', tone: 'success', description: 'Vom ERP bestätigt, ERP-ID gespeichert.' }
};

export const errorStatuses: readonly IntakeStatus[] = ['extraction_failed', 'transfer_failed'];
export const processingStatuses: readonly IntakeStatus[] = ['new', 'extracting', 'transferring'];
