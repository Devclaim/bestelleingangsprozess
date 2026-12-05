// Automatic processing of a stored intake: extraction → save orders → required-field check → ERP.
import { extractOrders } from '#lib/server/extraction/extraction-client.js';
import { findMissingFields } from '#lib/server/intake/order-validation.js';
import { transferOrders } from '#lib/server/erp/erp-client.js';
import type { ExtractedOrder } from '#lib/types/extraction.js';
import type { IncomingEmailRequest, IntakeStatus } from '#lib/types/intake.js';
import type { SupabaseClient } from '@supabase/supabase-js';

async function setStatus(
	supabase: SupabaseClient,
	intakeId: string,
	before: IntakeStatus,
	after: IntakeStatus,
	reason: string | null = null
) {
	const { error } = await supabase
		.from('order_intakes')
		.update({ status: after, error_reason: reason })
		.eq('id', intakeId);
	if (error) throw new Error(`Status update failed: ${error.message}`);

	await supabase
		.from('status_history')
		.insert({ intake_id: intakeId, status_before: before, status_after: after, reason });
}

async function saveOrders(supabase: SupabaseClient, intakeId: string, orders: ExtractedOrder[]) {
	const { data: attachments, error: attachmentError } = await supabase
		.from('attachments')
		.select('id, file_name')
		.eq('intake_id', intakeId);
	if (attachmentError) throw new Error(attachmentError.message);

	const attachmentIds = new Map<string, string>(
		(attachments ?? []).map((a): [string, string] => [a.file_name, a.id])
	);

	for (const order of orders) {
		const attachmentId = order.attachmentFileName
			? (attachmentIds.get(order.attachmentFileName) ?? null)
			: null;

		const { data: saved, error } = await supabase
			.from('orders')
			.insert({
				intake_id: intakeId,
				// An order from an unknown file is treated as coming from the email body.
				source: attachmentId ? 'attachment' : 'email_body',
				attachment_id: attachmentId,
				customer_name: order.customerName,
				order_number: order.orderNumber,
				order_date: order.orderDate,
				delivery_address: order.deliveryAddress,
				extraction_raw: order
			})
			.select('id')
			.single();
		if (error) throw new Error(`Saving order failed: ${error.message}`);

		if (order.items.length > 0) {
			const { error: itemError } = await supabase.from('order_items').insert(
				order.items.map((item) => ({
					order_id: saved.id,
					item_number: item.itemNumber,
					description: item.description,
					quantity: item.quantity
				}))
			);
			if (itemError) throw new Error(`Saving order items failed: ${itemError.message}`);
		}
	}
}

/** Sends all orders of the intake to the ERP and stores the returned ERP IDs. */
async function transferToErp(supabase: SupabaseClient, intakeId: string) {
	await setStatus(supabase, intakeId, 'extracting', 'transferring');

	const { data: orders, error } = await supabase
		.from('orders')
		.select('id, customer_name, order_number, order_date, delivery_address, order_items(item_number, description, quantity)')
		.eq('intake_id', intakeId);
	if (error) throw new Error(`Loading orders failed: ${error.message}`);

	const result = await transferOrders({
		intakeId,
		orders: (orders ?? []).map((order) => ({
			orderId: order.id,
			customerName: order.customer_name,
			orderNumber: order.order_number,
			orderDate: order.order_date,
			deliveryAddress: order.delivery_address,
			items: order.order_items.map((item) => ({
				itemNumber: item.item_number,
				description: item.description,
				quantity: item.quantity
			}))
		}))
	});

	if (!result.ok) {
		await setStatus(supabase, intakeId, 'transferring', 'transfer_failed', result.error);
		return;
	}

	for (const { orderId, erpId } of result.data.orders) {
		const { error: updateError } = await supabase.from('orders').update({ erp_id: erpId }).eq('id', orderId);
		if (updateError) throw new Error(`Saving ERP ID failed: ${updateError.message}`);
	}
	await setStatus(supabase, intakeId, 'transferring', 'transferred');
}

/** Runs after the intake was stored. Uses the admin client: there is no user session. */
export async function processIntake(
	supabase: SupabaseClient,
	intakeId: string,
	email: IncomingEmailRequest
): Promise<void> {
	await setStatus(supabase, intakeId, 'new', 'extracting');

	try {
		const result = await extractOrders({
			messageId: email.messageId,
			subject: email.subject,
			body: email.body,
			attachments: email.attachments
		});

		if (!result.ok) {
			await setStatus(supabase, intakeId, 'extracting', 'extraction_failed', result.error);
			return;
		}
		if (result.data.orders.length === 0) {
			await setStatus(supabase, intakeId, 'extracting', 'extraction_failed', 'Keine Bestellung erkannt.');
			return;
		}

		await saveOrders(supabase, intakeId, result.data.orders);

		const missing = findMissingFields(result.data.orders);
		if (missing.length > 0) {
			await setStatus(supabase, intakeId, 'extracting', 'clarification', missing.join('; '));
		} else {
			await transferToErp(supabase, intakeId);
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
		console.error(`Processing intake ${intakeId} failed:`, message);

		const { data } = await supabase.from('order_intakes').select('status').eq('id', intakeId).single();
		const current = (data?.status ?? 'extracting') as IntakeStatus;
		const failed = current === 'transferring' ? 'transfer_failed' : 'extraction_failed';
		await setStatus(supabase, intakeId, current, failed, 'Verarbeitung fehlgeschlagen.');
	}
}
