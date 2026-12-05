// Reads intakes for the dashboard with the user's client (RLS applies).
import type { IntakeStatus, OrderIntake, OrderSource } from '#lib/types/intake.js';
import type { SupabaseClient } from '@supabase/supabase-js';

// Row shapes as returned by the select below (no generated DB types yet).
interface IntakeRow {
	id: string;
	message_id: string;
	sender: string;
	recipient: string;
	subject: string;
	body: string | null;
	received_at: string;
	status: IntakeStatus;
	error_reason: string | null;
	attachments: { file_name: string; content_type: string; size: number }[];
	orders: {
		id: string;
		source: OrderSource;
		customer_name: string | null;
		order_number: string | null;
		order_date: string | null;
		delivery_address: string | null;
		erp_id: string | null;
		attachment: { file_name: string } | null;
		order_items: { item_number: string | null; description: string | null; quantity: number | null }[];
	}[];
	status_history: {
		status_before: IntakeStatus | null;
		status_after: IntakeStatus;
		reason: string | null;
		changed_by: string | null;
		created_at: string;
	}[];
}

// Explicit FK hints: orders references both order_intakes and attachments.
const INTAKE_SELECT = `
	id, message_id, sender, recipient, subject, body, received_at, status, error_reason,
	attachments!attachments_intake_id_fkey ( file_name, content_type, size ),
	orders!orders_intake_id_fkey (
		id, source, customer_name, order_number, order_date, delivery_address, erp_id,
		attachment:attachments!orders_attachment_id_fkey ( file_name ),
		order_items ( item_number, description, quantity )
	),
	status_history ( status_before, status_after, reason, changed_by, created_at )
`;

function toIntake(row: IntakeRow): OrderIntake {
	return {
		id: row.id,
		messageId: row.message_id,
		sender: row.sender,
		recipient: row.recipient,
		subject: row.subject,
		body: row.body ?? '',
		receivedAt: row.received_at,
		status: row.status,
		errorReason: row.error_reason,
		attachments: row.attachments.map((a) => ({
			fileName: a.file_name,
			contentType: a.content_type,
			size: Number(a.size)
		})),
		orders: row.orders.map((o) => ({
			id: o.id,
			source: o.source,
			attachmentFileName: o.attachment?.file_name ?? null,
			customerName: o.customer_name,
			orderNumber: o.order_number,
			orderDate: o.order_date,
			deliveryAddress: o.delivery_address,
			erpId: o.erp_id,
			items: o.order_items.map((i) => ({
				itemNumber: i.item_number,
				description: i.description,
				quantity: i.quantity === null ? null : Number(i.quantity)
			}))
		})),
		history: [...row.status_history]
			.sort((a, b) => a.created_at.localeCompare(b.created_at))
			.map((h) => ({
				statusBefore: h.status_before,
				statusAfter: h.status_after,
				reason: h.reason,
				// changed_by is a user id; resolving it to an email needs auth admin access.
				changedBy: h.changed_by ? 'Mitarbeiter' : null,
				createdAt: h.created_at
			}))
	};
}

export async function listIntakes(supabase: SupabaseClient, limit = 200): Promise<OrderIntake[]> {
	const { data, error } = await supabase
		.from('order_intakes')
		.select(INTAKE_SELECT)
		.order('received_at', { ascending: false })
		// Same receipt time (e.g. old test emails): newest stored first.
		.order('accepted_at', { ascending: false })
		.limit(limit);

	if (error) throw new Error(`Loading intakes failed: ${error.message}`);
	return (data as unknown as IntakeRow[]).map(toIntake);
}

export async function getIntake(supabase: SupabaseClient, id: string): Promise<OrderIntake | null> {
	const { data, error } = await supabase
		.from('order_intakes')
		.select(INTAKE_SELECT)
		.eq('id', id)
		.maybeSingle();

	if (error) throw new Error(`Loading intake failed: ${error.message}`);
	return data ? toIntake(data as unknown as IntakeRow) : null;
}
