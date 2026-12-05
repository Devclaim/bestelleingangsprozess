import { errorStatuses, processingStatuses } from '#lib/intake-status.js';
import type { OrderIntake } from '#lib/types/intake.js';

export type MetricsScope = 'all' | 'today';

export interface IntakeMetrics {
	intakes: number;
	orders: number;
	/** Share of finished intakes that ended in an error status (0–1). */
	errorRate: number;
	failed: number;
	finished: number;
	clarification: number;
	transferred: number;
}

function isSameDay(a: Date, b: Date): boolean {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

/** All KPIs use the same set of intakes: all of them, or only those received today. */
export function computeMetrics(
	allIntakes: OrderIntake[],
	scope: MetricsScope,
	now = new Date()
): IntakeMetrics {
	const intakes =
		scope === 'today'
			? allIntakes.filter((intake) => isSameDay(new Date(intake.receivedAt), now))
			: allIntakes;
	const finished = intakes.filter((intake) => !processingStatuses.includes(intake.status));
	const failed = finished.filter((intake) => errorStatuses.includes(intake.status));

	return {
		intakes: intakes.length,
		orders: intakes.reduce((sum, intake) => sum + intake.orders.length, 0),
		errorRate: finished.length > 0 ? failed.length / finished.length : 0,
		failed: failed.length,
		finished: finished.length,
		clarification: intakes.filter((intake) => intake.status === 'clarification').length,
		transferred: intakes.filter((intake) => intake.status === 'transferred').length
	};
}
