import type { IntakeStatus } from '#lib/types/intake.js';

export type StatusTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success';

export const intakeStatusMeta: Record<IntakeStatus, { label: string; tone: StatusTone }> = {
	new: { label: 'Neu', tone: 'neutral' },
	extracting: { label: 'In Extraktion', tone: 'info' },
	review: { label: 'Zu prüfen', tone: 'info' },
	clarification: { label: 'In Klärung', tone: 'warning' },
	extraction_failed: { label: 'Extraktionsfehler', tone: 'danger' },
	transfer_failed: { label: 'Übertragungsfehler', tone: 'danger' },
	transferred: { label: 'Übermittelt', tone: 'success' }
};

export const errorStatuses: readonly IntakeStatus[] = ['extraction_failed', 'transfer_failed'];
export const processingStatuses: readonly IntakeStatus[] = ['new', 'extracting'];
