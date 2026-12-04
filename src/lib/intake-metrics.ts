import { errorStatuses, processingStatuses } from '#lib/intake-status.js';
import type { OrderIntake } from '#lib/types/intake.js';

export interface IntakeMetrics {
	intakesToday: number;
	ordersToday: number;
	/** Share of finished intakes today that ended in an error status (0–1). */
	errorRate: number;
	failedToday: number;
	finishedToday: number;
	needsAttention: number;
	transferredToday: number;
}

function isSameDay(a: Date, b: Date): boolean {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

export function computeMetrics(intakes: OrderIntake[], now = new Date()): IntakeMetrics {
	const today = intakes.filter((intake) => isSameDay(new Date(intake.receivedAt), now));
	const finished = today.filter((intake) => !processingStatuses.includes(intake.status));
	const failed = finished.filter((intake) => errorStatuses.includes(intake.status));

	return {
		intakesToday: today.length,
		ordersToday: today.reduce((sum, intake) => sum + intake.orders.length, 0),
		errorRate: finished.length > 0 ? failed.length / finished.length : 0,
		failedToday: failed.length,
		finishedToday: finished.length,
		needsAttention: intakes.filter(
			(intake) => intake.status === 'review' || intake.status === 'clarification'
		).length,
		transferredToday: today.filter((intake) => intake.status === 'transferred').length
	};
}
